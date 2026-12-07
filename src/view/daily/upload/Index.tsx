import { useState, useCallback, useMemo, useRef } from "react"
import { Upload, Button, Spin, Tag, Progress, notification, Input } from "antd"
import {
    UploadOutlined,
    CameraOutlined,
    VideoCameraOutlined,
    PlusOutlined,
    CheckCircleOutlined,
    StopOutlined,
    PauseCircleOutlined,
} from "@ant-design/icons"
import { createShareApi } from "@/api"
import {
    uploadFileByChunks,
    discardChunkUpload,
    ChunkUploadAbortError,
} from "@/utils/chunkUpload"
import style from "./index.module.scss"

const UploadPage = () => {
    const [fileList, setFileList] = useState<any[]>([])
    const [uploading, setUploading] = useState(false)
    const [currentName, setCurrentName] = useState("")
    const [title, setTitle] = useState("")
    const [content, setContent] = useState("")
    // 取消上传的控制器：abort 后分片请求中断，已传分片保留供续传
    const cancelRef = useRef<AbortController | null>(null)

    // 整体进度由各文件进度派生
    const totalProgress = useMemo(() => {
        if (fileList.length === 0) return 0
        const sum = fileList.reduce(
            (acc, file) => acc + (file.status === "done" ? 100 : file.percent || 0),
            0
        )
        return Math.round(sum / fileList.length)
    }, [fileList])

    const handleUpload = useCallback(async () => {
        const itemsToUpload = fileList.filter(file => file.status !== "done")
        if (itemsToUpload.length === 0) {
            notification.warning({ message: "请选择要上传的文件" })
            return
        }

        const controller = new AbortController()
        cancelRef.current = controller
        setUploading(true)

        // 中断后把仍在 uploading 的项还原，避免列表一直转圈
        const resetUploadingItems = () =>
            setFileList(prev =>
                prev.map(file =>
                    file.status === "uploading"
                        ? { ...file, status: undefined, percent: undefined }
                        : file
                )
            )

        try {
            const fileIds: string[] = []
            // 逐个文件分片上传（文件内分片并发），完成后按顺序收集文件 id
            for (const item of itemsToUpload) {
                const file = item.originFileObj as File
                setCurrentName(file.name)
                setFileList(prev =>
                    prev.map(f =>
                        f.uid === item.uid ? { ...f, status: "uploading", percent: 0 } : f
                    )
                )
                const res = await uploadFileByChunks(file, {
                    source: "daily_share",
                    signal: controller.signal,
                    onProgress: percent =>
                        setFileList(prev =>
                            prev.map(f =>
                                f.uid === item.uid
                                    ? { ...f, percent: Math.floor(percent) }
                                    : f
                            )
                        ),
                })
                fileIds.push(res.id)
                setFileList(prev =>
                    prev.map(f =>
                        f.uid === item.uid
                            ? { ...f, status: "done", percent: 100, url: res.url }
                            : f
                    )
                )
            }

            // 全部文件入库后按 fileIds 顺序创建分享（服务端取第一个文件作封面）
            await createShareApi(fileIds, title, content)

            notification.success({
                message: "发布成功",
                description: `「${title || "未命名日常"}」已发布，共 ${fileIds.length} 个文件`,
            })
            setTitle("")
            setContent("")
        } catch (error) {
            resetUploadingItems()
            if (error instanceof ChunkUploadAbortError || controller.signal.aborted) {
                notification.info({
                    message: "已暂停上传",
                    description: "已传分片已保留，重新选择同一文件将从断点继续",
                })
            } else {
                notification.error({
                    message: "上传失败",
                    description: "分片上传失败，已传部分已保留，重试同一文件将自动续传",
                })
            }
        } finally {
            setUploading(false)
            setCurrentName("")
            cancelRef.current = null
        }
        // title/content 必须加入依赖，否则闭包捕获旧值，先选文件后填文字时发布出去的是空内容
    }, [fileList, title, content])

    const handleCancel = () => {
        cancelRef.current?.abort()
    }

    const handleRemove = (file: any) => {
        // 上传中的文件不允许移除，先取消上传
        if (uploading && file.status === "uploading") return false
        const origin = file.originFileObj as File | undefined
        // 移除即放弃：中止服务端已传分片并清理本地断点
        if (origin) discardChunkUpload(origin).catch(() => {})
        setFileList(prev => prev.filter(item => item.uid !== file.uid))
    }

    const handleClear = () => {
        fileList.forEach(file => {
            const origin = file.originFileObj as File | undefined
            if (origin) discardChunkUpload(origin).catch(() => {})
        })
        setFileList([])
    }

    return (
        <div className={style["upload-page"]}>
            <div className={style["page-header"]}>
                <div className={style["header-icon"]}>
                    <CameraOutlined />
                </div>
                <div className={style["header-text"]}>
                    <h2>上传日常</h2>
                    <p>记录生活中的美好瞬间</p>
                </div>
            </div>

            <div className={style["upload-card"]}>
                <Input
                    placeholder="给这条日常起个标题（选填）"
                    value={title}
                    maxLength={255}
                    onChange={e => setTitle(e.target.value)}
                    style={{ marginBottom: 12 }}
                />
                <Input.TextArea
                    placeholder="说点什么吧（选填）"
                    value={content}
                    maxLength={1024}
                    autoSize={{ minRows: 2, maxRows: 4 }}
                    onChange={e => setContent(e.target.value)}
                    style={{ marginBottom: 16 }}
                />
                <Upload
                    fileList={fileList}
                    onChange={({ fileList }) => setFileList(fileList)}
                    onRemove={handleRemove}
                    multiple
                    accept="image/*,video/*"
                    listType="picture-card"
                    beforeUpload={() => false}
                    customRequest={() => {}}
                >
                    {fileList.length >= 9 ? null : (
                        <div className={style["upload-trigger"]}>
                            <PlusOutlined className={style["plus-icon"]} />
                            <p>点击上传</p>
                        </div>
                    )}
                </Upload>
            </div>

            {uploading && (
                <div className={style["progress-card"]}>
                    <Progress
                        percent={totalProgress}
                        showInfo={false}
                        strokeColor={{
                            "0%": "#6366f1",
                            "100%": "#8b5cf6",
                        }}
                        className={style["upload-progress"]}
                    />
                    <span className={style["progress-text"]}>
                        {currentName
                            ? `正在分片上传「${currentName}」... ${totalProgress}%`
                            : `正在上传... ${totalProgress}%`}
                    </span>
                </div>
            )}

            <div className={style["action-bar"]}>
                <Button
                    onClick={handleClear}
                    disabled={uploading || fileList.length === 0}
                >
                    清空
                </Button>
                {uploading ? (
                    <Button danger onClick={handleCancel}>
                        <StopOutlined />
                        取消上传
                    </Button>
                ) : (
                    <Button
                        type="primary"
                        onClick={handleUpload}
                        disabled={fileList.length === 0}
                        className={style["upload-btn"]}
                    >
                        <UploadOutlined />
                        上传 ({fileList.length})
                    </Button>
                )}
            </div>

            <div className={style["tips-card"]}>
                <div className={style["tip-item"]}>
                    <CameraOutlined className={style["tip-icon"]} />
                    <div>
                        <p className={style["tip-title"]}>图片上传</p>
                        <p className={style["tip-desc"]}>
                            支持 JPG、PNG、GIF 等格式
                        </p>
                    </div>
                </div>
                <div className={style["tip-item"]}>
                    <VideoCameraOutlined className={style["tip-icon"]} />
                    <div>
                        <p className={style["tip-title"]}>视频上传</p>
                        <p className={style["tip-desc"]}>支持 MP4 短视频上传</p>
                    </div>
                </div>
                <div className={style["tip-item"]}>
                    <PauseCircleOutlined className={style["tip-icon"]} />
                    <div>
                        <p className={style["tip-title"]}>断点续传</p>
                        <p className={style["tip-desc"]}>
                            大文件自动切片并发上传，中断后重选同一文件可续传
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default UploadPage
