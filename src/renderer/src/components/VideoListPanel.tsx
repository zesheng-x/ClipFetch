import { useMemo, useRef, useState } from 'react'
import {
    Badge,
    Button,
    Checkbox,
    Input,
    Tooltip,
    tokens,
} from '@fluentui/react-components'
import {
    ArrowDownloadRegular,
    DeleteRegular,
    DismissRegular,
    SearchRegular,
    VideoClipMultipleRegular,
} from '@fluentui/react-icons'
import type { VideoItem } from '../../../shared/types'
import { formatDuration } from '../utils/format'

interface VideoListPanelProps {
    videos: VideoItem[]
    selectedGuids: Set<string>
    submittingDownload: boolean
    onSelectGuids: (next: Set<string>) => void
    onRemoveItem: (item: VideoItem) => void
    onRemoveSelected: () => void
    onClearList: () => void
    onDownloadSelected: () => void
    onDownloadSingle: (item: VideoItem) => void
}

export function VideoListPanel({
    videos,
    selectedGuids,
    submittingDownload,
    onSelectGuids,
    onRemoveItem,
    onRemoveSelected,
    onClearList,
    onDownloadSelected,
    onDownloadSingle,
}: VideoListPanelProps) {
    const [keyword, setKeyword] = useState('')
    const lastClickedIndexRef = useRef<number | null>(null)

    const filteredVideos = useMemo(() => {
        const q = keyword.trim().toLowerCase()
        if (!q) {
            return videos
        }
        return videos.filter((item) => item.title.toLowerCase().includes(q))
    }, [videos, keyword])

    const selectedFilteredCount = useMemo(
        () => filteredVideos.filter((item) => selectedGuids.has(item.guid)).length,
        [filteredVideos, selectedGuids],
    )

    const allFilteredSelected =
        filteredVideos.length > 0 && selectedFilteredCount === filteredVideos.length
    const someFilteredSelected = selectedFilteredCount > 0 && !allFilteredSelected

    function handleToggleAllFiltered(): void {
        if (filteredVideos.length === 0) {
            return
        }
        const next = new Set(selectedGuids)
        if (allFilteredSelected) {
            for (const item of filteredVideos) {
                next.delete(item.guid)
            }
        } else {
            for (const item of filteredVideos) {
                next.add(item.guid)
            }
        }
        onSelectGuids(next)
    }

    function handleRowSelect(indexInFiltered: number, guid: string, shiftKey: boolean): void {
        const next = new Set(selectedGuids)
        const shouldSelect = !next.has(guid)

        if (shiftKey && lastClickedIndexRef.current !== null && filteredVideos.length > 0) {
            const start = Math.max(0, Math.min(lastClickedIndexRef.current, indexInFiltered))
            const end = Math.min(
                filteredVideos.length - 1,
                Math.max(lastClickedIndexRef.current, indexInFiltered),
            )
            for (let i = start; i <= end; i += 1) {
                const targetGuid = filteredVideos[i].guid
                if (shouldSelect) {
                    next.add(targetGuid)
                } else {
                    next.delete(targetGuid)
                }
            }
        } else if (shouldSelect) {
            next.add(guid)
        } else {
            next.delete(guid)
        }

        lastClickedIndexRef.current = indexInFiltered
        onSelectGuids(next)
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
            {/* 头部工具栏 */}
            <div
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                style={{ borderBottom: `1px solid ${tokens.colorNeutralStrokeSubtle}` }}
            >
                <div className="flex min-h-[32px] flex-wrap items-center gap-2.5">
                    <span
                        className="text-[14px] font-semibold"
                        style={{ color: tokens.colorNeutralForeground1 }}
                    >
                        解析剧集列表
                    </span>
                    <Badge appearance="tint" color="brand" size="small" shape="circular">
                        {videos.length}
                    </Badge>

                    {videos.length > 0 ? (
                        <Input
                            size="small"
                            placeholder="搜索剧集标题…"
                            value={keyword}
                            onChange={(_e, data) => setKeyword(data.value)}
                            className="!w-44"
                            contentBefore={
                                <SearchRegular
                                    fontSize={14}
                                    style={{ color: tokens.colorNeutralForeground3 }}
                                />
                            }
                            contentAfter={
                                keyword ? (
                                    <Button
                                        size="small"
                                        appearance="subtle"
                                        icon={<DismissRegular fontSize={12} />}
                                        onClick={() => setKeyword('')}
                                        className="!h-5 !w-5 !min-w-0"
                                    />
                                ) : undefined
                            }
                        />
                    ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {videos.length > 0 ? (
                        <Button
                            size="small"
                            appearance="secondary"
                            disabled={filteredVideos.length === 0}
                            onClick={handleToggleAllFiltered}
                        >
                            {allFilteredSelected ? '取消全选' : '全选'}
                        </Button>
                    ) : null}

                    {selectedGuids.size > 0 ? (
                        <Button
                            size="small"
                            appearance="subtle"
                            icon={
                                <DeleteRegular
                                    style={{ color: tokens.colorPaletteRedForeground1 }}
                                />
                            }
                            onClick={onRemoveSelected}
                        >
                            <span style={{ color: tokens.colorPaletteRedForeground1 }}>
                                移除选中
                            </span>
                        </Button>
                    ) : null}

                    {videos.length > 0 ? (
                        <Button size="small" appearance="subtle" onClick={onClearList}>
                            清空列表
                        </Button>
                    ) : null}

                    <Button
                        size="small"
                        appearance="primary"
                        disabled={submittingDownload || selectedGuids.size === 0}
                        icon={<ArrowDownloadRegular />}
                        onClick={onDownloadSelected}
                    >
                        {submittingDownload
                            ? '加入队列中…'
                            : `下载选中 (${selectedGuids.size})`}
                    </Button>
                </div>
            </div>

            {/* 列表主体 */}
            <div className="min-h-0 flex-1 overflow-auto">
                {videos.length === 0 ? (
                    <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 px-4 text-center">
                        <div
                            className="flex h-14 w-14 items-center justify-center rounded-2xl"
                            style={{
                                backgroundColor: tokens.colorNeutralBackground3,
                                color: tokens.colorBrandForeground1,
                            }}
                        >
                            <VideoClipMultipleRegular fontSize={28} />
                        </div>
                        <div
                            className="text-[14.5px] font-semibold"
                            style={{ color: tokens.colorNeutralForeground2 }}
                        >
                            暂无剧集列表
                        </div>
                    </div>
                ) : filteredVideos.length === 0 ? (
                    <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2">
                        <span
                            className="text-[13px]"
                            style={{ color: tokens.colorNeutralForeground3 }}
                        >
                            未找到匹配「{keyword}」的剧集
                        </span>
                        <Button size="small" appearance="subtle" onClick={() => setKeyword('')}>
                            清除筛选
                        </Button>
                    </div>
                ) : (
                    <table className="w-full table-fixed border-collapse text-left text-[13px]">
                        <thead
                            className="sticky top-0 z-10 text-[12px]"
                            style={{
                                backgroundColor: tokens.colorNeutralBackground2,
                                borderBottom: `1px solid ${tokens.colorNeutralStrokeSubtle}`,
                                color: tokens.colorNeutralForeground3,
                            }}
                        >
                            <tr>
                                <th className="w-11 px-3 py-2 font-medium">
                                    <Checkbox
                                        checked={
                                            allFilteredSelected
                                                ? true
                                                : someFilteredSelected
                                                  ? 'mixed'
                                                  : false
                                        }
                                        onChange={handleToggleAllFiltered}
                                        aria-label="全选当前列表"
                                    />
                                </th>
                                <th className="px-2 py-2 font-medium">剧集标题</th>
                                <th className="w-20 px-2 py-2 font-medium">时长</th>
                                <th className="w-26 px-2 py-2 font-medium">发布日期</th>
                                <th className="w-20 px-3 py-2 text-right font-medium">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredVideos.map((item, idx) => {
                                const selected = selectedGuids.has(item.guid)
                                return (
                                    <tr
                                        key={`${item.guid}-${item.index}`}
                                        onClick={(event) =>
                                            handleRowSelect(idx, item.guid, event.shiftKey)
                                        }
                                        className="cursor-pointer transition-colors"
                                        style={{
                                            backgroundColor: selected
                                                ? tokens.colorSubtleBackgroundSelected
                                                : 'transparent',
                                            borderBottom: `1px solid ${tokens.colorNeutralStrokeSubtle}`,
                                        }}
                                        onMouseEnter={(e) => {
                                            if (!selected) {
                                                e.currentTarget.style.backgroundColor =
                                                    tokens.colorSubtleBackgroundHover
                                            }
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = selected
                                                ? tokens.colorSubtleBackgroundSelected
                                                : 'transparent'
                                        }}
                                    >
                                        <td
                                            className="px-3 py-1.5"
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            <Checkbox
                                                checked={selected}
                                                onChange={(event) => {
                                                    const shift =
                                                        event.nativeEvent instanceof MouseEvent &&
                                                        event.nativeEvent.shiftKey
                                                    handleRowSelect(idx, item.guid, shift)
                                                }}
                                            />
                                        </td>
                                        <td
                                            className="truncate px-2 py-2.5"
                                            style={{ color: tokens.colorNeutralForeground1 }}
                                            title={item.title}
                                        >
                                            <span
                                                className="mr-1.5 text-[12px] tabular-nums"
                                                style={{ color: tokens.colorNeutralForeground3 }}
                                            >
                                                {item.index}.
                                            </span>
                                            {item.title}
                                        </td>
                                        <td
                                            className="px-2 py-2.5 text-[12px] tabular-nums"
                                            style={{ color: tokens.colorNeutralForeground2 }}
                                        >
                                            {formatDuration(item.length)}
                                        </td>
                                        <td
                                            className="truncate px-2 py-2.5 text-[12px] tabular-nums"
                                            style={{ color: tokens.colorNeutralForeground3 }}
                                        >
                                            {item.time || '-'}
                                        </td>
                                        <td
                                            className="px-3 py-1.5 text-right"
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            <div className="inline-flex items-center justify-end gap-0.5">
                                                <Tooltip content="单独下载此集" relationship="label">
                                                    <Button
                                                        size="small"
                                                        appearance="subtle"
                                                        disabled={submittingDownload}
                                                        icon={
                                                            <ArrowDownloadRegular
                                                                style={{
                                                                    color: tokens.colorBrandForeground1,
                                                                }}
                                                            />
                                                        }
                                                        onClick={() => onDownloadSingle(item)}
                                                    />
                                                </Tooltip>
                                                <Tooltip content="从列表中移除" relationship="label">
                                                    <Button
                                                        size="small"
                                                        appearance="subtle"
                                                        icon={<DeleteRegular />}
                                                        onClick={() => onRemoveItem(item)}
                                                    />
                                                </Tooltip>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    )
}
