/**
 * Windows NSIS 打包入口。
 *
 * electron-builder 生成卸载器时会临时 spawn 未签名安装包。
 * WineVm 在 win32 上只传入 { __COMPAT_LAYER }，丢掉 PATH/SYSTEMROOT，
 * 导致间歇性 spawn UNKNOWN。打包前先打补丁。
 *
 * 另外：Cursor 常会占用 release/win-unpacked 下的 app.asar，导致 EBUSY。
 * 因此每次都打到全新临时目录，再把安装包拷回 release/。
 */
import { spawnSync } from 'node:child_process'
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    unlinkSync,
    writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const releaseDir = join(root, 'release')

function cleanStaleArtifacts() {
    if (!existsSync(releaseDir)) {
        return
    }

    for (const name of readdirSync(releaseDir)) {
        const full = join(releaseDir, name)
        if (
            name.endsWith('.__uninstaller.exe') ||
            name.endsWith('.nsis.7z') ||
            name === 'builder-debug.yml' ||
            name === 'dist-debug.log' ||
            /\.trash-\d+$/i.test(name)
        ) {
            try {
                if (statSync(full).isDirectory()) {
                    rmSync(full, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 })
                } else {
                    unlinkSync(full)
                }
            } catch {
                // ignore
            }
            continue
        }
        if (/Setup-.*\.exe$/i.test(name)) {
            try {
                if (statSync(full).size < 2 * 1024 * 1024) {
                    unlinkSync(full)
                }
            } catch {
                // ignore
            }
        }
    }
}

function findWineVmFiles(dir, depth = 0, out = []) {
    if (depth > 8 || !existsSync(dir)) {
        return out
    }
    let entries
    try {
        entries = readdirSync(dir, { withFileTypes: true })
    } catch {
        return out
    }
    for (const entry of entries) {
        const full = join(dir, entry.name)
        if (
            entry.isFile() &&
            entry.name === 'WineVm.js' &&
            full.includes('app-builder-lib') &&
            full.includes(`${join('out', 'vm')}`)
        ) {
            out.push(full)
            continue
        }
        if (entry.isDirectory() && entry.name !== '.git' && entry.name !== 'release') {
            const underBuilder = full.includes('app-builder-lib')
            if (
                entry.name === 'node_modules' ||
                entry.name === '.pnpm' ||
                entry.name.startsWith('app-builder-lib') ||
                (underBuilder &&
                    (entry.name === 'out' || entry.name === 'vm' || entry.name === 'node_modules'))
            ) {
                findWineVmFiles(full, depth + 1, out)
            }
        }
    }
    return out
}

/** 修复 WineVm：win32 子进程必须继承完整 process.env */
function patchWineVmEnv() {
    const files = findWineVmFiles(join(root, 'node_modules'))
    if (files.length === 0) {
        console.warn('[dist-win] 未找到 WineVm.js，跳过补丁')
        return
    }

    const marker = '/* zesheng-win-env-fix */'
    const bad = `if (process.platform === "win32") {
            return (0, builder_util_1.exec)(target, appArgs, options);
        }`
    const good = `if (process.platform === "win32") {
            ${marker}
            // 必须合并 process.env：builder-util 在 win32 上不会自动继承，只传 __COMPAT_LAYER 会 spawn UNKNOWN
            return (0, builder_util_1.exec)(target, appArgs, {
                ...options,
                env: { ...process.env, ...(options.env || {}) },
            });
        }`

    for (const wineVmPath of files) {
        const source = readFileSync(wineVmPath, 'utf8')
        if (source.includes(marker)) {
            console.log('[dist-win] WineVm 环境补丁已存在')
            continue
        }
        if (!source.includes(bad)) {
            console.warn('[dist-win] WineVm.js 内容已变化，无法自动打补丁：', wineVmPath)
            continue
        }
        writeFileSync(wineVmPath, source.replace(bad, good), 'utf8')
        console.log('[dist-win] 已修复 WineVm win32 环境继承：', wineVmPath)
    }
}

