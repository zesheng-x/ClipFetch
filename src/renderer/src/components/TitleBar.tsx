import { Badge, Button, Tooltip, tokens } from '@fluentui/react-components'
import {
    ArrowDownloadFilled,
    WeatherMoonRegular,
    WeatherSunnyRegular,
    DesktopRegular,
    WarningFilled,
} from '@fluentui/react-icons'
import type { AppInfo, ThemeMode } from '../../../shared/types'

interface TitleBarProps {
    appInfo: AppInfo | null
    activeJobCount: number
    themeMode: ThemeMode
    isOutputDirInvalid: boolean
    invalidReason?: string
    onCycleTheme: () => void
    onGoSettings: () => void
}

export function TitleBar({
    appInfo,
    activeJobCount,
    themeMode,
    isOutputDirInvalid,
    invalidReason,
    onCycleTheme,
    onGoSettings,
}: TitleBarProps) {
    const themeLabel =
        themeMode === 'light'
            ? '浅色外观（点击切换深色）'
            : themeMode === 'dark'
              ? '深色外观（点击切换跟随系统）'
              : '跟随系统外观（点击切换浅色）'

    const ThemeIcon =
        themeMode === 'light'
            ? WeatherSunnyRegular
            : themeMode === 'dark'
              ? WeatherMoonRegular
              : DesktopRegular

    return (
        <header
            className="app-drag titlebar-safe-right flex h-[38px] w-full shrink-0 items-center justify-between pl-3.5 select-none"
            style={{ color: tokens.colorNeutralForeground1 }}
        >
            <div className="flex h-full min-w-0 items-center gap-2.5">
                {appInfo?.iconDataUrl ? (
                    <img
                        src={appInfo.iconDataUrl}
                        alt=""
                        className="h-4.5 w-4.5 shrink-0 rounded-[4px]"
                        draggable={false}
                    />
                ) : (
                    <div
                        className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[4px]"
                        style={{
                            backgroundColor: tokens.colorBrandBackground,
                            color: tokens.colorNeutralForegroundOnBrand,
                        }}
                    >
                        <ArrowDownloadFilled fontSize={12} />
                    </div>
                )}

                <span className="truncate text-[12px] font-medium tracking-tight">
                    {appInfo?.name || '泽晟视频下载器'}
                </span>

                {activeJobCount > 0 ? (
                    <Badge
                        appearance="tint"
                        color="brand"
                        size="small"
                        shape="circular"
                        className="ml-1"
                    >
                        正在下载 {activeJobCount}
                    </Badge>
                ) : null}

                {isOutputDirInvalid ? (
                    <Tooltip
                        content={invalidReason || '当前保存目录无效，点击前往设置修正'}
                        relationship="label"
                    >
                        <Button
                            appearance="subtle"
                            size="small"
                            className="app-no-drag !h-6 !min-w-0 !px-2"
                            icon={<WarningFilled style={{ color: tokens.colorPaletteRedForeground1 }} />}
                            onClick={onGoSettings}
                        >
                            <span
                                className="text-[11.5px]"
                                style={{ color: tokens.colorPaletteRedForeground1 }}
                            >
                                目录异常
                            </span>
                        </Button>
                    </Tooltip>
                ) : null}
            </div>

            <div className="app-no-drag flex items-center gap-1 pr-2">
                <Tooltip content={themeLabel} relationship="label">
                    <Button
                        appearance="subtle"
                        size="small"
                        icon={<ThemeIcon fontSize={15} />}
                        onClick={onCycleTheme}
                        aria-label={themeLabel}
                        className="!h-7 !w-7 !min-w-0"
                    />
                </Tooltip>
            </div>
        </header>
    )
}
