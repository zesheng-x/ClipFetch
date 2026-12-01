import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
    FluentProvider,
    Link,
    Spinner,
    Toast,
    ToastBody,
    Toaster,
    ToastTitle,
    ToastTrigger,
    tokens,
    useToastController,
    webDarkTheme,
    webLightTheme,
} from '@fluentui/react-components'
import { DismissRegular } from '@fluentui/react-icons'
import {
    OVERSEAS_PROXY_TIP,
    getPlatformInfo,
    supportedPlatformsText,
    type PlatformInfo,
} from '../../shared/platform'
import type { QualityValue } from '../../shared/quality'
import type {
    AppInfo,
    AppSettings,
    DownloadJob,
    OutputDirValidation,
    ThemeMode,
    VideoItem,
} from '../../shared/types'
import { AboutView } from './components/AboutView'
import { CommandPanel } from './components/CommandPanel'
import {
    InvalidPathDialog,
    RemoveJobDialog,
    type InvalidPathPromptState,
    type RemovePromptState,
} from './components/ConfirmDialogs'
import { DownloadQueuePanel, type JobAction } from './components/DownloadQueuePanel'
import { NavigationRail, type NavPage } from './components/NavigationRail'
import { SettingsView } from './components/SettingsView'
import { TitleBar } from './components/TitleBar'
import { VideoListPanel } from './components/VideoListPanel'
import { isJobActive } from './utils/format'

function useSystemPrefersDark(): boolean {
    const [prefersDark, setPrefersDark] = useState<boolean>(() =>
        typeof window !== 'undefined'
            ? window.matchMedia('(prefers-color-scheme: dark)').matches
            : false,
    )

    useEffect(() => {
        const media = window.matchMedia('(prefers-color-scheme: dark)')
        const listener = (e: MediaQueryListEvent) => setPrefersDark(e.matches)
        media.addEventListener('change', listener)
        return () => media.removeEventListener('change', listener)
    }, [])

    return prefersDark
}

interface WorkspaceShellProps {
    appInfo: AppInfo | null
    settings: AppSettings | null
    onSettingsChange: (next: AppSettings) => void
}

