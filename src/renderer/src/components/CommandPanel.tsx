import type { RefObject } from 'react'
import {
    Badge,
    Button,
    Dropdown,
    Input,
    MessageBar,
    MessageBarActions,
    MessageBarBody,
    Option,
    SpinButton,
    Spinner,
    Tooltip,
    tokens,
} from '@fluentui/react-components'
import {
    ArrowDownloadRegular,
    ClipboardPasteRegular,
    DismissRegular,
    FolderOpenRegular,
    GlobeRegular,
    LinkRegular,
    TextBulletListSquareSearchRegular,
    WarningRegular,
} from '@fluentui/react-icons'
import type { PlatformInfo } from '../../../shared/platform'
import { QUALITY_OPTIONS, getQualityOption, type QualityValue } from '../../../shared/quality'
import type { AppSettings } from '../../../shared/types'

interface CommandPanelProps {
    mode: 'downloads' | 'episodes'
    urlInputRef: RefObject<HTMLInputElement | null>
    url: string
    onUrlChange: (value: string) => void
    detected: PlatformInfo
    settings: AppSettings
    isOutputDirInvalid: boolean
    onCommitThreads: (value: number) => void
    onQualityChange: (quality: QualityValue) => void
    parsing: boolean
    submittingDownload: boolean
    onPaste: () => void
    onParse: () => void
    onDownloadDirect: () => void
    onOpenOutputDir: () => void
    onOpenSettings: (focusPath?: boolean) => void
}

