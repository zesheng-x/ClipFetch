import { useEffect, useRef, useState } from 'react'
import {
    Button,
    Dropdown,
    Input,
    MessageBar,
    MessageBarBody,
    Option,
    SpinButton,
    Switch,
    tokens,
} from '@fluentui/react-components'
import {
    ArrowResetRegular,
    CheckmarkCircleRegular,
    ColorRegular,
    FilmstripRegular,
    FolderOpenRegular,
    FolderRegular,
    GlobeRegular,
    OptionsRegular,
    WarningRegular,
} from '@fluentui/react-icons'
import { QUALITY_OPTIONS, getQualityOption, type QualityValue } from '../../../shared/quality'
import type { AppSettings, OutputDirValidation, ThemeMode } from '../../../shared/types'

interface SettingsViewProps {
    settings: AppSettings
    outputDirDraft: string
    defaultOutputDir: string
    validation: OutputDirValidation | null
    autoFocusPath: boolean
    onClearAutoFocus: () => void
    onOutputDirChange: (value: string) => void
    onOutputDirBlur: () => void
    onBrowseOutputDir: () => void
    onOpenOutputDir: () => void
    onQualityChange: (quality: QualityValue) => void
    onThreadsChange: (threads: number) => void
    onToggleOrganize: (checked: boolean) => void
    onToggleRemuxMp4: (checked: boolean) => void
    onProxyChange: (patch: { proxyEnabled?: boolean; proxyUrl?: string }) => void
    onThemeChange: (theme: ThemeMode) => void
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
    { value: 'light', label: '浅色模式' },
    { value: 'dark', label: '深色模式' },
    { value: 'system', label: '跟随系统' },
]

