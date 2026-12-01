import type { DownloadJob } from '../../../shared/types'

export function formatDuration(seconds?: number): string {
    if (!seconds || seconds <= 0) {
        return '-'
    }
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) {
        return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    }
    return `${m}:${String(s).padStart(2, '0')}`
}

export function stateLabel(state: DownloadJob['state']): string {
    const map: Record<DownloadJob['state'], string> = {
        queued: '排队中',
        resolving: '解析中',
        downloading: '下载中',
        concatenating: '合并封装',
        decrypting: '解密中',
        paused: '已暂停',
        completed: '已完成',
        failed: '下载失败',
        cancelled: '已取消',
        skipped: '已跳过',
    }
    return map[state]
}

export function stateBadgeColor(
    state: DownloadJob['state'],
): 'brand' | 'success' | 'danger' | 'warning' | 'informative' {
    switch (state) {
        case 'completed':
            return 'success'
        case 'failed':
            return 'danger'
        case 'paused':
            return 'warning'
        case 'cancelled':
        case 'skipped':
        case 'resolving':
        case 'concatenating':
        case 'decrypting':
            return 'informative'
        default:
            return 'brand'
    }
}

export function isJobActive(state: DownloadJob['state']): boolean {
    return (
        state === 'queued' ||
        state === 'resolving' ||
        state === 'downloading' ||
        state === 'concatenating' ||
        state === 'decrypting'
    )
}

export function isJobIndeterminate(job: DownloadJob): boolean {
    if (job.state === 'resolving' || job.state === 'concatenating' || job.state === 'decrypting') {
        return true
    }
    return job.state === 'queued' && job.progress <= 0
}

export function canPauseJob(state: DownloadJob['state']): boolean {
    return isJobActive(state)
}

export function canResumeJob(state: DownloadJob['state']): boolean {
    return state === 'paused'
}

export function canRetryJob(job: DownloadJob): boolean {
    return (
        (job.state === 'failed' || job.state === 'cancelled') &&
        Boolean(job.url || job.guid)
    )
}

export function formatRelativeTime(timestamp?: number): string {
    if (!timestamp) {
        return ''
    }
    const d = new Date(timestamp)
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `${hh}:${mm}`
}
