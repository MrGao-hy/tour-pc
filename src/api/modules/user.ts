import http from "@/api/request"
import axios from "axios"
import cookie from "@/config/cookie"
import config from "@/config"
import { stripApiPrefix } from "@/utils/url"
import type { ToolTipDataVo } from "components/EchartCard/TheMap"
import type {
    UserVo,
    UserInfoType,
    UserIdVo,
    Page,
    ImageType,
    ShareGroup,
    ShareFile,
} from "@/typing"

/** 统一文件地址为不带前缀的 /file/... 形式，页面渲染时用 withApiPrefix 拼回 */
const normalizeShare = (share: ShareGroup): ShareGroup => ({
    ...share,
    avatar: share.avatar
        ? { ...share.avatar, url: stripApiPrefix(share.avatar.url) }
        : share.avatar,
    shareUrl: stripApiPrefix(share.shareUrl),
    files: (share.files || []).map(f => ({
        ...f,
        url: stripApiPrefix(f.url),
    })),
})

/**
 * 用户注册
 */
const registerUserApi = (param: UserInfoType): Promise<null> => {
    return http.post("user/register", param)
}

/**
 * 获取图形验证码：返回 {id, image}
 */
const getLoginCodeApi = (): Promise<{ id: string; image: string }> => {
    return http.post("user/login/verifyCode")
}

/**
 * 登录
 */
const loginApi = (param: UserVo): Promise<{ token: string; salt: string }> => {
    return http.post("user/login", param)
}

/**
 * 修改密码
 */
const changePasswordApi = (param: UserVo): Promise<null> => {
    return http.post("user/change/password", param)
}

/**
 * 查看用户信息
 */
const getUserInfoApi = (
    param: UserIdVo = { id: "" }
): Promise<UserInfoType> => {
    return http.post("user/info", param)
}

/**
 * 更新用户信息
 */
const updateUserInfoApi = (param: UserInfoType): Promise<null> => {
    return http.post("user/editInfo", param)
}

/**
 * 设置用户权限（全量替换）
 */
const setUserLimitApi = (
    userId: string,
    roleIds: (string | number)[]
): Promise<null> => {
    return http.post("userRole/set/limit", { userId, roleIds })
}

/**
 * 设置是否允许登录
 * 禁用后该用户重新登录返回 40007，已签发 token 也会立即失效
 */
const setUserLoginStatusApi = (
    userId: string,
    loginEnabled: boolean
): Promise<null> => {
    return http.post("user/login/status", { userId, loginEnabled })
}

/**
 * 查看所有用户
 */
const getUserListApi = (
    current: number,
    size: number
): Promise<Page<UserInfoType>> => {
    return http.post("user/list", { current, size })
}

/**
 * 条件搜索用户
 */
const selectUserInfoApi = (param: UserInfoType): Promise<UserInfoType[]> => {
    return http.post("user/search", param)
}

/**
 * 导出用户数据 Excel（后端 GET /user/export，返回二进制流）
 * 单独用 axios 请求以 responseType=blob 下载，绕过通用拦截器的 JSON 解包。
 */
const exportUserExcelApi = async (): Promise<void> => {
    const res = await axios.get("/api/user/export", {
        responseType: "blob",
        headers: {
            Authorization: cookie.get(config.prefix + "token"),
        },
    })
    const blob = new Blob([res.data], {
        type: "application/vnd.ms-excel;charset=utf-8",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "用户数据.xls"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
}

/**
 * 查询区域注册数目（旧接口，v2 后端暂未提供，地图组件保留兼容）
 */
const queryCityCountApi = (name?: string): Promise<ToolTipDataVo[]> => {
    return http.get("user/city/count", { params: name ? { name } : {} })
}

/**
 * 删除图片 / 文件
 */
const deleteImageApi = (data: ImageType) => {
    return http.post("file/delete", data)
}

/**
 * 上传头像
 */
const uploadAvatarApi = (
    file: File,
    userId?: string
): Promise<ShareFile> => {
    const formData = new FormData()
    formData.append("file", file)
    if (userId) formData.append("userId", userId)
    return http.post("user/upload/avatar", formData)
}

/**
 * 发布日常：一次分享可带多个文件，可附标题和内容
 */
const uploadShareApi = (
    files: File[],
    title?: string,
    content?: string
): Promise<ShareGroup> => {
    const formData = new FormData()
    files.forEach(file => {
        formData.append("file", file)
    })
    if (title) formData.append("title", title)
    if (content) formData.append("content", content)
    return http.post("daily/share/upload", formData).then((data: any) => normalizeShare(data))
}

/**
 * 分页查询日常分享列表
 */
const queryShareListApi = (
    current: number,
    size: number,
    title?: string
): Promise<Page<ShareGroup>> => {
    return http
        .post("daily/share/all", {
            current,
            size,
            in: title ? { title } : undefined,
        })
        .then((res: any) => ({
            ...res,
            records: (res.records || []).map(normalizeShare),
        }))
}

/**
 * 分页查询指定用户发表的日常分享
 */
const queryUserShareListApi = (
    userId: string,
    current: number,
    size: number
): Promise<Page<ShareGroup>> => {
    return http
        .post("daily/share/user", {
            current,
            size,
            in: { userId },
        })
        .then((res: any) => ({
            ...res,
            records: (res.records || []).map(normalizeShare),
        }))
}

/**
 * 分享详情（含文件列表）
 */
const getShareDetailApi = (id: string): Promise<ShareGroup> => {
    return http
        .post("daily/share/detail", null, { params: { id } })
        .then((data: any) => normalizeShare(data))
}

/**
 * 某分享下的文件列表（按 sort_order）
 */
const getShareFilesApi = (shareId: string): Promise<ShareFile[]> => {
    return http
        .get("daily/share/files", { params: { shareId } })
        .then((files: any) =>
            (files || []).map((f: ShareFile) => ({ ...f, url: stripApiPrefix(f.url) }))
        )
}

/**
 * 删除单个文件
 */
const deleteShareApi = (id: string): Promise<null> => {
    return http.post("daily/share/delete", null, { params: { id } })
}

/**
 * 删除整个日常分享
 */
const deleteShareGroupApi = (groupId: string): Promise<null> => {
    return http.post("daily/share/delete/group", null, {
        params: { groupId },
    })
}

export {
    registerUserApi,
    getLoginCodeApi,
    loginApi,
    changePasswordApi,
    getUserInfoApi,
    setUserLimitApi,
    setUserLoginStatusApi,
    getUserListApi,
    selectUserInfoApi,
    exportUserExcelApi,
    updateUserInfoApi,
    uploadShareApi,
    queryShareListApi,
    queryUserShareListApi,
    getShareDetailApi,
    getShareFilesApi,
    deleteShareApi,
    deleteShareGroupApi,
    queryCityCountApi,
    deleteImageApi,
    uploadAvatarApi,
}
