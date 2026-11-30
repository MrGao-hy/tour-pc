import { useState, useCallback } from "react"
import { Upload, Button, Spin, Tag, Progress, notification, Input } from "antd"
import {
    UploadOutlined,
    CameraOutlined,
    VideoCameraOutlined,
    PlusOutlined,
    CheckCircleOutlined,
} from "@ant-design/icons"
import { uploadShareApi } from "@/api"
import style from "./index.module.scss"

const UploadPage = () => {
    const [fileList, setFileList] = useState<any[]>([])
    const [uploading, setUploading] = useState(false)
    const [totalProgress, setTotalProgress] = useState(0)
    const [title, setTitle] = useState("")
    const [content, setContent] = useState("")

    const handleUpload = useCallback(async () => {
        const filesToUpload = fileList.filter(file => file.status !== "done")
        if (filesToUpload.length === 0) {
            notification.warning({ message: "请选择要上传的文件" })
            return
        }

        setUploading(true)
        setTotalProgress(0)

        try {
            const originFiles = filesToUpload.map(file => file.originFileObj)
            const res = await uploadShareApi(originFiles, title, content)
            const results = res.files || []
            const successCount = results.length

            setFileList(prev =>
                prev.map(file => {
                    if (file.status !== "done") {
                        const result = results.shift()
                        return {
                            ...file,
                            status: "done",
                            url: result?.url,
                        }
                    }
                    return file
                })
            )

            notification.success({
                message: "发布成功",
                description: `「${title || "未命名日常"}」已发布，共 ${successCount} 个文件`,
            })
            setTitle("")
            setContent("")
        } catch (error) {
            notification.error({
                message: "上传失败",
                description: "文件上传失败，请重试",
            })
        } finally {
            setUploading(false)
            setTotalProgress(100)
        }
        // title/content 必须加入依赖，否则闭包捕获旧值，先选文件后填文字时发布出去的是空内容
    }, [fileList, title, content])

    const handleRemove = (file: any) => {
        setFileList(prev => prev.filter(item => item.uid !== file.uid))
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
                        正在上传... {totalProgress}%
                    </span>
                </div>
            )}

            <div className={style["action-bar"]}>
                <Button
                    onClick={() => setFileList([])}
                    disabled={fileList.length === 0}
                >
                    清空
                </Button>
                <Button
                    type="primary"
                    onClick={handleUpload}
                    loading={uploading}
                    disabled={fileList.length === 0}
                    className={style["upload-btn"]}
                >
                    <UploadOutlined />
                    上传 ({fileList.length})
                </Button>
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
            </div>
        </div>
    )
}

export default UploadPage
