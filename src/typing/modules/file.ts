/** 分片上传初始化响应（对应 ChunkInitResponse） */
interface ChunkInitVo {
  /** 本次上传的会话 ID，后续分片与合并请求原样携带；断点续传时沿用旧值 */
  uploadId: string;
  /** 服务端已存在的分片序号，前端跳过这些分片只传缺失部分 */
  uploadedChunks: number[];
}

/** 分片合并请求体（对应 ChunkCompleteRequest） */
interface ChunkCompleteType {
  uploadId: string;
  /** 原始文件名（用于扩展名检测与 primaryName） */
  fileName: string;
  /** 文件总字节数（合并后校验） */
  fileSize: number;
  /** 分片总数 */
  chunkCount: number;
  /** 业务目录（默认 daily_share） */
  source?: string;
}

export type {
  ChunkInitVo,
  ChunkCompleteType,
}
