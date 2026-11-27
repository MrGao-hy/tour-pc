type NotificationType = 'success' | 'info' | 'warning' | 'error';

interface SelectMenuType {
  item: any;
  key: string;
  keyPath: string[];
  selectedKeys: string[];
  domEvent: any;
}

/** 分页响应，对齐后端 v2 的 PageResponse */
interface Page<T> {
  records: T[];
  total: number;
  size: number;
  current: number;
  pages: number;
  /** 以下为旧版 MyBatis-Plus 附加字段，v2 不再返回 */
  countId?: string | null;
  maxLimit?: number | null;
  optimizeCountSql?: boolean;
  orders?: any[];
  searchCount?: boolean;
}

export type {
  NotificationType,
  SelectMenuType,
  Page
}
