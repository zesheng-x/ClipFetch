import { useMemo, useState } from 'react'
import {
    Badge,
    Button,
    Menu,
    MenuDivider,
    MenuItem,
    MenuList,
    MenuPopover,
    MenuTrigger,
    ProgressBar,
    Tab,
    TabList,
    Tooltip,
    tokens,
} from '@fluentui/react-components'
import {
    ArrowClockwiseRegular,
    ArrowDownloadRegular,
    CopyRegular,
    DeleteRegular,
    DismissCircleRegular,
    DismissRegular,
    FolderOpenRegular,
    MoreHorizontalRegular,
    OpenRegular,
    PauseRegular,
    PlayRegular,
} from '@fluentui/react-icons'
import { getPlatformInfo } from '../../../shared/platform'
import { displayQualityLabel } from '../../../shared/quality'
import type { DownloadJob } from '../../../shared/types'
import {
    canPauseJob,
    canResumeJob,
    canRetryJob,
    formatRelativeTime,
    isJobActive,
    isJobIndeterminate,
    stateBadgeColor,
    stateLabel,
} from '../utils/format'

export type JobAction =
    | 'open'
    | 'openWith'
    | 'reveal'
    | 'delete'
    | 'remove'
    | 'pause'
    | 'resume'
    | 'retry'
    | 'copyUrl'

type QueueFilter = 'all' | 'active' | 'completed' | 'failed'

interface DownloadQueuePanelProps {
    jobs: DownloadJob[]
    parsing: boolean
    hasActiveJobs: boolean
    hasFinishedJobs: boolean
    onClearFinished: () => void
    onCancelCurrent: () => void
    onJobAction: (action: JobAction, job: DownloadJob) => void
}