/** 打包前严格检查全部内置引擎与旁路 VC++/Qt 运行库完整性，杜绝裸机缺 DLL */
function verifyVendorPortability() {
    const vendorRoot = join(root, 'resources', 'vendor')
    const cctvBin = join(vendorRoot, 'cctv-dl', 'bin')
    const mustExist = [
        join(cctvBin, 'cctv-dl.exe'),
        join(cctvBin, 'Qt6Core.dll'),
        join(cctvBin, 'Qt6Network.dll'),
        join(cctvBin, 'MSVCP140.dll'),
        join(cctvBin, 'MSVCP140_1.dll'),
        join(cctvBin, 'VCRUNTIME140.dll'),
        join(cctvBin, 'VCRUNTIME140_1.dll'),
        join(cctvBin, 'qt.conf'),
        join(cctvBin, 'tls', 'qschannelbackend.dll'),
        join(cctvBin, 'networkinformation', 'qnetworklistmanager.dll'),
        join(vendorRoot, 'yt-dlp', 'yt-dlp.exe'),
        join(vendorRoot, 'ffmpeg', 'ffmpeg.exe'),
        join(vendorRoot, 'ffmpeg', 'ffprobe.exe'),
    ]
    const missing = mustExist.filter((filePath) => !existsSync(filePath))
    if (missing.length > 0) {
        console.error('[dist-win] 打包中止：内置引擎或运行库缺失（会导致其他电脑安装后无法下载）：')
        for (const item of missing) {
            console.error(`  - ${item}`)
        }
        console.error('请先运行 pnpm vendor:fetch 补齐依赖后再打包。')
        process.exit(1)
    }
    console.log('[dist-win] 已通过内置引擎与免装运行库完整性检查')
}

function findNsisInstallerTemplates(dir, depth = 0, out = []) {
    if (depth > 8 || !existsSync(dir)) {
        return out
    }
    let entries
    try {
        entries = readdirSync(dir, { withFileTypes: true })
    } catch {
        return out
    }
    for (const entry of entries) {
        const full = join(dir, entry.name)
        if (
            entry.isFile() &&
            entry.name === 'installer.nsh' &&
            full.includes('app-builder-lib') &&
            full.includes(join('templates', 'nsis', 'include'))
        ) {
            out.push(full)
            continue
        }
        if (entry.isDirectory() && entry.name !== '.git' && entry.name !== 'release') {
            const underBuilder = full.includes('app-builder-lib')
            if (
                entry.name === 'node_modules' ||
                entry.name === '.pnpm' ||
                entry.name.startsWith('app-builder-lib') ||
                (underBuilder &&
                    (entry.name === 'templates' ||
                        entry.name === 'nsis' ||
                        entry.name === 'include' ||
                        entry.name === 'node_modules'))
            ) {
                findNsisInstallerTemplates(full, depth + 1, out)
            }
        }
    }
    return out
}

/**
 * 修复 NSIS 覆盖安装 / 企业终端杀软扫描时写 Uninstall xxx.exe 报「不能打开要写入的文件」：
 * 原模板用零重试的 `File "/oname=${UNINSTALL_FILENAME}"`，一旦旧卸载器刚退出尚未释放句柄或杀软瞬时扫描就会弹窗阻塞。
 * 改为先解压到临时插件目录，再带重试 + 旧文件改名退避地静默复制落盘。
 */
