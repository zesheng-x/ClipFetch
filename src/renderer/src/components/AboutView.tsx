import { useState } from 'react'
import { Badge, Button, tokens } from '@fluentui/react-components'
import {
    ArrowDownloadFilled,
    CallRegular,
    CheckmarkRegular,
    CodeRegular,
    CopyRegular,
    DocumentTextRegular,
    MailRegular,
    ShieldCheckmarkRegular,
    VideoClipMultipleRegular,
} from '@fluentui/react-icons'
import { PLATFORM_CATALOG } from '../../../shared/platform'
import type { AppInfo } from '../../../shared/types'

interface AboutViewProps {
    appInfo: AppInfo | null
}

const CONTACT_PHONE = '19204944006'
const CONTACT_EMAIL = '551125020@qq.com'

export function AboutView({ appInfo }: AboutViewProps) {
    const [copiedKey, setCopiedKey] = useState<'phone' | 'email' | null>(null)

    async function handleCopy(key: 'phone' | 'email', text: string): Promise<void> {
        try {
            await window.videoApi.writeClipboardText(text)
            setCopiedKey(key)
            window.setTimeout(() => {
                setCopiedKey((current) => (current === key ? null : current))
            }, 1800)
        } catch {
            // ignore
        }
    }

    const cardStyle = {
        backgroundColor: tokens.colorNeutralBackground1,
        border: `1px solid ${tokens.colorNeutralStroke2}`,
    }

    return (
        <div className="h-full overflow-y-auto px-6 py-5">
            <div className="mx-auto flex max-w-[780px] flex-col gap-4 pb-4">
                <h1
                    className="text-[22px] font-semibold tracking-tight"
                    style={{ color: tokens.colorNeutralForeground1 }}
                >
                    关于软件
                </h1>

                {/* 应用品牌名片 */}
                <div
                    className="flex flex-wrap items-center gap-4 rounded-[8px] p-5"
                    style={cardStyle}
                >
                    <div className="flex min-w-0 items-center gap-4">
                        {appInfo?.iconDataUrl ? (
                            <img
                                src={appInfo.iconDataUrl}
                                alt="泽晟视频下载器"
                                className="h-14 w-14 shrink-0 rounded-[12px]"
                            />
                        ) : (
                            <div
                                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px]"
                                style={{
                                    backgroundColor: tokens.colorBrandBackground,
                                    color: tokens.colorNeutralForegroundOnBrand,
                                }}
                            >
                                <ArrowDownloadFilled fontSize={28} />
                            </div>
                        )}

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className="text-[17px] font-semibold"
                                    style={{ color: tokens.colorNeutralForeground1 }}
                                >
                                    {appInfo?.name || '泽晟视频下载器'}
                                </span>
                                <Badge appearance="tint" color="brand" shape="circular">
                                    v{appInfo?.version || '1.2.0'}
                                </Badge>
                            </div>
                            <p
                                className="mt-1 text-[13px]"
                                style={{ color: tokens.colorNeutralForeground2 }}
                            >
                                Windows 桌面端多平台高清视频下载工具 · 由{' '}
                                <strong style={{ color: tokens.colorNeutralForeground1 }}>
                                    陈泽晟
                                </strong>{' '}
                                独立开发与维护
                            </p>
                        </div>
                    </div>
                </div>

                {/* 定制开发与商务合作 */}
                <div className="flex flex-col gap-3 rounded-[8px] p-4" style={cardStyle}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <CodeRegular
                                fontSize={19}
                                style={{ color: tokens.colorBrandForeground1 }}
                            />
                            <span
                                className="text-[14px] font-semibold"
                                style={{ color: tokens.colorNeutralForeground1 }}
                            >
                                定制开发与联系合作
                            </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                            {['桌面软件开发', '企业网站开发', '小程序开发'].map((tag) => (
                                <Badge
                                    key={tag}
                                    appearance="tint"
                                    color="brand"
                                    size="small"
                                    shape="rounded"
                                >
                                    {tag}
                                </Badge>
                            ))}
                        </div>
                    </div>

                    <p
                        className="text-[12.5px] leading-relaxed"
                        style={{ color: tokens.colorNeutralForeground2 }}
                    >
                        承接各类桌面客户端开发、企业官网与后台管理系统开发、微信小程序开发及自动化工具定制。如有项目合作或软件定制需求，欢迎随时联系：
                    </p>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                        <div
                            className="flex items-center justify-between gap-3 rounded-[6px] px-3.5 py-2.5"
                            style={{
                                backgroundColor: tokens.colorNeutralBackground2,
                                border: `1px solid ${tokens.colorNeutralStrokeSubtle}`,
                            }}
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <CallRegular
                                    fontSize={18}
                                    style={{ color: tokens.colorBrandForeground1 }}
                                />
                                <div className="min-w-0">
                                    <div
                                        className="text-[11.5px]"
                                        style={{ color: tokens.colorNeutralForeground3 }}
                                    >
                                        电话 / 微信
                                    </div>
                                    <div
                                        className="selectable truncate text-[13.5px] font-semibold tabular-nums"
                                        style={{ color: tokens.colorNeutralForeground1 }}
                                    >
                                        {CONTACT_PHONE}
                                    </div>
                                </div>
                            </div>
                            <Button
                                size="small"
                                appearance={copiedKey === 'phone' ? 'primary' : 'secondary'}
                                icon={
                                    copiedKey === 'phone' ? <CheckmarkRegular /> : <CopyRegular />
                                }
                                onClick={() => void handleCopy('phone', CONTACT_PHONE)}
                            >
                                {copiedKey === 'phone' ? '已复制' : '复制'}
                            </Button>
                        </div>

                        <div
                            className="flex items-center justify-between gap-3 rounded-[6px] px-3.5 py-2.5"
                            style={{
                                backgroundColor: tokens.colorNeutralBackground2,
                                border: `1px solid ${tokens.colorNeutralStrokeSubtle}`,
                            }}
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <MailRegular
                                    fontSize={18}
                                    style={{ color: tokens.colorBrandForeground1 }}
                                />
                                <div className="min-w-0">
                                    <div
                                        className="text-[11.5px]"
                                        style={{ color: tokens.colorNeutralForeground3 }}
                                    >
                                        联系邮箱
                                    </div>
                                    <div
                                        className="selectable truncate text-[13.5px] font-semibold"
                                        style={{ color: tokens.colorNeutralForeground1 }}
                                    >
                                        {CONTACT_EMAIL}
                                    </div>
                                </div>
                            </div>
                            <Button
                                size="small"
                                appearance={copiedKey === 'email' ? 'primary' : 'secondary'}
                                icon={
                                    copiedKey === 'email' ? <CheckmarkRegular /> : <CopyRegular />
                                }
                                onClick={() => void handleCopy('email', CONTACT_EMAIL)}
                            >
                                {copiedKey === 'email' ? '已复制' : '复制'}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* 支持平台一览 */}
                <div className="flex flex-col gap-2.5 rounded-[8px] p-4" style={cardStyle}>
                    <div className="flex items-center gap-2">
                        <VideoClipMultipleRegular
                            fontSize={19}
                            style={{ color: tokens.colorBrandForeground1 }}
                        />
                        <span
                            className="text-[14px] font-semibold"
                            style={{ color: tokens.colorNeutralForeground1 }}
                        >
                            已支持平台（{PLATFORM_CATALOG.length} 个）
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {PLATFORM_CATALOG.map((item) => (
                            <Badge
                                key={item.id}
                                appearance="outline"
                                color="informative"
                                size="medium"
                                shape="rounded"
                            >
                                {item.label}
                            </Badge>
                        ))}
                    </div>
                </div>

                {/* 隐私与免责声明双栏 */}
                <div className="grid gap-3 md:grid-cols-2">
                    <div className="flex flex-col gap-2 rounded-[8px] p-4" style={cardStyle}>
                        <div className="flex items-center gap-2">
                            <ShieldCheckmarkRegular
                                fontSize={19}
                                style={{ color: tokens.colorBrandForeground1 }}
                            />
                            <span
                                className="text-[14px] font-semibold"
                                style={{ color: tokens.colorNeutralForeground1 }}
                            >
                                本地隐私承诺
                            </span>
                        </div>
                        <ul
                            className="space-y-1.5 text-[12px] leading-relaxed"
                            style={{ color: tokens.colorNeutralForeground2 }}
                        >
                            <li>
                                1. 纯本地桌面客户端，视频解析、下载与合并均在本机直接完成，不经过任何第三方中转服务器。
                            </li>
                            <li>
                                2. 不收集、不上传您的个人信息、剪贴板内容、下载历史或本地磁盘文件。
                            </li>
                            <li>
                                3. 保存目录、画质与代理配置仅保存在本机用户目录下，卸载时可选择一并清理。
                            </li>
                        </ul>
                    </div>

                    <div className="flex flex-col gap-2 rounded-[8px] p-4" style={cardStyle}>
                        <div className="flex items-center gap-2">
                            <DocumentTextRegular
                                fontSize={19}
                                style={{ color: tokens.colorBrandForeground1 }}
                            />
                            <span
                                className="text-[14px] font-semibold"
                                style={{ color: tokens.colorNeutralForeground1 }}
                            >
                                使用须知与开源协议
                            </span>
                        </div>
                        <ul
                            className="space-y-1.5 text-[12px] leading-relaxed"
                            style={{ color: tokens.colorNeutralForeground2 }}
                        >
                            <li>
                                1. 本软件仅供个人学习、技术研究及合法资料留存使用，严禁用于商业盈利或违法违规用途。
                            </li>
                            <li>
                                2. 各平台音视频著作权归原作者及对应平台所有，请仅下载您拥有合法授权的内容。
                            </li>
                            <li>
                                3. 基于 GPL-3.0 协议发布，界面采用 Microsoft Fluent UI 2 组件库构建，底层集成开源组件 cctv-dl、yt-dlp 与 FFmpeg。
                            </li>
                        </ul>
                    </div>
                </div>

                <div
                    className="pt-1 text-center text-[12px]"
                    style={{ color: tokens.colorNeutralForeground3 }}
                >
                    © 陈泽晟 · 泽晟视频下载器 (GPL-3.0)
                </div>
            </div>
        </div>
    )
}
