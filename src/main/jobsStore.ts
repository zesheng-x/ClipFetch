import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DEFAULT_QUALITY, isQualityValue } from '../shared/quality'
import type { PlatformId } from '../shared/platform'
import type { DownloadJob, JobState } from '../shared/types'
import { getRuntime } from './runtime'

const VALID_STATES = new Set<JobState>([
    'queued',
    'resolving',
    'downloading',
    'concatenating',
    'decrypting',
    'paused',
    'completed',
    'failed',
    'cancelled',
    'skipped',
])

const ACTIVE_STATES = new Set<JobState>([
    'queued',
    'resolving',
    'downloading',
    'concatenating',
    'decrypting',
])

function jobsFilePath(): string {
    return join(getRuntime().userDataPath, 'download-jobs.json')
}

function isDesktopRuntime(): boolean {
    return getRuntime().mode === 'desktop'
}

function normalizeRestoredJob(raw: unknown): DownloadJob | null {
    if (!raw || typeof raw !== 'object') {
        return null
    }
    const obj = raw as Record<string, unknown>
    const id = typeof obj.id === 'string' ? obj.id.trim() : ''
    if (!id) {
        return null
    }

    const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title : '视频下载'
    const quality = isQualityValue(obj.quality) ? obj.quality : DEFAULT_QUALITY
    const rawState = typeof obj.state === 'string' && VALID_STATES.has(obj.state as JobState)
        ? (obj.state as JobState)
        : 'failed'

    const url = typeof obj.url === 'string' && obj.url.trim() ? obj.url.trim() : undefined
    const guid = typeof obj.guid === 'string' && obj.guid.trim() ? obj.guid.trim() : undefined
    const canResume = Boolean(url || guid)

    let state: JobState = rawState
    let message = typeof obj.message === 'string' ? obj.message : undefined
    let finishedAt = typeof obj.finishedAt === 'number' ? obj.finishedAt : undefined
    let progress =
        typeof obj.progress === 'number' && Number.isFinite(obj.progress)
            ? Math.max(0, Math.min(100, obj.progress))
            : 0

    // 若上次异常退出导致状态仍停留在进行中，启动时统一转为「已暂停」以便随时续传
    if (ACTIVE_STATES.has(state)) {
        if (canResume) {
            state = 'paused'
            message = '已暂停，可随时继续'
            finishedAt = undefined
        } else {
            state = 'failed'
            message = '上次运行未完成，请重新添加下载'
            finishedAt = Date.now()
        }
    } else if (state === 'paused') {
        message = '已暂停，可随时继续'
        finishedAt = undefined
    } else if (state === 'completed') {
        progress = 100
    }

    return {
        id,
        title,
        customTitle: typeof obj.customTitle === 'boolean' ? obj.customTitle : undefined,
        platform: typeof obj.platform === 'string' ? (obj.platform as PlatformId) : undefined,
        guid,
        url,
        select: typeof obj.select === 'string' ? obj.select : undefined,
        quality,
        qualityLabel: typeof obj.qualityLabel === 'string' ? obj.qualityLabel : undefined,
        outputDir: typeof obj.outputDir === 'string' ? obj.outputDir : undefined,
        outputPath: typeof obj.outputPath === 'string' ? obj.outputPath : undefined,
        progress,
        state,
        message,
        startedAt: typeof obj.startedAt === 'number' ? obj.startedAt : Date.now(),
        finishedAt,
    }
}

export function loadSavedJobs(): DownloadJob[] {
    if (!isDesktopRuntime()) {
        return []
    }
    const file = jobsFilePath()
    if (!existsSync(file)) {
        return []
    }
    try {
        const parsed = JSON.parse(readFileSync(file, 'utf8'))
        if (!Array.isArray(parsed)) {
            return []
        }
        const restored: DownloadJob[] = []
        const seen = new Set<string>()
        for (const entry of parsed) {
            const job = normalizeRestoredJob(entry)
            if (job && !seen.has(job.id)) {
                seen.add(job.id)
                restored.push(job)
            }
        }
        return restored
    } catch {
        return []
    }
}

let pendingTimer: NodeJS.Timeout | null = null
let latestSnapshot: DownloadJob[] | null = null

function writeSnapshotToDisk(jobs: DownloadJob[]): void {
    if (!isDesktopRuntime()) {
        return
    }
    try {
        const file = jobsFilePath()
        mkdirSync(dirname(file), { recursive: true })
        const payload = JSON.stringify(jobs, null, 2)
        const tempFile = `${file}.tmp`
        writeFileSync(tempFile, payload, 'utf8')
        try {
            renameSync(tempFile, file)
        } catch {
            writeFileSync(file, payload, 'utf8')
        }
    } catch {
        // 忽略极端磁盘权限异常，避免阻断主流程
    }
}

export function saveJobsImmediate(jobs: DownloadJob[]): void {
    if (pendingTimer) {
        clearTimeout(pendingTimer)
        pendingTimer = null
    }
    latestSnapshot = null
    writeSnapshotToDisk(jobs)
}

export function saveJobsDebounced(jobs: DownloadJob[]): void {
    if (!isDesktopRuntime()) {
        return
    }
    latestSnapshot = jobs
    if (pendingTimer) {
        return
    }
    pendingTimer = setTimeout(() => {
        pendingTimer = null
        if (latestSnapshot) {
            const snapshot = latestSnapshot
            latestSnapshot = null
            writeSnapshotToDisk(snapshot)
        }
    }, 350)
}
