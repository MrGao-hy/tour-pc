interface TagType {
  id: number;
  /**
   * 标签名称（唯一）
   * */
  name: string;
  /**
   * 排序值（小的在前）
   * */
  sortOrder: number;
  /**
   * 颜色（antd Tag 预设色名，如 red / blue）
   * */
  color?: string;
  /**
   * 创建时间
   * */
  createTime?: string;
  /**
   * 更新时间
   * */
  updateTime?: string;
}

export type { TagType }
