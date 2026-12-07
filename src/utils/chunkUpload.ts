import CryptoJS from "crypto-js"
import {
    abortChunkUploadApi,
    completeChunkUploadApi,
    initChunkUploadApi,
    uploadChunkApi,
} from "@/api"
import { ShareFile } from "@/typing"

/**
 * 大文件分片上传核心：切片、并发、失败重试、断点续传、进度、取消
 * 服务端约定（ChunkUploadServiceImpl）：除最后一片外每片至少 5MiB
 */
export const MIN_CHUNK_SIZE = 5 * 1024 * 1024

/** localStorage 前缀：fileKey -> uploadId，刷新/重开后仍可续传 */
const STORAGE_PREFIX = "tour:chunk:"

interface ChunkUploadOptions {
    /** 业务目录（默认 daily_share） */
    source?: string
    /** 并发上传分片数（默认 3） */
    concurrency?: number
    /** 单个分片失败重试次数（默认 2） */
    retries?: number
    /** 进度回调（0-100，合并完成前最高约 99.9） */
    onProgress?: (percent: number) => void
    /** 外部取消信号（AbortController.signal） */
    signal?: AbortSignal
}

/** 上传被取消时抛出的错误，页面据此区分「取消」和「失败」 */
export class ChunkUploadAbortError extends Error {
    constructor(message: string) {
        super(message)
        this.name = "ChunkUploadAbortError"
    }
}

/** 文件指纹：同名同大小同修改时间的文件视为同一个上传任务（不读内容，开销极小） */
const fileKeyOf = (file: File): string => {
    const seed = `${file.name}-${file.size}-${file.lastModified}`
    return CryptoJS.MD5(seed).toString()
}

const storageKeyOf = (file: File): string => STORAGE_PREFIX + fileKeyOf(file)

const chunkSizeOf = (index: number, fileSize: number, chunkSize: number): number =>
    Math.min(chunkSize, fileSize - index * chunkSize)

/** 中止服务端分片会话并清理本地断点记录 */
export const discardChunkUpload = async (file: File): Promise<void> => {
    const key = storageKeyOf(file)
    const uploadId = localStorage.getItem(key)
    if (!uploadId) return
    localStorage.removeItem(key)
    try {
        await abortChunkUploadApi(uploadId)
    } catch {
        // 清理失败不影响页面流程
    }
}

/**
 * 分片上传主流程：
 * init（携带旧 uploadId 续传）→ 并发上传缺失分片 → complete 合并入库
 * 失败时保留 uploadId，下次选择同一文件自动续传；取消时通知服务端清理
 */
export const uploadFileByChunks = async (
    file: File,
    options: ChunkUploadOptions = {}
): Promise<ShareFile> => {
    const { source = "daily_share", concurrency = 3, retries = 2, onProgress, signal } = options
    if (!file.size) {
        throw new Error(`文件「${file.name}」内容为空`)
    }

    const storageKey = storageKeyOf(file)
    // 断点续传：上次中断过的文件回传旧 uploadId，服务端返回已传分片序号
    const resumeUploadId = localStorage.getItem(storageKey) || undefined
    const init = await initChunkUploadApi(resumeUploadId)
    const uploadId = init.uploadId
    localStorage.setItem(storageKey, uploadId)

    const toAbortError = () => new ChunkUploadAbortError(`文件「${file.name}」上传已取消`)
    const throwIfAborted = () => {
        if (signal?.aborted) throw toAbortError()
    }

    try {
        throwIfAborted()
        const chunkSize = MIN_CHUNK_SIZE
        const chunkCount = Math.max(1, Math.ceil(file.size / chunkSize))
        const uploaded = new Set(init.uploadedChunks.filter(i => i >= 0 && i < chunkCount))
        // 缺失分片按序排队，供并发 worker 领取
        const pending: number[] = []
        for (let i = 0; i < chunkCount; i++) {
            if (!uploaded.has(i)) pending.push(i)
        }

        let doneBytes = 0
        uploaded.forEach(i => (doneBytes += chunkSizeOf(i, file.size, chunkSize)))
        // 进行中分片的实时已传字节（并发多个）
        const activeLoaded = new Map<number, number>()
        const report = () => {
            if (!onProgress) return
            let loaded = doneBytes
            activeLoaded.forEach(v => (loaded += v))
            // 合并成功才允许到 100，避免误导
            onProgress(Math.min(99.9, (loaded / file.size) * 100))
        }

        const uploadWithRetry = async (index: number) => {
            let lastError: unknown
            for (let attempt = 0; attempt <= retries; attempt++) {
                throwIfAborted()
                try {
                    const start = index * chunkSize
                    const blob = file.slice(start, start + chunkSizeOf(index, file.size, chunkSize))
                    await uploadChunkApi(
                        uploadId,
                        index,
                        blob,
                        loaded => {
                            activeLoaded.set(index, loaded)
                            report()
                        },
                        signal
                    )
                    activeLoaded.delete(index)
                    doneBytes += chunkSizeOf(index, file.size, chunkSize)
                    report()
                    return
                } catch (e) {
                    if (signal?.aborted) throw toAbortError()
                    lastError = e
                    // 重试必须重传本片完整内容，清掉本片已计进度
                    activeLoaded.delete(index)
                    report()
                }
            }
            throw lastError
        }

        // 简单 worker 池：并发消费同一队列
        let cursor = 0
        const worker = async () => {
            while (cursor < pending.length) {
                throwIfAborted()
                const index = pending[cursor++]
                await uploadWithRetry(index)
            }
        }
        await Promise.all(
            Array.from({ length: Math.min(concurrency, pending.length) }, () => worker())
        )

        throwIfAborted()
        const res = await completeChunkUploadApi({
            uploadId,
            fileName: file.name,
            fileSize: file.size,
            chunkCount,
            source,
        })
        onProgress?.(100)
        localStorage.removeItem(storageKey)
        return res
    } catch (e) {
        // 取消视为暂停，与失败同样保留 uploadId 与已传分片：重新选择同一文件可断点续传，移除文件时才真正清理
        throw e instanceof ChunkUploadAbortError || signal?.aborted ? toAbortError() : e
    }
}
