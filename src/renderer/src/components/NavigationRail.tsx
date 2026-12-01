import { Badge, Tooltip, tokens } from '@fluentui/react-components'
import {
    ArrowDownloadFilled,
    ArrowDownloadRegular,
    InfoFilled,
    InfoRegular,
    SettingsFilled,
    SettingsRegular,
    VideoClipMultipleFilled,
    VideoClipMultipleRegular,
} from '@fluentui/react-icons'

export type NavPage = 'downloads' | 'episodes' | 'settings' | 'about'

interface NavigationRailProps {
    activePage: NavPage
    onSelectPage: (page: NavPage) => void
    activeJobCount: number
    episodeCount: number
    isOutputDirInvalid: boolean
}

export function NavigationRail({
    activePage,
    onSelectPage,
    activeJobCount,
    episodeCount,
    isOutputDirInvalid,
}: NavigationRailProps) {
    const topItems: Array<{
        key: NavPage
        label: string
        shortcut?: string
        badge?: number
        icon: typeof ArrowDownloadRegular
        activeIcon: typeof ArrowDownloadFilled
    }> = [
        {
            key: 'downloads',
            label: '下载中心',
            badge: activeJobCount > 0 ? activeJobCount : undefined,
            icon: ArrowDownloadRegular,
            activeIcon: ArrowDownloadFilled,
        },
        {
            key: 'episodes',
            label: '剧集解析',
            badge: episodeCount > 0 ? episodeCount : undefined,
            icon: VideoClipMultipleRegular,
            activeIcon: VideoClipMultipleFilled,
        },
    ]

    const bottomItems: Array<{
        key: NavPage
        label: string
        shortcut?: string
        dangerDot?: boolean
        icon: typeof SettingsRegular
        activeIcon: typeof SettingsFilled
    }> = [
        {
            key: 'settings',
            label: '设置',
            shortcut: 'Ctrl+,',
            dangerDot: isOutputDirInvalid,
            icon: SettingsRegular,
            activeIcon: SettingsFilled,
        },
        {
            key: 'about',
            label: '关于',
            shortcut: 'F1',
            icon: InfoRegular,
            activeIcon: InfoFilled,
        },
    ]

    function renderNavButton(item: {
        key: NavPage
        label: string
        shortcut?: string
        badge?: number
        dangerDot?: boolean
        icon: typeof ArrowDownloadRegular
        activeIcon: typeof ArrowDownloadFilled
    }) {
        const selected = activePage === item.key
        const Icon = selected ? item.activeIcon : item.icon
        const tipText = item.shortcut ? `${item.label} (${item.shortcut})` : item.label

        return (
            <Tooltip key={item.key} content={tipText} relationship="description" positioning="after">
                <button
                    type="button"
                    onClick={() => onSelectPage(item.key)}
                    className="group relative flex h-10 w-full cursor-pointer items-center justify-between rounded-[6px] px-3 text-left text-[13.5px] transition-colors outline-none"
                    style={{
                        backgroundColor: selected
                            ? tokens.colorSubtleBackgroundSelected
                            : 'transparent',
                        color: selected
                            ? tokens.colorNeutralForeground1
                            : tokens.colorNeutralForeground2,
                        fontWeight: selected ? 600 : 400,
                    }}
                    onMouseEnter={(e) => {
                        if (!selected) {
                            e.currentTarget.style.backgroundColor = tokens.colorSubtleBackgroundHover
                        }
                    }}
                    onMouseLeave={(e) => {
                        if (!selected) {
                            e.currentTarget.style.backgroundColor = 'transparent'
                        }
                    }}
                >
                    {/* WinUI 3 左边缘胶囊高亮指示条 */}
                    {selected ? (
                        <span
                            className="absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full"
                            style={{ backgroundColor: tokens.colorBrandStroke1 }}
                        />
                    ) : null}

                    <span className="flex min-w-0 items-center gap-3">
                        <Icon
                            fontSize={19}
                            style={{
                                color: selected
                                    ? tokens.colorBrandForeground1
                                    : tokens.colorNeutralForeground2,
                            }}
                        />
                        <span className="truncate leading-none">{item.label}</span>
                    </span>

                    {item.badge !== undefined ? (
                        <Badge
                            appearance={selected ? 'filled' : 'tint'}
                            color="brand"
                            size="small"
                            shape="circular"
                        >
                            {item.badge}
                        </Badge>
                    ) : item.dangerDot ? (
                        <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: tokens.colorPaletteRedBackground3 }}
                        />
                    ) : null}
                </button>
            </Tooltip>
        )
    }

    return (
        <aside className="flex h-full w-[196px] shrink-0 flex-col justify-between px-2 pt-1 pb-3 select-none">
            <nav className="flex flex-col gap-1" aria-label="主导航">
                {topItems.map(renderNavButton)}
            </nav>

            <div className="flex flex-col gap-1">
                <div
                    className="mx-2 my-1.5 h-[1px]"
                    style={{ backgroundColor: tokens.colorNeutralStrokeSubtle }}
                />
                {bottomItems.map(renderNavButton)}
            </div>
        </aside>
    )
}