function patchNsisUninstallerWrite() {
    const files = findNsisInstallerTemplates(join(root, 'node_modules'))
    if (files.length === 0) {
        console.warn('[dist-win] 未找到 NSIS include/installer.nsh，跳过卸载器写入补丁')
        return
    }

    const marker = '# zesheng-safe-uninstaller-write'
    const bad = '  File "/oname=${UNINSTALL_FILENAME}" "${UNINSTALLER_OUT_FILE}"'
    const good = `  ${marker}
  File "/oname=$PLUGINSDIR\\__zs_uninstaller.exe" "\${UNINSTALLER_OUT_FILE}"
  StrCpy $R9 0
  zs_uninst_copy_loop:
    IntOp $R9 $R9 + 1
    ClearErrors
    CopyFiles /SILENT "$PLUGINSDIR\\__zs_uninstaller.exe" "$INSTDIR\\\${UNINSTALL_FILENAME}"
    IfErrors 0 zs_uninst_copy_done
    SetFileAttributes "$INSTDIR\\\${UNINSTALL_FILENAME}" NORMAL
    ClearErrors
    Rename "$INSTDIR\\\${UNINSTALL_FILENAME}" "$INSTDIR\\\${UNINSTALL_FILENAME}.old.$R9"
    Delete /REBOOTOK "$INSTDIR\\\${UNINSTALL_FILENAME}.old.$R9"
    \${if} $R9 < 6
      Sleep 500
      Goto zs_uninst_copy_loop
    \${endIf}
    ClearErrors
  zs_uninst_copy_done:`

    for (const tplPath of files) {
        const source = readFileSync(tplPath, 'utf8')
        if (source.includes(marker)) {
            console.log('[dist-win] NSIS 卸载器防占用写入补丁已存在')
            continue
        }
        if (!source.includes(bad)) {
            console.warn('[dist-win] NSIS include/installer.nsh 内容已变化，跳过补丁：', tplPath)
            continue
        }
        writeFileSync(tplPath, source.replace(bad, good), 'utf8')
        console.log('[dist-win] 已注入 NSIS 卸载器防占用写入补丁：', tplPath)
    }
}

cleanStaleArtifacts()
verifyVendorPortability()
patchWineVmEnv()
patchNsisUninstallerWrite()

// 始终打到全新目录，彻底避开 Cursor 占用旧 win-unpacked/app.asar 的 EBUSY
const buildOutDir = join(root, `release-build-${Date.now()}`)
mkdirSync(buildOutDir, { recursive: true })

// 合并 package.json 的 build 配置，只改输出目录（避免 --config 丢掉其余字段）
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const builderConfig = {
    ...(packageJson.build || {}),
    directories: {
        ...((packageJson.build && packageJson.build.directories) || {}),
        output: buildOutDir,
    },
}
const overrideConfigPath = join(buildOutDir, 'electron-builder.override.json')
writeFileSync(overrideConfigPath, JSON.stringify(builderConfig, null, 2), 'utf8')

console.log(`[dist-win] 输出目录：${buildOutDir}`)

const env = {
    ...process.env,
    __COMPAT_LAYER: 'RunAsInvoker',
    CSC_IDENTITY_AUTO_DISCOVERY: 'false',
}

const result = spawnSync(
    'pnpm',
    ['exec', 'electron-builder', '--win', 'nsis', '--config', overrideConfigPath],
    {
        stdio: 'inherit',
        env,
        shell: true,
        cwd: root,
    },
)

if (result.status === 0) {
    mkdirSync(releaseDir, { recursive: true })
    let copied = 0
    for (const name of readdirSync(buildOutDir)) {
        if (/Setup-.*\.exe$/i.test(name)) {
            const from = join(buildOutDir, name)
            const to = join(releaseDir, name)
            copyFileSync(from, to)
            copied += 1
            console.log(`[dist-win] 安装包已复制到 ${to}`)
        }
    }
    if (copied === 0) {
        console.warn('[dist-win] 未找到 Setup 安装包，请检查临时输出目录：', buildOutDir)
    }
}

try {
    rmSync(buildOutDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 })
} catch {
    console.warn(`[dist-win] 临时目录未能立刻删除，可稍后手动删：${buildOutDir}`)
}

process.exit(result.status ?? 1)
