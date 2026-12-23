import http from "@/api/request"
import type { TagType } from "@/typing"

/**
 * 标签列表（按 sort_order、创建时间升序）
 */
const getTagListApi = (): Promise<TagType[]> => {
    return http.get("tag/list")
}

/**
 * 新增标签（仅管理员，名称唯一）
 */
const addTagApi = (
    name: string,
    sortOrder?: number,
    color?: string
): Promise<TagType> => {
    return http.post("tag/add", { name, sortOrder, color })
}

/**
 * 更新标签（仅管理员，字段传了才改；color 传 null 表示清空颜色）
 */
const updateTagApi = (
    id: number,
    name?: string,
    sortOrder?: number,
    color?: string | null
): Promise<null> => {
    return http.post("tag/update", { id, name, sortOrder, color })
}

/**
 * 删除标签（仅管理员，级联清理用户-标签关联）
 */
const deleteTagApi = (id: number): Promise<null> => {
    return http.post("tag/delete", null, { params: { id } })
}

/**
 * 设置用户标签（多对多，全量替换，tagIds 为空即清空）
 */
const setUserTagsApi = (userId: string, tagIds: number[]): Promise<null> => {
    return http.post("tag/user/set", { userId, tagIds })
}

/**
 * 查询用户标签（按 sort_order 排序）
 */
const getUserTagsApi = (userId: string): Promise<TagType[]> => {
    return http.get("tag/user", { params: { userId } })
}

export {
    getTagListApi,
    addTagApi,
    updateTagApi,
    deleteTagApi,
    setUserTagsApi,
    getUserTagsApi,
}