function WorkspaceShell({ appInfo, settings, onSettingsChange }: WorkspaceShellProps) {
    const toasterId = useId()
    const { dispatchToast } = useToastController(toasterId)

    const [activePage, setActivePage] = useState<NavPage>('downloads')
    const [url, setUrl] = useState('')
    const [videos, setVideos] = useState<VideoItem[]>([])
    const [selectedGuids, setSelectedGuids] = useState<Set<string>>(new Set())
    const [outputDirDraft, setOutputDirDraft] = useState('')
    const [outputDirValidation, setOutputDirValidation] = useState<OutputDirValidation | null>(null)
    const [jobs, setJobs] = useState<DownloadJob[]>([])
    const [detected, setDetected] = useState<PlatformInfo>(getPlatformInfo('unknown'))
    const [parsing, setParsing] = useState(false)
    const [submittingDownload, setSubmittingDownload] = useState(false)
    const [focusPathOnSettings, setFocusPathOnSettings] = useState(false)
    const [invalidPathPrompt, setInvalidPathPrompt] = useState<InvalidPathPromptState | null>(null)
    const [removePrompt, setRemovePrompt] = useState<RemovePromptState | null>(null)

    const urlInputRef = useRef<HTMLInputElement | null>(null)
    const outputDirInitializedRef = useRef(false)
    const saveTimerRef = useRef<number | null>(null)
    const validateSeqRef = useRef(0)
    const overseasProxyTipRef = useRef(new Set<string>())
    const overseasStallTrackRef = useRef(
        new Map<string, { signature: string; changedAt: number }>(),
    )

    const activeJobCount = useMemo(
        () => jobs.filter((job) => isJobActive(job.state)).length,
        [jobs],
    )
    const hasActiveJobs = activeJobCount > 0
    const hasFinishedJobs = useMemo(
        () => jobs.some((job) => !isJobActive(job.state) && job.state !== 'paused'),
        [jobs],
    )
    const isOutputDirInvalid = outputDirValidation !== null && !outputDirValidation.valid
    const themeMode: ThemeMode = settings?.theme ?? 'light'

    function notify(
        text: string,
        intent: 'success' | 'error' | 'info' | 'warning' = 'success',
        action?: { label: string; run: () => void },
    ): void {
        if (!text) {
            return
        }
        const timeout = text === OVERSEAS_PROXY_TIP ? 8500 : intent === 'error' ? 5200 : 3200
        dispatchToast(
            <Toast>
                <ToastTitle
                    action={
                        <div className="flex items-center gap-2">
                            {action ? (
                                <ToastTrigger>
                                    <Link onClick={action.run}>{action.label}</Link>
                                </ToastTrigger>
                            ) : null}
                            <ToastTrigger>
                                <Link aria-label="关闭通知">
                                    <DismissRegular fontSize={14} />
                                </Link>
                            </ToastTrigger>
                        </div>
                    }
                >
                    {text}
                </ToastTitle>
                {text === OVERSEAS_PROXY_TIP ? (
                    <ToastBody>可在「设置 → 网络代理」中开启本地代理服务</ToastBody>
                ) : null}
            </Toast>,
            { intent, timeout },
        )
    }

    function setError(message: string): void {
        notify(message, 'error')
    }

    function setNotice(
        message: string,
        action?: { label: string; run: () => void },
        intent: 'success' | 'info' | 'warning' = 'success',
    ): void {
        notify(message, intent, action)
    }

    // 同步初始设置与下载任务
    useEffect(() => {
        if (settings && !outputDirInitializedRef.current) {
            setOutputDirDraft(settings.outputDir)
            outputDirInitializedRef.current = true
            void window.videoApi.validateOutputDir(settings.outputDir).then(setOutputDirValidation)
        }
    }, [settings])

    useEffect(() => {
        void window.videoApi.listDownloads().then(setJobs)
        return window.videoApi.onDownloadsUpdated(setJobs)
    }, [])

    // 自动识别平台
    useEffect(() => {
        const trimmed = url.trim()
        if (!trimmed) {
            setDetected(getPlatformInfo('unknown'))
            return
        }
        const timer = window.setTimeout(() => {
            void window.videoApi.detectPlatform(trimmed).then(setDetected)
        }, 120)
        return () => window.clearTimeout(timer)
    }, [url])

    // 海外站未开代理：卡住约 25 秒或失败时友好提示并附带一键跳转设置
    useEffect(() => {
        if (!settings || settings.proxyEnabled) {
            return
        }

        const promptProxy = (): void => {
            setNotice(
                OVERSEAS_PROXY_TIP,
                {
                    label: '前往设置',
                    run: () => goSettings(false),
                },
                'warning',
            )
        }

        const tippedRef = overseasProxyTipRef.current
        for (const job of jobs) {
            const needsProxy = getPlatformInfo(job.platform ?? 'unknown').needsProxy
            if (!needsProxy || tippedRef.has(job.id)) {
                continue
            }
            if (job.state === 'failed') {
                tippedRef.add(job.id)
                promptProxy()
            }
        }

        const track = overseasStallTrackRef.current
        const now = Date.now()
        for (const job of jobs) {
            const needsProxy = getPlatformInfo(job.platform ?? 'unknown').needsProxy
            if (!needsProxy || !isJobActive(job.state) || tippedRef.has(job.id)) {
                track.delete(job.id)
                continue
            }
            const signature = `${job.state}:${job.progress}`
            const prev = track.get(job.id)
            if (!prev || prev.signature !== signature) {
                track.set(job.id, { signature, changedAt: now })
                continue
            }
            if (now - prev.changedAt >= 25000) {
                tippedRef.add(job.id)
                promptProxy()
            }
        }

        const timer = window.setInterval(() => {
            const tick = Date.now()
            for (const [jobId, meta] of track) {
                if (tippedRef.has(jobId)) {
                    continue
                }
                if (tick - meta.changedAt >= 25000) {
                    tippedRef.add(jobId)
                    promptProxy()
                }
            }
        }, 3000)
        return () => window.clearInterval(timer)
    }, [jobs, settings])

    // Windows 桌面快捷键：Ctrl+, 设置 / F1 关于 / Esc 返回下载页 / Ctrl+V 全局粘贴链接
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape') {
                if (removePrompt) {
                    setRemovePrompt(null)
                    return
                }
                if (invalidPathPrompt) {
                    setInvalidPathPrompt(null)
                    return
                }
                if (activePage === 'settings' || activePage === 'about') {
                    void flushOutputDirSave(outputDirDraft)
                    setActivePage('downloads')
                }
                return
            }

            if ((event.ctrlKey || event.metaKey) && event.key === ',') {
                event.preventDefault()
                goSettings(isOutputDirInvalid)
                return
            }

            if (event.key === 'F1') {
                event.preventDefault()
                setActivePage('about')
                return
            }

            const hasDialog = Boolean(removePrompt) || Boolean(invalidPathPrompt)
            if (
                !hasDialog &&
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === 'v'
            ) {
                const activeEl = document.activeElement
                const isEditable =
                    activeEl instanceof HTMLInputElement ||
                    activeEl instanceof HTMLTextAreaElement ||
                    (activeEl instanceof HTMLElement && activeEl.isContentEditable)
                if (!isEditable) {
                    event.preventDefault()
                    void handlePasteClipboard()
                }
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [removePrompt, invalidPathPrompt, activePage, outputDirDraft, isOutputDirInvalid])

    useEffect(() => {
        return () => {
            if (saveTimerRef.current !== null) {
                window.clearTimeout(saveTimerRef.current)
            }
        }
    }, [])

    function goSettings(focusPath = false): void {
        setFocusPathOnSettings(focusPath)
        setActivePage('settings')
        void window.videoApi.validateOutputDir(outputDirDraft).then(setOutputDirValidation)
    }

    async function validateAndStoreOutputDir(rawDir: string): Promise<OutputDirValidation> {
        const seq = ++validateSeqRef.current
        const [result, updated] = await Promise.all([
            window.videoApi.validateOutputDir(rawDir),
            window.videoApi.updateSettings({ outputDir: rawDir }),
        ])
        if (seq === validateSeqRef.current) {
            setOutputDirValidation(result)
            onSettingsChange(updated)
        }
        return result
    }

    async function flushOutputDirSave(rawDir: string): Promise<OutputDirValidation> {
        if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current)
            saveTimerRef.current = null
        }
        const trimmed = rawDir.trim()
        if (trimmed !== rawDir) {
            setOutputDirDraft(trimmed)
        }
        return validateAndStoreOutputDir(trimmed)
    }

    function handleOutputDirChange(nextValue: string): void {
        setOutputDirDraft(nextValue)
        if (!outputDirInitializedRef.current) {
            return
        }
        if (saveTimerRef.current !== null) {
            window.clearTimeout(saveTimerRef.current)
        }
        saveTimerRef.current = window.setTimeout(() => {
            saveTimerRef.current = null
            void validateAndStoreOutputDir(nextValue)
        }, 200)
    }

    async function handleBrowseOutputDir(): Promise<void> {
        try {
            const picked = await window.videoApi.pickOutputDir(outputDirDraft)
            if (!picked) {
                return
            }
            setOutputDirDraft(picked)
            await flushOutputDirSave(picked)
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        }
    }

    async function handleOpenOutputDir(): Promise<void> {
        try {
            const check = await flushOutputDirSave(outputDirDraft)
            if (!check.valid) {
                setInvalidPathPrompt({
                    path: outputDirDraft,
                    reason: check.reason || '当前保存目录不可用',
                })
                return
            }
            await window.videoApi.openOutputDir(check.normalizedPath)
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        }
    }

    async function ensureValidOutputDirBeforeDownload(): Promise<boolean> {
        const check = await flushOutputDirSave(outputDirDraft)
        if (!check.valid) {
            setInvalidPathPrompt({
                path: outputDirDraft,
                reason: check.reason || '当前保存目录不合规，请修改后再下载',
            })
            return false
        }
        return true
    }

    async function handlePasteClipboard(): Promise<void> {
        try {
            const text = await window.videoApi.readClipboardText()
            const trimmed = text.trim()
            if (!trimmed) {
                setNotice('剪贴板中没有文本内容', undefined, 'info')
                return
            }
            setUrl(trimmed)
            if (activePage === 'settings' || activePage === 'about') {
                setActivePage('downloads')
            }
            window.setTimeout(() => {
                urlInputRef.current?.focus()
            }, 20)
        } catch {
            setError('读取剪贴板失败')
        }
    }

    async function handleParse(): Promise<void> {
        const trimmed = url.trim()
        if (!trimmed) {
            setError('请先粘贴视频链接')
            urlInputRef.current?.focus()
            return
        }
        const platformNow = await window.videoApi.detectPlatform(trimmed)
        setDetected(platformNow)
        if (platformNow.id === 'unknown') {
            setError(`暂不支持该链接。当前支持：${supportedPlatformsText()}。`)
            return
        }
        setParsing(true)
        setNotice('正在解析剧集列表，条目较多时请稍候…', undefined, 'info')
        try {
            const result = await window.videoApi.listVideos({
                url: trimmed,
            })
            setVideos(result.videos)
            setSelectedGuids(new Set())
            setDetected(getPlatformInfo(result.platform))
            if (result.videos.length === 0) {
                setNotice('未解析到可下载视频，请检查链接', undefined, 'warning')
            } else {
                setActivePage('episodes')
                setNotice(
                    `已识别为 ${getPlatformInfo(result.platform).label}，共解析出 ${result.videos.length} 集`,
                )
            }
        } catch (err) {
            setVideos([])
            const message = err instanceof Error ? err.message : String(err)
            if (message.includes('已取消')) {
                setNotice('已取消列表解析', undefined, 'info')
            } else {
                setError(message)
            }
        } finally {
            setParsing(false)
        }
    }

    async function handleCancelCurrent(): Promise<void> {
        if (parsing) {
            await window.videoApi.cancelParse()
        }
        if (hasActiveJobs) {
            await window.videoApi.cancelDownload()
        }
        setNotice('已发送取消指令', undefined, 'info')
    }

    async function enqueueVideoItem(item: VideoItem, quality: QualityValue): Promise<void> {
        if (item.platform === 'cctv' || (!item.url && item.guid)) {
            await window.videoApi.startDownload({
                guid: item.guid,
                title: item.title,
                quality,
                platform: 'cctv',
            })
            return
        }
        await window.videoApi.startDownload({
            url: item.url || url.trim(),
            guid: item.guid,
            title: item.title,
            quality,
            platform: item.platform,
        })
    }

    async function handleDownloadSingleItem(item: VideoItem): Promise<void> {
        if (!settings) {
            return
        }
        if (!(await ensureValidOutputDirBeforeDownload())) {
            return
        }
        setSubmittingDownload(true)
        try {
            await enqueueVideoItem(item, settings.quality)
            setNotice(`已加入下载队列：${item.title}`, {
                label: '查看队列',
                run: () => setActivePage('downloads'),
            })
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        } finally {
            setSubmittingDownload(false)
        }
    }

    async function handleDownloadSelected(): Promise<void> {
        if (!settings) {
            return
        }
        const targets = videos.filter((item) => selectedGuids.has(item.guid))
        if (targets.length === 0) {
            setError('请先勾选要下载的剧集')
            return
        }
        if (!(await ensureValidOutputDirBeforeDownload())) {
            return
        }
        setSubmittingDownload(true)
        try {
            for (const item of targets) {
                await enqueueVideoItem(item, settings.quality)
            }
            setActivePage('downloads')
            setNotice(`已加入 ${targets.length} 个下载任务`)
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        } finally {
            setSubmittingDownload(false)
        }
    }

    async function handleDownloadPageDirect(): Promise<void> {
        const trimmed = url.trim()
        if (!trimmed) {
            setError('请先粘贴视频链接后再下载')
            urlInputRef.current?.focus()
            return
        }
        const platformNow = await window.videoApi.detectPlatform(trimmed)
        setDetected(platformNow)
        if (platformNow.id === 'unknown') {
            setError(`暂不支持该链接。当前支持：${supportedPlatformsText()}。`)
            return
        }
        if (!settings) {
            return
        }
        if (!(await ensureValidOutputDirBeforeDownload())) {
            return
        }
        setSubmittingDownload(true)
        try {
            await window.videoApi.startDownload({
                url: trimmed,
                quality: settings.quality,
                platform: platformNow.id,
            })
            setActivePage('downloads')
            setNotice('已加入下载队列，可继续粘贴新链接')
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        } finally {
            setSubmittingDownload(false)
        }
    }

    function removeVideoItem(item: VideoItem): void {
        setVideos((prev) => {
            const next = prev.filter(
                (video) => !(video.guid === item.guid && video.index === item.index),
            )
            if (!next.some((video) => video.guid === item.guid)) {
                setSelectedGuids((selected) => {
                    if (!selected.has(item.guid)) {
                        return selected
                    }
                    const copy = new Set(selected)
                    copy.delete(item.guid)
                    return copy
                })
            }
            return next
        })
    }

    function removeSelectedVideos(): void {
        if (selectedGuids.size === 0) {
            return
        }
        setVideos((prev) => prev.filter((item) => !selectedGuids.has(item.guid)))
        setSelectedGuids(new Set())
    }

    function clearVideoList(): void {
        setVideos([])
        setSelectedGuids(new Set())
    }

    async function updateQuality(quality: QualityValue): Promise<void> {
        const next = await window.videoApi.updateSettings({ quality })
        onSettingsChange(next)
    }

    async function commitThreads(val: number): Promise<void> {
        const clamped = Math.min(32, Math.max(1, Math.round(val)))
        const next = await window.videoApi.updateSettings({ threads: clamped })
        onSettingsChange(next)
    }

    async function updateTheme(theme: ThemeMode): Promise<void> {
        const next = await window.videoApi.updateSettings({ theme })
        onSettingsChange(next)
    }

    function handleCycleTheme(): void {
        const order: ThemeMode[] = ['light', 'dark', 'system']
        const idx = order.indexOf(themeMode)
        const nextTheme = order[(idx + 1) % order.length]
        void updateTheme(nextTheme)
    }

    async function handleClearFinishedJobs(): Promise<void> {
        const finished = jobs.filter((job) => !isJobActive(job.state) && job.state !== 'paused')
        for (const job of finished) {
            await window.videoApi.removeJob(job.id, false)
        }
    }

    function requestRemoveJob(job: DownloadJob, mode: 'remove' | 'deleteFile' = 'remove'): void {
        if (mode === 'deleteFile') {
            setRemovePrompt({ job, deleteLocalFile: true, mode: 'deleteFile' })
            return
        }
        const active = isJobActive(job.state) || job.state === 'paused'
        const hasFile =
            Boolean(job.outputPath) || (job.state === 'completed' && Boolean(job.outputDir))
        if (active || hasFile) {
            setRemovePrompt({
                job,
                deleteLocalFile: false,
                mode: 'remove',
            })
            return
        }
        void confirmRemoveJob(job, false)
    }

    async function confirmRemoveJob(job: DownloadJob, deleteLocalFile: boolean): Promise<void> {
        setRemovePrompt(null)
        try {
            await window.videoApi.removeJob(job.id, deleteLocalFile)
            setNotice(
                deleteLocalFile ? '已移除任务并将本地文件移入回收站' : '已从列表移除',
                undefined,
                'info',
            )
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        }
    }

    async function runJobAction(action: JobAction, job: DownloadJob): Promise<void> {
        try {
            if (action === 'remove') {
                requestRemoveJob(job, 'remove')
                return
            }
            if (action === 'delete') {
                requestRemoveJob(job, 'deleteFile')
                return
            }
            if (action === 'pause') {
                await window.videoApi.pauseDownload(job.id)
                setNotice('已暂停下载', undefined, 'info')
                return
            }
            if (action === 'resume') {
                await window.videoApi.resumeDownload(job.id)
                setNotice('已恢复下载')
                return
            }
            if (action === 'retry') {
                if (!(await ensureValidOutputDirBeforeDownload())) {
                    return
                }
                await window.videoApi.retryDownload(job.id)
                setNotice('已重新加入下载队列')
                return
            }
            if (action === 'copyUrl') {
                if (job.url) {
                    await window.videoApi.writeClipboardText(job.url)
                    setNotice('已复制视频链接')
                }
                return
            }
            if (action === 'open') {
                await window.videoApi.openJob(job.id)
                return
            }
            if (action === 'openWith') {
                await window.videoApi.openJobWith(job.id)
                return
            }
            if (action === 'reveal') {
                await window.videoApi.revealJob(job.id)
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        }
    }

    if (!settings) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <Spinner size="medium" label="正在启动泽晟视频下载器…" />
            </div>
        )
    }

    return (
        <div className="flex h-full w-full flex-col overflow-hidden">
            <Toaster toasterId={toasterId} position="bottom-end" limit={3} />

            <TitleBar
                appInfo={appInfo}
                activeJobCount={activeJobCount}
                themeMode={themeMode}
                isOutputDirInvalid={isOutputDirInvalid}
                invalidReason={outputDirValidation?.reason}
                onCycleTheme={handleCycleTheme}
                onGoSettings={() => goSettings(true)}
            />

            <div className="flex min-h-0 flex-1 overflow-hidden">
                <NavigationRail
                    activePage={activePage}
                    onSelectPage={(page) => {
                        if (activePage === 'settings' && page !== 'settings') {
                            void flushOutputDirSave(outputDirDraft)
                        }
                        setActivePage(page)
                    }}
                    activeJobCount={activeJobCount}
                    episodeCount={videos.length}
                    isOutputDirInvalid={isOutputDirInvalid}
                />

                {/* Windows 11 标准左上圆角内嵌工作区容器 */}
                <main
                    className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-tl-[10px]"
                    style={{
                        backgroundColor: tokens.colorNeutralBackground2,
                        borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
                        borderLeft: `1px solid ${tokens.colorNeutralStroke2}`,
                    }}
                >
                    {activePage === 'downloads' || activePage === 'episodes' ? (
                        <div className="flex h-full min-h-0 flex-col gap-3 p-4">
                            <CommandPanel
                                mode={activePage === 'episodes' ? 'episodes' : 'downloads'}
                                urlInputRef={urlInputRef}
                                url={url}
                                onUrlChange={setUrl}
                                detected={detected}
                                settings={settings}
                                isOutputDirInvalid={isOutputDirInvalid}
                                onCommitThreads={(val) => void commitThreads(val)}
                                onQualityChange={(q) => void updateQuality(q)}
                                parsing={parsing}
                                submittingDownload={submittingDownload}
                                onPaste={() => void handlePasteClipboard()}
                                onParse={() => void handleParse()}
                                onDownloadDirect={() => void handleDownloadPageDirect()}
                                onOpenOutputDir={() => void handleOpenOutputDir()}
                                onOpenSettings={goSettings}
                            />

                            {activePage === 'downloads' ? (
                                <DownloadQueuePanel
                                    jobs={jobs}
                                    parsing={parsing}
                                    hasActiveJobs={hasActiveJobs}
                                    hasFinishedJobs={hasFinishedJobs}
                                    onClearFinished={() => void handleClearFinishedJobs()}
                                    onCancelCurrent={() => void handleCancelCurrent()}
                                    onJobAction={(action, job) => void runJobAction(action, job)}
                                />
                            ) : (
                                <VideoListPanel
                                    videos={videos}
                                    selectedGuids={selectedGuids}
                                    submittingDownload={submittingDownload}
                                    onSelectGuids={setSelectedGuids}
                                    onRemoveItem={removeVideoItem}
                                    onRemoveSelected={removeSelectedVideos}
                                    onClearList={clearVideoList}
                                    onDownloadSelected={() => void handleDownloadSelected()}
                                    onDownloadSingle={(item) => void handleDownloadSingleItem(item)}
                                />
                            )}
                        </div>
                    ) : activePage === 'settings' ? (
                        <SettingsView
                            settings={settings}
                            outputDirDraft={outputDirDraft}
                            defaultOutputDir={appInfo?.defaultOutputDir || ''}
                            validation={outputDirValidation}
                            autoFocusPath={focusPathOnSettings}
                            onClearAutoFocus={() => setFocusPathOnSettings(false)}
                            onOutputDirChange={handleOutputDirChange}
                            onOutputDirBlur={() => void flushOutputDirSave(outputDirDraft)}
                            onBrowseOutputDir={() => void handleBrowseOutputDir()}
                            onOpenOutputDir={() => void handleOpenOutputDir()}
                            onQualityChange={(q) => void updateQuality(q)}
                            onThreadsChange={(t) => void commitThreads(t)}
                            onToggleOrganize={(checked) => {
                                void window.videoApi
                                    .updateSettings({ organizeByPlatform: checked })
                                    .then(onSettingsChange)
                            }}
                            onToggleRemuxMp4={(checked) => {
                                void window.videoApi
                                    .updateSettings({ remuxMp4: checked })
                                    .then(onSettingsChange)
                            }}
                            onProxyChange={(patch) => {
                                void window.videoApi.updateSettings(patch).then(onSettingsChange)
                            }}
                            onThemeChange={(theme) => void updateTheme(theme)}
                        />
                    ) : (
                        <AboutView appInfo={appInfo} />
                    )}
                </main>
            </div>

            <InvalidPathDialog
                prompt={invalidPathPrompt}
                onCancel={() => setInvalidPathPrompt(null)}
                onConfirmGoSettings={() => {
                    setInvalidPathPrompt(null)
                    goSettings(true)
                }}
            />

            <RemoveJobDialog
                prompt={removePrompt}
                onToggleDeleteFile={(checked) => {
                    setRemovePrompt((prev) =>
                        prev ? { ...prev, deleteLocalFile: checked } : null,
                    )
                }}
                onCancel={() => setRemovePrompt(null)}
                onConfirm={(job, deleteLocal) => void confirmRemoveJob(job, deleteLocal)}
            />
        </div>
    )
}

export default function App() {
    const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
    const [settings, setSettings] = useState<AppSettings | null>(null)
    const systemPrefersDark = useSystemPrefersDark()

    useEffect(() => {
        void window.videoApi.getAppInfo().then(setAppInfo)
        void window.videoApi.getSettings().then(setSettings)
    }, [])

    const isDark = useMemo(() => {
        const mode = settings?.theme ?? 'light'
        if (mode === 'dark') {
            return true
        }
        if (mode === 'light') {
            return false
        }
        return systemPrefersDark
    }, [settings?.theme, systemPrefersDark])

    return (
        <FluentProvider
            theme={isDark ? webDarkTheme : webLightTheme}
            style={{
                height: '100%',
                width: '100%',
                backgroundColor: 'transparent',
            }}
        >
            <WorkspaceShell
                appInfo={appInfo}
                settings={settings}
                onSettingsChange={setSettings}
            />
        </FluentProvider>
    )
}