export function SettingsView({
    settings,
    outputDirDraft,
    defaultOutputDir,
    validation,
    autoFocusPath,
    onClearAutoFocus,
    onOutputDirChange,
    onOutputDirBlur,
    onBrowseOutputDir,
    onOpenOutputDir,
    onQualityChange,
    onThreadsChange,
    onToggleOrganize,
    onToggleRemuxMp4,
    onProxyChange,
    onThemeChange,
}: SettingsViewProps) {
    const inputRef = useRef<HTMLInputElement | null>(null)
    const [proxyDraft, setProxyDraft] = useState(settings.proxyUrl)

    useEffect(() => {
        setProxyDraft(settings.proxyUrl)
    }, [settings.proxyUrl])

    useEffect(() => {
        if (autoFocusPath) {
            const timer = window.setTimeout(() => {
                inputRef.current?.focus()
                inputRef.current?.select()
                onClearAutoFocus()
            }, 40)
            return () => window.clearTimeout(timer)
        }
    }, [autoFocusPath, onClearAutoFocus])

    const isInvalid = validation !== null && !validation.valid
    const isValid = validation !== null && validation.valid
    const isCustomDir =
        Boolean(defaultOutputDir) &&
        outputDirDraft.trim().toLowerCase() !== defaultOutputDir.trim().toLowerCase()

    const currentTheme: ThemeMode = settings.theme ?? 'light'
    const currentThemeOption =
        THEME_OPTIONS.find((item) => item.value === currentTheme) ?? THEME_OPTIONS[0]
    const currentQuality = getQualityOption(settings.quality)

    function flushProxyUrl(): void {
        const next = proxyDraft.trim()
        if (next !== settings.proxyUrl) {
            onProxyChange({ proxyUrl: next })
        }
    }

    const cardStyle = {
        backgroundColor: tokens.colorNeutralBackground1,
        border: `1px solid ${tokens.colorNeutralStroke2}`,
    }

    return (
        <div className="h-full overflow-y-auto px-6 py-5">
            <div className="mx-auto flex max-w-[780px] flex-col gap-5 pb-4">
                <h1
                    className="text-[22px] font-semibold tracking-tight"
                    style={{ color: tokens.colorNeutralForeground1 }}
                >
                    设置
                </h1>

                {/* 分组 1：存储与归档 */}
                <div className="flex flex-col gap-2">
                    <h2
                        className="px-0.5 text-[13px] font-semibold"
                        style={{ color: tokens.colorNeutralForeground2 }}
                    >
                        存储与归档
                    </h2>

                    {/* 下载目录 */}
                    <div className="flex flex-col gap-3 rounded-[8px] p-4" style={cardStyle}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-3">
                                <FolderRegular
                                    fontSize={20}
                                    style={{ color: tokens.colorBrandForeground1 }}
                                />
                                <div
                                    className="text-[14px] font-medium"
                                    style={{ color: tokens.colorNeutralForeground1 }}
                                >
                                    视频保存目录
                                </div>
                            </div>

                            {isCustomDir ? (
                                <Button
                                    size="small"
                                    appearance="subtle"
                                    icon={<ArrowResetRegular />}
                                    onClick={() => onOutputDirChange(defaultOutputDir)}
                                >
                                    恢复默认目录
                                </Button>
                            ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                            <Input
                                ref={inputRef}
                                className="min-w-[200px] flex-1"
                                spellCheck={false}
                                value={outputDirDraft}
                                onChange={(_e, data) => onOutputDirChange(data.value)}
                                onBlur={onOutputDirBlur}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        onOutputDirBlur()
                                    }
                                }}
                                placeholder={defaultOutputDir || '例如：D:\\Videos'}
                                contentAfter={
                                    isInvalid ? (
                                        <WarningRegular
                                            style={{ color: tokens.colorPaletteRedForeground1 }}
                                        />
                                    ) : isValid ? (
                                        <CheckmarkCircleRegular
                                            style={{ color: tokens.colorPaletteGreenForeground1 }}
                                        />
                                    ) : undefined
                                }
                            />
                            <Button appearance="secondary" onClick={onBrowseOutputDir}>
                                浏览文件夹…
                            </Button>
                            <Button
                                appearance="outline"
                                icon={<FolderOpenRegular />}
                                disabled={isInvalid}
                                onClick={onOpenOutputDir}
                            >
                                打开
                            </Button>
                        </div>

                        {isInvalid ? (
                            <MessageBar intent="error">
                                <MessageBarBody>
                                    {validation.reason || '当前保存目录不合规，请重新选择有效路径'}
                                </MessageBarBody>
                            </MessageBar>
                        ) : null}
                    </div>

                    {/* 按平台分目录 */}
                    <div
                        className="flex items-center justify-between gap-4 rounded-[8px] px-4 py-3.5"
                        style={cardStyle}
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <FolderOpenRegular
                                fontSize={20}
                                style={{ color: tokens.colorBrandForeground1 }}
                            />
                            <div
                                className="text-[14px] font-medium"
                                style={{ color: tokens.colorNeutralForeground1 }}
                            >
                                按视频平台自动建立子文件夹
                            </div>
                        </div>
                        <Switch
                            checked={settings.organizeByPlatform}
                            onChange={(_e, data) => onToggleOrganize(data.checked)}
                        />
                    </div>
                </div>

                {/* 分组 2：下载与转码 */}
                <div className="flex flex-col gap-2">
                    <h2
                        className="px-0.5 text-[13px] font-semibold"
                        style={{ color: tokens.colorNeutralForeground2 }}
                    >
                        下载与封装参数
                    </h2>

                    <div
                        className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] px-4 py-3.5"
                        style={cardStyle}
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <OptionsRegular
                                fontSize={20}
                                style={{ color: tokens.colorBrandForeground1 }}
                            />
                            <div
                                className="text-[14px] font-medium"
                                style={{ color: tokens.colorNeutralForeground1 }}
                            >
                                默认画质与并发线程数
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <Dropdown
                                value={currentQuality.label}
                                selectedOptions={[String(settings.quality)]}
                                onOptionSelect={(_e, data) => {
                                    if (data.optionValue !== undefined) {
                                        onQualityChange(Number(data.optionValue) as QualityValue)
                                    }
                                }}
                                className="!min-w-[116px]"
                            >
                                {QUALITY_OPTIONS.map((opt) => (
                                    <Option
                                        key={opt.value}
                                        value={String(opt.value)}
                                        text={opt.label}
                                    >
                                        {opt.label}
                                    </Option>
                                ))}
                            </Dropdown>

                            <SpinButton
                                min={1}
                                max={32}
                                step={1}
                                value={settings.threads}
                                onChange={(_e, data) => {
                                    if (typeof data.value === 'number' && Number.isFinite(data.value)) {
                                        onThreadsChange(data.value)
                                    } else if (data.displayValue !== undefined) {
                                        const parsed = Number.parseInt(data.displayValue, 10)
                                        if (Number.isFinite(parsed)) {
                                            onThreadsChange(parsed)
                                        }
                                    }
                                }}
                                className="!w-[86px]"
                            />
                        </div>
                    </div>

                    <div
                        className="flex items-center justify-between gap-4 rounded-[8px] px-4 py-3.5"
                        style={cardStyle}
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <FilmstripRegular
                                fontSize={20}
                                style={{ color: tokens.colorBrandForeground1 }}
                            />
                            <div
                                className="text-[14px] font-medium"
                                style={{ color: tokens.colorNeutralForeground1 }}
                            >
                                自动封装为 MP4 格式
                            </div>
                        </div>
                        <Switch
                            checked={settings.remuxMp4}
                            onChange={(_e, data) => onToggleRemuxMp4(data.checked)}
                        />
                    </div>
                </div>

                {/* 分组 3：网络与代理 */}
                <div className="flex flex-col gap-2">
                    <h2
                        className="px-0.5 text-[13px] font-semibold"
                        style={{ color: tokens.colorNeutralForeground2 }}
                    >
                        网络代理
                    </h2>

                    <div className="flex flex-col gap-3.5 rounded-[8px] p-4" style={cardStyle}>
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <GlobeRegular
                                    fontSize={20}
                                    style={{ color: tokens.colorBrandForeground1 }}
                                />
                                <div
                                    className="text-[14px] font-medium"
                                    style={{ color: tokens.colorNeutralForeground1 }}
                                >
                                    启用本地网络代理（用于海外平台）
                                </div>
                            </div>
                            <Switch
                                checked={settings.proxyEnabled}
                                onChange={(_e, data) =>
                                    onProxyChange({ proxyEnabled: data.checked })
                                }
                            />
                        </div>

                        <div
                            className="flex flex-col gap-1.5 pt-3"
                            style={{ borderTop: `1px solid ${tokens.colorNeutralStrokeSubtle}` }}
                        >
                            <span
                                className="text-[12px]"
                                style={{ color: tokens.colorNeutralForeground2 }}
                            >
                                代理地址（支持 HTTP / HTTPS / SOCKS5）
                            </span>
                            <Input
                                disabled={!settings.proxyEnabled}
                                spellCheck={false}
                                value={proxyDraft}
                                onChange={(_e, data) => setProxyDraft(data.value)}
                                onBlur={flushProxyUrl}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        flushProxyUrl()
                                    }
                                }}
                                placeholder="http://127.0.0.1:7897"
                            />
                        </div>
                    </div>
                </div>

                {/* 分组 4：个性化外观 */}
                <div className="flex flex-col gap-2">
                    <h2
                        className="px-0.5 text-[13px] font-semibold"
                        style={{ color: tokens.colorNeutralForeground2 }}
                    >
                        个性化外观
                    </h2>

                    <div
                        className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] px-4 py-3.5"
                        style={cardStyle}
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <ColorRegular
                                fontSize={20}
                                style={{ color: tokens.colorBrandForeground1 }}
                            />
                            <div
                                className="text-[14px] font-medium"
                                style={{ color: tokens.colorNeutralForeground1 }}
                            >
                                应用颜色主题
                            </div>
                        </div>

                        <Dropdown
                            value={currentThemeOption.label}
                            selectedOptions={[currentTheme]}
                            onOptionSelect={(_e, data) => {
                                if (data.optionValue) {
                                    onThemeChange(data.optionValue as ThemeMode)
                                }
                            }}
                            className="!min-w-[140px]"
                        >
                            {THEME_OPTIONS.map((opt) => (
                                <Option key={opt.value} value={opt.value} text={opt.label}>
                                    {opt.label}
                                </Option>
                            ))}
                        </Dropdown>
                    </div>
                </div>
            </div>
        </div>
    )
}