export function CommandPanel({
    mode,
    urlInputRef,
    url,
    onUrlChange,
    detected,
    settings,
    isOutputDirInvalid,
    onCommitThreads,
    onQualityChange,
    parsing,
    submittingDownload,
    onPaste,
    onParse,
    onDownloadDirect,
    onOpenOutputDir,
    onOpenSettings,
}: CommandPanelProps) {
    const isCctv = detected.id === 'cctv'
    const isEpisodesMode = mode === 'episodes'
    const showProxyHint =
        detected.id !== 'unknown' && Boolean(detected.needsProxy) && !settings.proxyEnabled
    const currentQuality = getQualityOption(settings.quality)

    return (
        <section
            className="shrink-0 rounded-[8px] p-4"
            style={{
                backgroundColor: tokens.colorNeutralBackground1,
                border: `1px solid ${tokens.colorNeutralStroke2}`,
                boxShadow: tokens.shadow2,
            }}
        >
            <div className="flex flex-col gap-3">
                {/* 顶部识别状态行 */}
                <div className="flex min-h-[24px] flex-wrap items-center gap-2">
                    <span
                        className="text-[14px] font-semibold"
                        style={{ color: tokens.colorNeutralForeground1 }}
                    >
                        {isEpisodesMode ? '剧集解析' : '新建下载'}
                    </span>
                    {detected.id !== 'unknown' ? (
                        <Badge appearance="tint" color="brand" shape="rounded" size="medium">
                            已识别：{detected.label}
                        </Badge>
                    ) : null}
                </div>

                {/* 海外站点未开启代理的原生 MessageBar 提醒 */}
                {showProxyHint ? (
                    <MessageBar intent="warning" layout="singleline">
                        <MessageBarBody>
                            <span className="inline-flex items-center gap-1.5 text-[12.5px]">
                                <GlobeRegular fontSize={15} />
                                检测到海外平台链接，国内网络建议开启代理后下载。
                            </span>
                        </MessageBarBody>
                        <MessageBarActions>
                            <Button
                                size="small"
                                appearance="transparent"
                                onClick={() => onOpenSettings(false)}
                            >
                                配置代理
                            </Button>
                        </MessageBarActions>
                    </MessageBar>
                ) : null}

                {/* 主链接输入框 + 操作按钮组 */}
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <Input
                        ref={urlInputRef}
                        size="large"
                        appearance="outline"
                        className="min-w-[240px] flex-1"
                        value={url}
                        onChange={(_e, data) => onUrlChange(data.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && !parsing && !submittingDownload) {
                                if (isEpisodesMode) {
                                    onParse()
                                } else {
                                    onDownloadDirect()
                                }
                            }
                        }}
                        placeholder={
                            isEpisodesMode
                                ? '粘贴剧集、合集或播放列表链接'
                                : '粘贴视频链接或分享口令'
                        }
                        contentBefore={
                            <LinkRegular
                                fontSize={18}
                                style={{ color: tokens.colorNeutralForeground3 }}
                            />
                        }
                        contentAfter={
                            url ? (
                                <Tooltip content="清空输入" relationship="label">
                                    <Button
                                        appearance="subtle"
                                        size="small"
                                        icon={<DismissRegular fontSize={14} />}
                                        aria-label="清空输入"
                                        onClick={() => {
                                            onUrlChange('')
                                            urlInputRef.current?.focus()
                                        }}
                                        className="!h-6 !w-6 !min-w-0"
                                    />
                                </Tooltip>
                            ) : undefined
                        }
                    />

                    <div className="flex shrink-0 items-center gap-2">
                        <Tooltip content="粘贴剪贴板 (Ctrl+V)" relationship="label">
                            <Button
                                size="large"
                                appearance="secondary"
                                icon={<ClipboardPasteRegular />}
                                onClick={onPaste}
                            >
                                粘贴
                            </Button>
                        </Tooltip>

                        {isEpisodesMode ? (
                            <Button
                                size="large"
                                appearance="primary"
                                disabled={parsing}
                                icon={
                                    parsing ? (
                                        <Spinner size="tiny" appearance="inverted" />
                                    ) : (
                                        <TextBulletListSquareSearchRegular />
                                    )
                                }
                                onClick={onParse}
                            >
                                {parsing ? '解析中…' : '解析剧集'}
                            </Button>
                        ) : (
                            <Button
                                size="large"
                                appearance="primary"
                                disabled={submittingDownload}
                                icon={
                                    submittingDownload ? (
                                        <Spinner size="tiny" appearance="inverted" />
                                    ) : (
                                        <ArrowDownloadRegular />
                                    )
                                }
                                onClick={onDownloadDirect}
                            >
                                立即下载
                            </Button>
                        )}
                    </div>
                </div>

                {/* 底部快捷参数控制栏 */}
                <div
                    className="flex flex-wrap items-center justify-between gap-3 pt-2.5"
                    style={{ borderTop: `1px solid ${tokens.colorNeutralStrokeSubtle}` }}
                >
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span
                                className="text-[12.5px]"
                                style={{ color: tokens.colorNeutralForeground2 }}
                            >
                                首选画质
                            </span>
                            <Dropdown
                                size="small"
                                className="!min-w-[108px]"
                                value={currentQuality.label}
                                selectedOptions={[String(settings.quality)]}
                                onOptionSelect={(_e, data) => {
                                    if (data.optionValue !== undefined) {
                                        onQualityChange(Number(data.optionValue) as QualityValue)
                                    }
                                }}
                            >
                                {QUALITY_OPTIONS.map((opt) => (
                                    <Option
                                        key={opt.value}
                                        value={String(opt.value)}
                                        text={opt.label}
                                    >
                                        <div className="flex w-full items-center justify-between gap-3">
                                            <span className="font-medium">{opt.label}</span>
                                            <span
                                                className="text-[11.5px]"
                                                style={{ color: tokens.colorNeutralForeground3 }}
                                            >
                                                {opt.value === 0 ? '最高可用' : `≤${opt.maxHeight}P`}
                                            </span>
                                        </div>
                                    </Option>
                                ))}
                            </Dropdown>
                        </div>

                        <div className="flex items-center gap-2">
                            <span
                                className="text-[12.5px]"
                                style={{ color: tokens.colorNeutralForeground2 }}
                            >
                                {isCctv ? '下载线程' : '分片并发'}
                            </span>
                            <SpinButton
                                size="small"
                                min={1}
                                max={32}
                                step={1}
                                value={settings.threads}
                                onChange={(_e, data) => {
                                    if (typeof data.value === 'number' && Number.isFinite(data.value)) {
                                        onCommitThreads(data.value)
                                    } else if (data.displayValue !== undefined) {
                                        const parsed = Number.parseInt(data.displayValue, 10)
                                        if (Number.isFinite(parsed)) {
                                            onCommitThreads(parsed)
                                        }
                                    }
                                }}
                                className="!w-[82px]"
                            />
                        </div>
                    </div>

                    {/* 保存路径状态与快捷打开 */}
                    <div className="flex min-w-0 items-center gap-1">
                        {isOutputDirInvalid ? (
                            <Button
                                size="small"
                                appearance="subtle"
                                icon={
                                    <WarningRegular
                                        style={{ color: tokens.colorPaletteRedForeground1 }}
                                    />
                                }
                                onClick={() => onOpenSettings(true)}
                            >
                                <span style={{ color: tokens.colorPaletteRedForeground1 }}>
                                    保存目录无效，点击修改
                                </span>
                            </Button>
                        ) : (
                            <>
                                <Tooltip
                                    content={`在资源管理器中打开：${settings.outputDir}`}
                                    relationship="label"
                                >
                                    <Button
                                        size="small"
                                        appearance="subtle"
                                        icon={
                                            <FolderOpenRegular
                                                style={{ color: tokens.colorBrandForeground1 }}
                                            />
                                        }
                                        onClick={onOpenOutputDir}
                                        className="max-w-[330px]"
                                    >
                                        <span
                                            className="truncate text-[12px] font-normal"
                                            style={{ color: tokens.colorNeutralForeground2 }}
                                        >
                                            保存至：{settings.outputDir}
                                        </span>
                                    </Button>
                                </Tooltip>
                                <Button
                                    size="small"
                                    appearance="transparent"
                                    onClick={() => onOpenSettings(true)}
                                >
                                    更改
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}
