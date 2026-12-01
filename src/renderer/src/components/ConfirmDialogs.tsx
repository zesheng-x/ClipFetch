import {
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogBody,
    DialogContent,
    DialogSurface,
    DialogTitle,
    tokens,
} from '@fluentui/react-components'
import { DeleteRegular, WarningRegular } from '@fluentui/react-icons'
import type { DownloadJob } from '../../../shared/types'
import { isJobActive } from '../utils/format'

export interface InvalidPathPromptState {
    path: string
    reason: string
}

export interface RemovePromptState {
    job: DownloadJob
    deleteLocalFile: boolean
    mode: 'remove' | 'deleteFile'
}

interface InvalidPathDialogProps {
    prompt: InvalidPathPromptState | null
    onCancel: () => void
    onConfirmGoSettings: () => void
}

export function InvalidPathDialog({
    prompt,
    onCancel,
    onConfirmGoSettings,
}: InvalidPathDialogProps) {
    return (
        <Dialog
            open={Boolean(prompt)}
            onOpenChange={(_e, data) => {
                if (!data.open) {
                    onCancel()
                }
            }}
        >
            <DialogSurface className="!max-w-[440px]">
                <DialogBody>
                    <DialogTitle>
                        <span className="inline-flex items-center gap-2">
                            <WarningRegular
                                fontSize={22}
                                style={{ color: tokens.colorPaletteRedForeground1 }}
                            />
                            <span>保存目录不可用</span>
                        </span>
                    </DialogTitle>
                    <DialogContent>
                        <p
                            className="text-[13px] leading-relaxed"
                            style={{ color: tokens.colorNeutralForeground2 }}
                        >
                            {prompt?.reason}。请先选择或修改有效的保存文件夹后再开始下载。
                        </p>
                        {prompt?.path ? (
                            <div
                                className="selectable mt-3 rounded-[6px] px-3 py-2 text-[12px] break-all"
                                style={{
                                    backgroundColor: tokens.colorPaletteRedBackground1,
                                    border: `1px solid ${tokens.colorPaletteRedBorder1}`,
                                    color: tokens.colorPaletteRedForeground1,
                                }}
                            >
                                {prompt.path}
                            </div>
                        ) : null}
                    </DialogContent>
                    <DialogActions>
                        <Button appearance="secondary" onClick={onCancel}>
                            取消
                        </Button>
                        <Button appearance="primary" onClick={onConfirmGoSettings}>
                            前往设置修改
                        </Button>
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    )
}

interface RemoveJobDialogProps {
    prompt: RemovePromptState | null
    onToggleDeleteFile: (checked: boolean) => void
    onCancel: () => void
    onConfirm: (job: DownloadJob, deleteLocalFile: boolean) => void
}

export function RemoveJobDialog({
    prompt,
    onToggleDeleteFile,
    onCancel,
    onConfirm,
}: RemoveJobDialogProps) {
    const job = prompt?.job
    const deleteLocalFile = prompt?.deleteLocalFile ?? false
    const isDirectDelete = prompt?.mode === 'deleteFile'

    const canChooseLocalDelete =
        Boolean(job) &&
        !isDirectDelete &&
        (Boolean(job?.outputPath) ||
            (job ? isJobActive(job.state) : false) ||
            job?.state === 'paused' ||
            job?.state === 'completed')

    return (
        <Dialog
            open={Boolean(prompt)}
            onOpenChange={(_e, data) => {
                if (!data.open) {
                    onCancel()
                }
            }}
        >
            <DialogSurface className="!max-w-[448px]">
                <DialogBody>
                    <DialogTitle>
                        <span className="inline-flex items-center gap-2">
                            <DeleteRegular
                                fontSize={22}
                                style={{
                                    color:
                                        isDirectDelete || deleteLocalFile
                                            ? tokens.colorPaletteRedForeground1
                                            : tokens.colorPaletteMarigoldForeground1,
                                }}
                            />
                            <span>
                                {isDirectDelete ? '删除本地视频文件？' : '移除下载任务？'}
                            </span>
                        </span>
                    </DialogTitle>
                    <DialogContent>
                        <p
                            className="text-[13px] leading-relaxed"
                            style={{ color: tokens.colorNeutralForeground2 }}
                        >
                            {isDirectDelete
                                ? '确定将该视频文件移入 Windows 回收站，并从任务列表中移除吗？'
                                : job && isJobActive(job.state)
                                  ? '该任务仍在下载中，移除后将立即停止当前下载进程。'
                                  : job?.state === 'paused'
                                    ? '该任务处于暂停状态，移除后将不再继续下载。'
                                    : '从列表移除记录不会影响文件夹中已保存的视频，除非勾选下方选项。'}
                        </p>

                        {job ? (
                            <div
                                className="mt-2.5 truncate rounded-[6px] px-3 py-2 text-[12px]"
                                style={{
                                    backgroundColor: tokens.colorNeutralBackground3,
                                    border: `1px solid ${tokens.colorNeutralStrokeSubtle}`,
                                    color: tokens.colorNeutralForeground2,
                                }}
                                title={job.title}
                            >
                                {job.title}
                            </div>
                        ) : null}

                        {canChooseLocalDelete ? (
                            <div className="mt-2.5">
                                <Checkbox
                                    checked={deleteLocalFile}
                                    onChange={(_e, data) =>
                                        onToggleDeleteFile(Boolean(data.checked))
                                    }
                                    label="同时将本地视频文件移入 Windows 回收站"
                                />
                            </div>
                        ) : null}
                    </DialogContent>
                    <DialogActions>
                        <Button appearance="secondary" onClick={onCancel}>
                            取消
                        </Button>
                        <Button
                            appearance="primary"
                            style={
                                isDirectDelete || deleteLocalFile
                                    ? {
                                          backgroundColor: tokens.colorPaletteRedBackground3,
                                          borderColor: tokens.colorPaletteRedBackground3,
                                      }
                                    : undefined
                            }
                            onClick={() => {
                                if (job) {
                                    onConfirm(job, isDirectDelete ? true : deleteLocalFile)
                                }
                            }}
                        >
                            {isDirectDelete || deleteLocalFile ? '移入回收站' : '确认移除'}
                        </Button>
                    </DialogActions>
                </DialogBody>
            </DialogSurface>
        </Dialog>
    )
}
