import { useEffect, useState } from "react"
import type { ComponentType } from "react"
import { Avatar, Skeleton, Tag } from "antd"
import {
    UserOutlined,
    PhoneOutlined,
    IdcardOutlined,
    MailOutlined,
    EnvironmentOutlined,
    ReadOutlined,
    ClockCircleOutlined,
} from "@ant-design/icons"
import { getUserInfoApi } from "@/api"
import type { UserInfoType } from "@/typing"
import { getAge } from "@/utils"
import { withApiPrefix } from "@/utils/url"
import TheRoleTag from "@/components/TheRoleTag/TheRoleTag"
import style from "./theProfile.module.scss"

/** 性别展示映射（后端 sex：1 男 / 0 女 / -1 保密） */
const SEX_MAP: Record<string, string> = {
    "1": "男",
    "0": "女",
    "-1": "保密",
}

interface TheProfileProps {
    /** 目标用户 id；为空时展示当前登录人 */
    userId?: string
    /** 加载中/加载失败时兜底显示的名称 */
    fallbackName?: string
    /** 当前登录用户 id，与目标一致时显示"我"标记 */
    currentUserId?: string
}

// 资料图标组件约束：只需支持底座样式与装饰性隐藏
type MetaIcon = ComponentType<{
    className?: string
    "aria-hidden"?: boolean | "true" | "false"
}>

/** 资料列表项：有值才进数组，渲染逻辑只写一遍 */
interface MetaItem {
    key: string
    Icon: MetaIcon
    content: string
}

/**
 * 用户信息卡片：路由携带 userId 时查看该用户，否则展示当前登录人
 * */
const TheProfile = ({
    userId = "",
    fallbackName = "",
    currentUserId,
}: TheProfileProps) => {
    const [profileUser, setProfileUser] = useState<UserInfoType | null>(null)
    const [profileLoading, setProfileLoading] = useState(false)

    useEffect(() => {
        let cancelled = false
        setProfileLoading(true)
        getUserInfoApi(userId ? { id: userId } : undefined)
            .then(res => {
                if (!cancelled) setProfileUser(res)
            })
            .catch(() => {
                if (!cancelled) setProfileUser(null)
            })
            .finally(() => {
                if (!cancelled) setProfileLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [userId])

    // 资料拼接（有值才展示）
    const profileAddress = profileUser
        ? [
              profileUser.province,
              profileUser.city,
              profileUser.counties,
              profileUser.address,
          ]
              .filter(Boolean)
              .join(" ")
        : ""
    const profileEdu = profileUser
        ? [profileUser.education, profileUser.school, profileUser.major]
              .filter(Boolean)
              .join(" · ")
        : ""

    // 资料项统一数据化：条件短路 + filter(Boolean) 剔除空值
    const metaItems = [
        profileUser?.phone && {
            key: "phone",
            Icon: PhoneOutlined,
            content: profileUser.phone,
        },
        profileUser?.idCard && {
            key: "idCard",
            Icon: IdcardOutlined,
            content: profileUser.idCard,
        },
        profileUser?.email && {
            key: "email",
            Icon: MailOutlined,
            content: profileUser.email,
        },
        profileAddress && {
            key: "address",
            Icon: EnvironmentOutlined,
            content: profileAddress,
        },
        profileEdu && {
            key: "edu",
            Icon: ReadOutlined,
            content: profileEdu,
        },
        profileUser?.createTime && {
            key: "createTime",
            Icon: ClockCircleOutlined,
            content: `加入于 ${profileUser.createTime}`,
        },
    ].filter(Boolean) as MetaItem[]

    return (
        <div className={style["profile-card"]}>
            {profileLoading ? (
                <Skeleton
                    avatar
                    active
                    title
                    paragraph={{ rows: 4 }}
                    className={style["profile-skeleton"]}
                />
            ) : (
                <>
                    <div className={style["profile-head"]}>
                        <Avatar
                            size={64}
                            shape="square"
                            src={withApiPrefix(profileUser?.avatar?.url)}
                            icon={<UserOutlined />}
                            className={style["profile-avatar"]}
                        />
                        <div className={style["profile-id"]}>
                            <div className={style["profile-name-row"]}>
                                <h3 className={style["profile-name"]}>
                                    {profileUser?.userName ||
                                        fallbackName ||
                                        "用户"}
                                </h3>
                                {profileUser &&
                                    currentUserId === profileUser.id && (
                                        <Tag
                                            className={
                                                style["profile-self-tag"]
                                            }
                                        >
                                            我
                                        </Tag>
                                    )}
                                {/* 权限标识紧跟名称 */}
                                {TheRoleTag(profileUser?.roles)}
                            </div>
                            <p className={style["profile-signature"]}>
                                {profileUser?.signature ||
                                    "这个人很懒，什么都没有留下~"}
                            </p>
                        </div>
                    </div>
                    <div className={style["profile-stats"]}>
                        <div className={style["profile-stat"]}>
                            <p className={style["profile-stat-value"]}>
                                {profileUser
                                    ? (SEX_MAP[profileUser.sex ?? ""] ??
                                      "未设置")
                                    : "-"}
                            </p>
                            <p className={style["profile-stat-label"]}>性别</p>
                        </div>
                        <div className={style["profile-stat"]}>
                            <p className={style["profile-stat-value"]}>
                                {profileUser
                                    ? getAge(profileUser.birthDate) ||
                                      "未设置"
                                    : "-"}
                            </p>
                            <p className={style["profile-stat-label"]}>年龄</p>
                        </div>
                        <div className={style["profile-stat"]}>
                            <p className={style["profile-stat-value"]}>
                                {profileUser?.constellation || "未设置"}
                            </p>
                            <p className={style["profile-stat-label"]}>星座</p>
                        </div>
                    </div>
                    <ul className={style["profile-meta"]}>
                        {metaItems.map(({ key, Icon, content }) => (
                            <li key={key} className={style["profile-meta--li"]}>
                                <Icon
                                    className={style["meta-icon"]}
                                    aria-hidden="true"
                                />
                                <span>{content}</span>
                            </li>
                        ))}
                        {!metaItems.length && (
                            <li className={style["profile-meta-empty"]}>
                                暂无更多资料
                            </li>
                        )}
                    </ul>
                </>
            )}
        </div>
    )
}

export default TheProfile