export function DownloadQueuePanel({
    jobs,
    parsing,
    hasActiveJobs,
    hasFinishedJobs,
    onClearFinished,
    onCancelCurrent,
    onJobAction,
}: DownloadQueuePanelProps) {
    const [filter, setFilter] = useState<QueueFilter>('all')

    const counts = useMemo(() => {
        let active = 0
        let completed = 0
        let failed = 0
        for (const job of jobs) {
            if (isJobActive(job.state) || job.state === 'paused') {
                active += 1
            } else if (job.state === 'completed') {
                completed += 1
            } else if (job.state === 'failed') {
                failed += 1
            }
        }
        return { all: jobs.length, active, completed, failed }
    }, [jobs])

    const visibleJobs = useMemo(() => {
        if (filter === 'active') {
            return jobs.filter((job) => isJobActive(job.state) || job.state === 'paused')
        }
        if (filter === 'completed') {
            return jobs.filter((job) => job.state === 'completed')
        }
        if (filter === 'failed') {
            return jobs.filter((job) => job.state === 'failed')
        }
        return jobs
    }, [jobs, filter])

    const hasCancellableWork = parsing || hasActiveJobs

    function renderJobMenuItems(job: DownloadJob) {
        const completed = job.state === 'completed'
        const hasTopActions =
            completed || canPauseJob(job.state) || canResumeJob(job.state) || canRetryJob(job)

        return (
            <MenuList>
                {completed ? (
                    <>
                        <MenuItem
                            icon={<PlayRegular />}
                            onClick={() => onJobAction('open', job)}
                        >
                            播放视频
                        </MenuItem>
                        <MenuItem
                            icon={<FolderOpenRegular />}
                            onClick={() => onJobAction('reveal', job)}
                        >
                            在文件夹中显示
                        </MenuItem>
                        <MenuItem
                            icon={<OpenRegular />}
                            onClick={() => onJobAction('openWith', job)}
                        >
                            选择打开方式…
                        </MenuItem>
                    </>
                ) : null}

                {canPauseJob(job.state) ? (
                    <MenuItem icon={<PauseRegular />} onClick={() => onJobAction('pause', job)}>
                        暂停下载
                    </MenuItem>
                ) : null}

                {canResumeJob(job.state) ? (
                    <MenuItem icon={<PlayRegular />} onClick={() => onJobAction('resume', job)}>
                        继续下载
                    </MenuItem>
                ) : null}

                {canRetryJob(job) ? (
                    <MenuItem
                        icon={<ArrowClockwiseRegular />}
                        onClick={() => onJobAction('retry', job)}
                    >
                        重新下载
                    </MenuItem>
                ) : null}

                {job.url ? (
                    <MenuItem icon={<CopyRegular />} onClick={() => onJobAction('copyUrl', job)}>
                        复制视频链接
                    </MenuItem>
                ) : null}

                {hasTopActions || job.url ? <MenuDivider /> : null}

                <MenuItem icon={<DismissRegular />} onClick={() => onJobAction('remove', job)}>
                    从列表移除
                </MenuItem>

                {completed ? (
                    <MenuItem
                        icon={
                            <DeleteRegular style={{ color: tokens.colorPaletteRedForeground1 }} />
                        }
                        onClick={() => onJobAction('delete', job)}
                    >
                        <span style={{ color: tokens.colorPaletteRedForeground1 }}>
                            删除本地文件…
                        </span>
                    </MenuItem>
                ) : null}
            </MenuList>
        )
    }

    return (
        <section
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[8px]"
            style={{
                backgroundColor: tokens.colorNeutralBackground1,
                border: `1px solid ${tokens.colorNeutralStroke2}`,
                boxShadow: tokens.shadow2,
            }}
        >
            {/* 头部筛选与批量操作栏 */}
            <div
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2"
                style={{ borderBottom: `1px solid ${tokens.colorNeutralStrokeSubtle}` }}
            >
                <div className="flex min-h-[36px] flex-wrap items-center gap-3">
                    <span
                        className="text-[14px] font-semibold"
                        style={{ color: tokens.colorNeutralForeground1 }}
                    >
                        下载队列
                    </span>

                    {jobs.length > 0 ? (
                        <TabList
                            size="small"
                            selectedValue={filter}
                            onTabSelect={(_e, data) => setFilter(data.value as QueueFilter)}
                        >
                            <Tab value="all">全部 ({counts.all})</Tab>
                            <Tab value="active">进行中 ({counts.active})</Tab>
                            <Tab value="completed">已完成 ({counts.completed})</Tab>
                            {counts.failed > 0 ? (
                                <Tab value="failed">失败 ({counts.failed})</Tab>
                            ) : null}
                        </TabList>
                    ) : (
                        <Badge appearance="tint" color="informative" size="small" shape="circular">
                            0
                        </Badge>
                    )}
                </div>

                <div className="flex items-center gap-1.5">
                    {hasFinishedJobs ? (
                        <Button
                            size="small"
                            appearance="subtle"
                            icon={<DeleteRegular />}
                            onClick={onClearFinished}
                        >
                            清空已完成/记录
                        </Button>
                    ) : null}
                    {hasCancellableWork ? (
                        <Button
                            size="small"
                            appearance="secondary"
                            icon={<DismissCircleRegular />}
                            onClick={onCancelCurrent}
                        >
                            {parsing ? '取消解析' : '全部取消'}
                        </Button>
                    ) : null}
                </div>
            </div>

            {/* 队列列表区 */}
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3.5">
                {jobs.length === 0 ? (
                    <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                        <div
                            className="flex h-14 w-14 items-center justify-center rounded-2xl"
                            style={{
                                backgroundColor: tokens.colorNeutralBackground3,
                                color: tokens.colorBrandForeground1,
                            }}
                        >
                            <ArrowDownloadRegular fontSize={28} />
                        </div>
                        <div
                            className="text-[14.5px] font-semibold"
                            style={{ color: tokens.colorNeutralForeground2 }}
                        >
                            暂无下载任务
                        </div>
                    </div>
                ) : visibleJobs.length === 0 ? (
                    <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2">
                        <span
                            className="text-[13px]"
                            style={{ color: tokens.colorNeutralForeground3 }}
                        >
                            当前筛选分类下没有任务
                        </span>
                        <Button size="small" appearance="subtle" onClick={() => setFilter('all')}>
                            查看全部任务
                        </Button>
                    </div>
                ) : (
                    visibleJobs.map((job) => {
                        const completed = job.state === 'completed'
                        const indeterminate = isJobIndeterminate(job)
                        const progressFraction = Math.max(0, Math.min(1, job.progress / 100))
                        const progressColor =
                            job.state === 'failed'
                                ? 'error'
                                : job.state === 'completed'
                                  ? 'success'
                                  : job.state === 'paused'
                                    ? 'warning'
                                    : 'brand'

                        return (
                            <Menu key={job.id} openOnContext>
                                <MenuTrigger disableButtonEnhancement>
                                    <div
                                        title={
                                            completed
                                                ? '双击直接播放视频，右键打开操作菜单'
                                                : '右键打开操作菜单'
                                        }
                                        onDoubleClick={() => {
                                            if (completed) {
                                                onJobAction('open', job)
                                            }
                                        }}
                                        className="group rounded-[8px] px-3.5 py-3 transition-colors"
                                        style={{
                                            backgroundColor: tokens.colorNeutralBackground2,
                                            border: `1px solid ${tokens.colorNeutralStrokeSubtle}`,
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor =
                                                tokens.colorNeutralBackground2Hover
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor =
                                                tokens.colorNeutralBackground2
                                        }}
                                    >
                                        <div className="mb-2 flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <div
                                                    className="truncate text-[13.5px] font-medium"
                                                    style={{ color: tokens.colorNeutralForeground1 }}
                                                    title={job.title}
                                                >
                                                    {job.title}
                                                </div>

                                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                    <Badge
                                                        appearance="tint"
                                                        color={stateBadgeColor(job.state)}
                                                        size="small"
                                                        shape="rounded"
                                                    >
                                                        {stateLabel(job.state)}
                                                    </Badge>

                                                    {job.platform && job.platform !== 'unknown' ? (
                                                        <Badge
                                                            appearance="outline"
                                                            color="informative"
                                                            size="small"
                                                            shape="rounded"
                                                        >
                                                            {getPlatformInfo(job.platform).label}
                                                        </Badge>
                                                    ) : null}

                                                    <Badge
                                                        appearance="tint"
                                                        color="informative"
                                                        size="small"
                                                        shape="rounded"
                                                        style={{
                                                            backgroundColor:
                                                                tokens.colorSubtleBackgroundSelected,
                                                            color: tokens.colorNeutralForeground1,
                                                            borderColor: tokens.colorNeutralStroke1,
                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        {displayQualityLabel(
                                                            job.quality,
                                                            job.qualityLabel,
                                                        )}
                                                    </Badge>

                                                    {job.startedAt ? (
                                                        <span
                                                            className="ml-1 text-[11.5px] tabular-nums"
                                                            style={{
                                                                color: tokens.colorNeutralForeground3,
                                                            }}
                                                        >
                                                            {formatRelativeTime(
                                                                job.finishedAt || job.startedAt,
                                                            )}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>

                                            {/* 右侧操作按钮与百分比 */}
                                            <div
                                                className="flex shrink-0 items-center gap-1"
                                                onDoubleClick={(e) => e.stopPropagation()}
                                            >
                                                {!completed && !indeterminate ? (
                                                    <span
                                                        className="mr-1.5 text-[12.5px] font-semibold tabular-nums"
                                                        style={{
                                                            color: tokens.colorBrandForeground1,
                                                        }}
                                                    >
                                                        {Math.round(job.progress)}%
                                                    </span>
                                                ) : null}

                                                {canPauseJob(job.state) ? (
                                                    <Tooltip content="暂停下载" relationship="label">
                                                        <Button
                                                            size="small"
                                                            appearance="subtle"
                                                            icon={<PauseRegular />}
                                                            onClick={() => onJobAction('pause', job)}
                                                        />
                                                    </Tooltip>
                                                ) : null}

                                                {canResumeJob(job.state) ? (
                                                    <Tooltip content="继续下载" relationship="label">
                                                        <Button
                                                            size="small"
                                                            appearance="subtle"
                                                            icon={<PlayRegular />}
                                                            onClick={() =>
                                                                onJobAction('resume', job)
                                                            }
                                                        />
                                                    </Tooltip>
                                                ) : null}

                                                {canRetryJob(job) ? (
                                                    <Button
                                                        size="small"
                                                        appearance="outline"
                                                        icon={<ArrowClockwiseRegular />}
                                                        onClick={() => onJobAction('retry', job)}
                                                    >
                                                        重试
                                                    </Button>
                                                ) : null}

                                                {completed ? (
                                                    <>
                                                        <Tooltip
                                                            content="播放视频（或双击卡片）"
                                                            relationship="label"
                                                        >
                                                            <Button
                                                                size="small"
                                                                appearance="subtle"
                                                                icon={
                                                                    <PlayRegular
                                                                        style={{
                                                                            color: tokens.colorBrandForeground1,
                                                                        }}
                                                                    />
                                                                }
                                                                onClick={() =>
                                                                    onJobAction('open', job)
                                                                }
                                                            />
                                                        </Tooltip>
                                                        <Tooltip
                                                            content="在资源管理器中显示"
                                                            relationship="label"
                                                        >
                                                            <Button
                                                                size="small"
                                                                appearance="subtle"
                                                                icon={<FolderOpenRegular />}
                                                                onClick={() =>
                                                                    onJobAction('reveal', job)
                                                                }
                                                            />
                                                        </Tooltip>
                                                    </>
                                                ) : null}

                                                <Menu positioning="below-end">
                                                    <MenuTrigger disableButtonEnhancement>
                                                        <Tooltip
                                                            content="更多操作"
                                                            relationship="label"
                                                        >
                                                            <Button
                                                                size="small"
                                                                appearance="subtle"
                                                                icon={<MoreHorizontalRegular />}
                                                                aria-label="更多操作"
                                                            />
                                                        </Tooltip>
                                                    </MenuTrigger>
                                                    <MenuPopover>
                                                        {renderJobMenuItems(job)}
                                                    </MenuPopover>
                                                </Menu>
                                            </div>
                                        </div>

                                        {/* Fluent UI 原生进度条 */}
                                        <ProgressBar
                                            thickness="medium"
                                            shape="rounded"
                                            color={progressColor}
                                            value={indeterminate ? undefined : progressFraction}
                                        />

                                        {job.message ? (
                                            <div
                                                className="mt-1.5 break-all text-[12px] leading-relaxed"
                                                style={{
                                                    color:
                                                        job.state === 'failed'
                                                            ? tokens.colorPaletteRedForeground1
                                                            : tokens.colorNeutralForeground3,
                                                }}
                                            >
                                                {job.message}
                                            </div>
                                        ) : null}
                                    </div>
                                </MenuTrigger>
                                <MenuPopover>{renderJobMenuItems(job)}</MenuPopover>
                            </Menu>
                        )
                    })
                )}
            </div>
        </section>
    )
}
