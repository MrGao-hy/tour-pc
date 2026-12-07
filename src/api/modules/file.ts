import http from "@/api/request";
import { ChunkCompleteType, ChunkInitVo, ShareFile } from "@/typing";

/**
 * 初始化分片上传（断点续传时把旧 uploadId 回传，服务端返回已传分片序号）
 * POST /api/file/upload/init
 * */
const initChunkUploadApi = (resumeUploadId?: string): Promise<ChunkInitVo> => {
  return http.post("file/upload/init", resumeUploadId ? { resumeUploadId } : {});
};

/**
 * 上传单个分片：uploadId + chunkIndex + 分片内容
 * 分片可能较大，单独放宽超时；signal 用于外部取消
 * POST /api/file/upload/chunk
 * */
const uploadChunkApi = (
  uploadId: string,
  chunkIndex: number,
  chunk: Blob,
  onProgress?: (loaded: number) => void,
  signal?: AbortSignal
): Promise<null> => {
  const formData = new FormData();
  formData.append("uploadId", uploadId);
  formData.append("chunkIndex", String(chunkIndex));
  formData.append("file", chunk);
  return http.post("file/upload/chunk", formData, {
    timeout: 120000,
    signal,
    onUploadProgress: e => {
      if (onProgress && e.total) onProgress(e.loaded);
    },
  });
};

/**
 * 合并分片为正式文件并入库（服务端校验分片数量与总大小）
 * POST /api/file/upload/complete
 * */
const completeChunkUploadApi = (data: ChunkCompleteType): Promise<ShareFile> => {
  return http.post("file/upload/complete", data);
};

/**
 * 中止上传并清理服务端已传分片
 * POST /api/file/upload/abort
 * */
const abortChunkUploadApi = (uploadId: string): Promise<null> => {
  return http.post("file/upload/abort", { uploadId });
};

export { initChunkUploadApi, uploadChunkApi, completeChunkUploadApi, abortChunkUploadApi };
