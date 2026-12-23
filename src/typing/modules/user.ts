import { RoleType, TagType } from "@/typing";

type UserVo = {
  /**
   * 验证码 uuid
   * */
  uuid?: string;
  /**
   * 验证码
   * */
  code?: string;
  /**
   * 用户名
   * */
  userName?: string;
  /**
   * 密码
   * */
  password?: string;
  /**
   * 旧密码
   * */
  oldPassword?: string;
  /**
   * 新密码
   * */
  newPassword?: string;
};
/** 图形验证码响应 */
export type VerifyCodeResponse = {
  /** 验证码标识，登录时作为 uuid 传回 */
  id: string;
  /** 完整图片地址：data:image/png;base64,xxx */
  image: string;
};

type UserIdVo = {
  id?: string;
}

export type ImageType = {
  /**
   * 头像文件id
   * */
  id: string;
  /**
   * 头像地址
   * */
  url: string;
}

/** 列表排序项：key 为后端白名单字段（age 按出生日期换算，createTime 注册时间） */
export type PageOrderType = {
  key: string;
  order: "asc" | "desc";
}

interface UserInfoType extends UserVo, UserIdVo {
  /** 姓名 */
  name?: string;
  /** 身份证号 */
  idCard?: string;
  /** 手机号 */
  phone?: string;
  /** 备用手机号 */
  phoneBackup?: string;
  /** 头像 */
  avatar?: ImageType;
  /** 头像文件id */
  avatarFileId?: string;
  /** 出生日期 */
  birthDate?: string;
  /** 年龄 */
  age?: string;
  /** 性别 */
  sex?: string;
  /** 星座 */
  constellation?: string;
  /** 邮箱 */
  email?: string;
  /** 注册时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
  /** 签名 */
  signature?: string;
  /** 省 */
  province?: string;
  /** 市 */
  city?: string;
  /** 县/区 */
  counties?: string;
  /** 地区 */
  area?: string[];
  /** 住址 */
  address?: string;
  /** 学历 */
  education?: string;
  /** 院校 */
  school?: string;
  /** 专业 */
  major?: string;
  /** 抖音号 */
  douyinId?: string;
  /** 是否允许登录（false 时登录返回 40007） */
  loginEnabled?: boolean;
  /** 标签（搜索用：传标签 id，按标签过滤用户） */
  tagId?: string;
  /** 权限管理 */
  roles?: RoleType[];
  /** 标签 */
  tags?: TagType[];
}

interface UserLoginType extends UserVo {
  remember?: boolean;
}

/** 上传文件（对应 d_upload_file） */
interface ShareFile {
  id: string;
  userId?: string;
  primaryName: string;
  extension?: string;
  fileType: string;
  sizeBytes?: number;
  sizeText?: string;
  path?: string;
  fileName?: string;
  url: string;
  createTime?: string;
  updateTime?: string;
  /** 上传结果标识（发布接口返回） */
  success?: boolean;
  message?: string;
}

/** 日常分享（对应 d_daily_share，一次分享多文件） */
interface ShareGroup {
  id: string;
  /** 封面文件id */
  fileId?: string;
  /** 封面地址 */
  shareUrl?: string;
  /** 标题 */
  title?: string;
  /** 内容 */
  content?: string;
  userId: string;
  userName?: string;
  avatar?: ImageType;
  files: ShareFile[];
  fileCount?: number;
  createTime: string;
  updateTime?: string;
  /** 兼容前端旧字段：值同 id */
  groupId: string;
  /** 兼容前端旧字段：值同 title */
  groupName?: string | null;
}

export type {
  UserIdVo,
  UserVo,
  UserLoginType,
  UserInfoType,
  ShareFile,
  ShareGroup
}
