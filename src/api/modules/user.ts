import http from "@/api/request"
import type {
    UserVo,
    UserInfoType,
    UserIdVo,
    Page,
    ImageType,
    ShareGroup,
    ShareFile,
} from "@/typing"
import { ToolTipDataVo } from "components/EchartCard/TheMap"

/**
 * 用户注册
 * @param param 用户信息
 * @return
 */
const registerUserApi = (param: UserInfoType): Promise<null> => {
    return http.post("user/register", param)
}

/**
 * 获取验证码
 * @param param 用户信息
 * */
const getLoginCodeApi = (param: UserVo): Promise<string> => {
    return http.post("user/login/verifyCode", param)
}

/**
 * 登录
 * @param param 用户信息
 * */
const loginApi = (param: UserVo): Promise<{ token: string; salt: string }> => {
    return http.post("user/login", param)
}

/**
 * 修改密码
 * @param param 用户信息
 * */
const changePasswordApi = (param: UserVo): Promise<null> => {
    return http.post("/user/change/password", param)
}

/**
 * 查看用户信息
 * @param param 用户信息
 * */
const getUserInfoApi = (
    param: UserIdVo = { id: "" }
): Promise<UserInfoType> => {
    return http.post("user/info", param)
}

/**
 * 更新用户信息
 * @param param 用户信息
 * @return
 */
const updateUserInfoApi = (param: UserInfoType): Promise<null> => {
    return http.post("user/editInfo", param)
}

/**
 * 设置用户权限
 * @param userId 用户id
 * @param roleId 权限id
 * */
const setUserLimitApi = (
    userId: string,
    roleId: string
): Promise<UserInfoType> => {
    return http.post("userRole/set/limit", {
        userId,
        roleId,
    })
}

/**
 * 查看所有用户
 * */
const getUserListApi = (
    current: number,
    size: number
): Promise<Page<UserInfoType>> => {
    return http.post("/user/list", {
        current,
        size,
    })
}

/**
 * 条件搜索用户
 * */
const selectUserInfoApi = (param: UserInfoType): Promise<UserInfoType[]> => {
    return http.post("/user/search", param)
}

/**
 * 导出数据
 * */
const exportUserInfoExcelApi = () => {
    return http.get("/user/export", {
        responseType: "blob",
    })
}

/**
 * 删除图片
 * */
const deleteImageApi = (data: ImageType) => {
    return http.post("/file/delete", data)
}

/**
 * 查询区域注册数目，不传查全国省份，传省查省下城市，传市查市下区县，传区查区下街道
 * */
const queryCityCountApi = (name?: string): Promise<ToolTipDataVo[]> => {
    return http.get("/user/city/count", { params: name ? { name } : {} })
}

/**
 * 上传头像
 * */
const uploadAvatarApi = (
    file: File,
    userId: string
): Promise<{ id: string; url: string }> => {
    console.log(file)

    const formData = new FormData()
    formData.append("file", file)
    formData.append("userId", userId)
    return http.post("/user/upload/avatar", formData)
}

/**
 * 批量上传日常分享图片或视频
 * */
const uploadShareApi = (
    files: File[]
): Promise<{
    groupName: string
    groupId: string
    files: Array<{
        id: string
        url: string
        success: boolean
        message: string
    }>
}> => {
    const formData = new FormData()
    files.forEach(file => {
        formData.append("file", file)
    })
    return http.post("/daily/share/upload", formData)
}

/**
 * 分页查询日常分享列表
 * */
const queryShareListApi = (
    current: number,
    size: number
): Promise<Page<ShareGroup>> => {
    return http.post("/daily/share/all", { current, size })
}

/**
 * 分页查询指定用户发表的日常分享（按组聚合）
 * */
const queryUserShareListApi = (
    userId: string,
    current: number,
    size: number
): Promise<Page<ShareGroup>> => {
    return http.post("/daily/share/user", {
        current,
        size,
        in: { userId },
    })
}

/**
 * 删除日常分享
 * */
const deleteShareApi = (id: string): Promise<string> => {
    return http.post("/daily/share/delete", null, { params: { id } })
}

export {
    registerUserApi,
    getLoginCodeApi,
    loginApi,
    changePasswordApi,
    getUserInfoApi,
    setUserLimitApi,
    getUserListApi,
    selectUserInfoApi,
    updateUserInfoApi,
    uploadShareApi,
    queryShareListApi,
    queryUserShareListApi,
    deleteShareApi,
    exportUserInfoExcelApi,
    deleteImageApi,
    queryCityCountApi,
    uploadAvatarApi,
}
