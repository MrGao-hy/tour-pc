import { useEffect, useState, useCallback, useRef } from "react"
import {
    Image,
    Spin,
    Empty,
    Tag,
    Button,
    Avatar,
    Modal,
    Popconfirm,
    Space,
    notification,
} from "antd"
import {
    CameraOutlined,
    ReloadOutlined,
    CalendarOutlined,
    SunOutlined,
    MoonOutlined,
    CloudOutlined,
    UserOutlined,
    FolderOutlined,
    PlayCircleOutlined,
    PlusOutlined,
    DeleteOutlined,
    CloseOutlined,
} from "@ant-design/icons"
import {
    queryShareListApi,
    queryUserShareListApi,
    deleteShareGroupApi,
} from "@/api"
import type { ShareGroup } from "@/typing"
import { useSelector } from "react-redux"
import { selectUserInfo } from "@/store/reducer/userSlice"
import { useLocation } from "react-router-dom"
import TheProfile from "./components/TheProfile"
import style from "./index.module.scss"

interface GroupedGroups {
    date: string
    dateLabel: string
    dayOfWeek: string
    groups: ShareGroup[]
}

// 单视频自动播放组件：进入视口自动播放，离开暂停（静音循环预览）
const AutoPlayVideo = ({
    src,
    className,
}: {
    src: string
    className?: string
}) => {
    const videoRef = useRef<HTMLVideoElement>(null)

    useEffect(() => {
        const video = videoRef.current
        if (!video) return

        const observer = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        video.play().catch(() => {})
                    } else {
                        video.pause()
                    }
                })
            },
            { threshold: 0.5 }
        )
        observer.observe(video)
        return () => observer.disconnect()
    }, [])

    return (
        <video
            ref={videoRef}
            src={src}
            className={className}
            muted
            loop
            playsInline
            preload="metadata"
        />
    )
}

// 正文文本：默认 3 行折叠，仅当内容真的被截断时才显示"展开全文"
const ContentText = ({ text }: { text: string }) => {
    const ref = useRef<HTMLDivElement>(null)
    const [expanded, setExpanded] = useState(false)
    const [overflowing, setOverflowing] = useState(false)

    useEffect(() => {
        // 展开态下不重新检测，避免按钮消失
        if (expanded) return
        const el = ref.current
        if (!el) return

        const check = () => {
            setOverflowing(el.scrollHeight > el.clientHeight + 1)
        }
        check()
        const ro = new ResizeObserver(check)
        ro.observe(el)
        return () => ro.disconnect()
    }, [text, expanded])

    return (
        <>
            <div
                ref={ref}
                className={`${style["group-content"]} ${
                    expanded ? style["is-expanded"] : ""
                }`}
            >
                {text}
            </div>
            {overflowing && (
                <button
                    type="button"
                    className={style["content-toggle"]}
                    onClick={() => setExpanded(v => !v)}
                >
                    {expanded ? "收起" : "展开全文"}
                </button>
            )}
        </>
    )
}

const DailyListPage = () => {
    const [groups, setGroups] = useState<ShareGroup[]>([])
    const [loading, setLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [videoModal, setVideoModal] = useState<{
        open: boolean
        url: string
    }>({ open: false, url: "" })
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
    const [hasMore, setHasMore] = useState(true)
    const [currentPage, setCurrentPage] = useState(1)
    const containerRef = useRef<HTMLDivElement>(null)
    const isLoadingRef = useRef(false)
    // 由用户列表跳转时携带，用于查看指定用户的日常；为空则查看全部日常
    const { state } = useLocation()
    const userId = state?.userId || ""
    const userName = state?.userName || ""
    // 当前登录用户，用于判断日常是否本人发布
    const currentUserId = useSelector(selectUserInfo)?.id

    const groupByDate = (shareGroups: ShareGroup[]): GroupedGroups[] => {
        const dateGroups: Record<string, ShareGroup[]> = {}

        shareGroups.forEach(group => {
            const date =
                group.createTime.split(" ")[0] || group.createTime.split("T")[0]
            if (!dateGroups[date]) {
                dateGroups[date] = []
            }
            dateGroups[date].push(group)
        })

        const sortedDates = Object.keys(dateGroups).sort(
            (a, b) => new Date(b).getTime() - new Date(a).getTime()
        )

        return sortedDates.map(date => {
            const dateObj = new Date(date)
            const today = new Date()
            const yesterday = new Date(today)
            yesterday.setDate(yesterday.getDate() - 1)

            let dateLabel = ""
            if (date === today.toISOString().split("T")[0]) {
                dateLabel = "今天"
            } else if (date === yesterday.toISOString().split("T")[0]) {
                dateLabel = "昨天"
            } else {
                const month = dateObj.getMonth() + 1
                const day = dateObj.getDate()
                dateLabel = `${month}月${day}日`
            }

            const weekDays = [
                "周日",
                "周一",
                "周二",
                "周三",
                "周四",
                "周五",
                "周六",
            ]
            const dayOfWeek = weekDays[dateObj.getDay()]

            return {
                date,
                dateLabel,
                dayOfWeek,
                groups: dateGroups[date].sort(
                    (a, b) =>
                        new Date(b.createTime).getTime() -
                        new Date(a.createTime).getTime()
                ),
            }
        })
    }

    const getTimeOfDay = (
        createTime: string
    ): "morning" | "afternoon" | "evening" => {
        const hour = new Date(createTime).getHours()
        if (hour >= 5 && hour < 12) return "morning"
        if (hour >= 12 && hour < 18) return "afternoon"
        return "evening"
    }

    const fetchGroups = useCallback(
        async (page: number = 1, append: boolean = false) => {
            if (isLoadingRef.current) return
            isLoadingRef.current = true

            const isFirstLoad = page === 1 && !append
            isFirstLoad ? setLoading(true) : setLoadingMore(true)

            try {
                const res = userId
                    ? await queryUserShareListApi(userId, page, 12)
                    : await queryShareListApi(page, 12)
                const data = res.records || []

                if (append) {
                    setGroups(prev => [...prev, ...data])
                } else {
                    setGroups(data)
                }
                setCurrentPage(page)
                setHasMore(data.length > 0 && res.current < res.pages)
            } catch (error) {
                notification.error({
                    message: "加载失败",
                    description: "获取日常分享列表失败",
                })
            } finally {
                isLoadingRef.current = false
                setLoading(false)
                setLoadingMore(false)
            }
        },
        [userId]
    )

    useEffect(() => {
        fetchGroups(1)
    }, [fetchGroups])

    const sentinelRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const sentinel = sentinelRef.current
        if (!sentinel || !hasMore) return

        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && !loadingMore) {
                    fetchGroups(currentPage + 1, true)
                }
            },
            { rootMargin: "300px" }
        )
        observer.observe(sentinel)
        return () => observer.disconnect()
    }, [fetchGroups, currentPage, hasMore, loadingMore])

    /**
     * 返回上一页
     * */
    const onBackPage = () => {
        window.history.back()
    }

    const handlePlayVideo = (url: string) => {
        setVideoModal({ open: true, url })
    }

    const handleDeleteGroup = async (groupId: string) => {
        try {
            await deleteShareGroupApi(groupId)
            setGroups(prev => prev.filter(group => group.groupId !== groupId))
            notification.success({ message: "删除成功" })
        } catch (error) {
            notification.error({ message: "删除失败" })
        }
    }

    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
        })
    }

    const groupedGroups = groupByDate(groups)
    const totalFiles = groups.reduce((sum, g) => sum + g.files.length, 0)

    return (
        <div className={style["list-page"]} ref={containerRef}>
            <div className={style["page-header"]}>
                <div className={style["header-icon"]}>
                    <CameraOutlined />
                </div>
                <div className={style["header-text"]}>
                    <h2>{userName ? `${userName} 的日常` : "日常列表"}</h2>
                    <p>
                        {userName
                            ? "查看该用户分享的生活瞬间"
                            : "回顾生活中的美好瞬间"}
                    </p>
                </div>
                <Space>
                    {userName && (
                        <Button
                            onClick={onBackPage}
                            size="small"
                        >
                            返回
                        </Button>
                    )}
                    <Button
                        type="primary"
                        icon={<ReloadOutlined />}
                        onClick={() => fetchGroups(1)}
                        loading={loading}
                        size="small"
                        className={style["refresh-btn"]}
                    >
                        刷新
                    </Button>
                </Space>
            </div>

            <div className={style["page-main"]}>
                <div className={style["page-feed"]}>
            <div className={style["stats-card"]}>
                <div className={style["stat-item"]}>
                    <div className={style["stat-icon"]}>
                        <CalendarOutlined />
                    </div>
                    <div>
                        <p className={style["stat-value"]}>
                            {groupedGroups.length}
                        </p>
                        <p className={style["stat-label"]}>记录天数</p>
                    </div>
                </div>
                <div className={style["stat-divider"]}></div>
                <div className={style["stat-item"]}>
                    <div className={style["stat-icon"]}>
                        <FolderOutlined />
                    </div>
                    <div>
                        <p className={style["stat-value"]}>{groups.length}</p>
                        <p className={style["stat-label"]}>分享组数</p>
                    </div>
                </div>
                <div className={style["stat-divider"]}></div>
                <div className={style["stat-item"]}>
                    <div className={style["stat-icon"]}>
                        <CameraOutlined />
                    </div>
                    <div>
                        <p className={style["stat-value"]}>{totalFiles}</p>
                        <p className={style["stat-label"]}>总照片数</p>
                    </div>
                </div>
            </div>

            <Spin spinning={loading}>
                {groups.length === 0 ? (
                    <div className={style["empty-card"]}>
                        <Empty
                            description={
                                userName ? "该用户暂无日常记录" : "暂无日常记录"
                            }
                            image={
                                <CameraOutlined
                                    className={style["empty-icon"]}
                                />
                            }
                        />
                    </div>
                ) : (
                    <div className={style["timeline-container"]}>
                        {groupedGroups.map((group, groupIndex) => (
                            <div
                                key={group.date}
                                className={style["timeline-item"]}
                            >
                                <div className={style["timeline-line"]}>
                                    <div className={style["timeline-dot"]}>
                                        <CalendarOutlined />
                                    </div>
                                    {groupIndex < groupedGroups.length - 1 && (
                                        <div
                                            className={
                                                style["timeline-connector"]
                                            }
                                        ></div>
                                    )}
                                </div>
                                <div className={style["timeline-content"]}>
                                    <div className={style["date-header"]}>
                                        <div className={style["date-info"]}>
                                            <span
                                                className={style["date-label"]}
                                            >
                                                {group.dateLabel}
                                            </span>
                                            <span className={style["day-tag"]}>
                                                {group.dayOfWeek}
                                            </span>
                                        </div>
                                        <Tag color="purple">
                                            {group.groups.length} 组
                                        </Tag>
                                    </div>

                                    <div className={style["groups-container"]}>
                                        {group.groups.map(
                                            (shareGroup, shareIndex) => {
                                                const showExpand =
                                                    !expandedGroups.has(
                                                        shareGroup.groupId
                                                    ) &&
                                                    shareGroup.files.length > 9
                                                // 折叠时渲染全部文件（仅隐藏多余的），保证预览时可在组内左右切换所有图片

                                                return (
                                                    <div
                                                        key={shareGroup.groupId}
                                                        className={
                                                            style["group-card"]
                                                        }
                                                        style={{
                                                            animationDelay: `${shareIndex * 80}ms`,
                                                        }}
                                                    >
                                                        <div
                                                            className={
                                                                style[
                                                                    "group-header"
                                                                ]
                                                            }
                                                        >
                                                            <Avatar
                                                                src={
                                                                    shareGroup.avatar
                                                                        ? shareGroup.avatar.url
                                                                        : undefined
                                                                }
                                                                icon={
                                                                    <UserOutlined />
                                                                }
                                                                className={
                                                                    style[
                                                                        "user-avatar"
                                                                    ]
                                                                }
                                                            />
                                                            <div
                                                                className={
                                                                    style[
                                                                        "user-info"
                                                                    ]
                                                                }
                                                            >
                                                                <span
                                                                    className={
                                                                        style[
                                                                            "user-name"
                                                                        ]
                                                                    }
                                                                    title={
                                                                        shareGroup.userName
                                                                    }
                                                                >
                                                                    {
                                                                        shareGroup.userName
                                                                    }
                                                                </span>
                                                                <div
                                                                    className={
                                                                        style[
                                                                            "time-badge"
                                                                        ]
                                                                    }
                                                                    data-time={getTimeOfDay(
                                                                        shareGroup.createTime
                                                                    )}
                                                                >
                                                                    {getTimeOfDay(
                                                                        shareGroup.createTime
                                                                    ) ===
                                                                    "morning" ? (
                                                                        <SunOutlined />
                                                                    ) : getTimeOfDay(
                                                                          shareGroup.createTime
                                                                      ) ===
                                                                      "afternoon" ? (
                                                                        <CloudOutlined />
                                                                    ) : (
                                                                        <MoonOutlined />
                                                                    )}
                                                                    <span>
                                                                        {formatTime(
                                                                            shareGroup.createTime
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            {currentUserId ===
                                                                shareGroup.userId && (
                                                                <span
                                                                    className={
                                                                        style[
                                                                            "action-wrap"
                                                                        ]
                                                                    }
                                                                >
                                                                    <Popconfirm
                                                                        title="确定删除这条日常吗？"
                                                                        description="删除后不可恢复"
                                                                        okText="删除"
                                                                        cancelText="取消"
                                                                        okButtonProps={{
                                                                            danger: true,
                                                                        }}
                                                                        onConfirm={() =>
                                                                            handleDeleteGroup(
                                                                                shareGroup.groupId
                                                                            )
                                                                        }
                                                                    >
                                                                        <Button
                                                                            type="text"
                                                                            danger
                                                                            size="small"
                                                                            icon={
                                                                                <DeleteOutlined />
                                                                            }
                                                                        />
                                                                    </Popconfirm>
                                                                </span>
                                                            )}
                                                        </div>

                                                        {(shareGroup.title ||
                                                            shareGroup.content) && (
                                                            <div
                                                                className={
                                                                    style[
                                                                        "group-body"
                                                                    ]
                                                                }
                                                            >
                                                                {shareGroup.title && (
                                                                    <h4
                                                                        className={
                                                                            style[
                                                                                "group-title"
                                                                            ]
                                                                        }
                                                                        title={
                                                                            shareGroup.title
                                                                        }
                                                                    >
                                                                        {
                                                                            shareGroup.title
                                                                        }
                                                                    </h4>
                                                                )}
                                                                {shareGroup.content && (
                                                                    <ContentText
                                                                        text={
                                                                            shareGroup.content
                                                                        }
                                                                    />
                                                                )}
                                                            </div>
                                                        )}

                                                        <Image.PreviewGroup>
                                                        <div
                                                            className={
                                                                shareGroup.files
                                                                    .length ===
                                                                1
                                                                    ? style[
                                                                          "image-single"
                                                                      ]
                                                                    : style[
                                                                          "image-grid"
                                                                      ]
                                                            }
                                                        >
                                                            {shareGroup.files.map(
                                                                (
                                                                    file,
                                                                    fileIndex
                                                                ) => {
                                                                    const isSingleVideo =
                                                                        shareGroup
                                                                            .files
                                                                            .length ===
                                                                            1 &&
                                                                        file.fileType ===
                                                                            "video"
                                                                    return (
                                                                        <div
                                                                            key={
                                                                                file.id
                                                                            }
                                                                            className={
                                                                                style[
                                                                                    "image-item"
                                                                                ]
                                                                            }
                                                                            style={{
                                                                                animationDelay: `${fileIndex * 50}ms`,
                                                                                display:
                                                                                    showExpand &&
                                                                                    fileIndex >=
                                                                                    8
                                                                                        ? "none"
                                                                                        : undefined,
                                                                            }}
                                                                        >
                                                                            <div
                                                                                className={
                                                                                    style[
                                                                                        "image-wrapper"
                                                                                    ]
                                                                                }
                                                                                onClick={
                                                                                    file.fileType ===
                                                                                    "video"
                                                                                        ? () =>
                                                                                              handlePlayVideo(
                                                                                                  file.url
                                                                                              )
                                                                                        : undefined
                                                                                }
                                                                            >
                                                                                {file.fileType ===
                                                                                "video" ? (
                                                                                    <div
                                                                                        className={
                                                                                            style[
                                                                                                "video-wrapper"
                                                                                            ]
                                                                                        }
                                                                                    >
                                                                                        {isSingleVideo ? (
                                                                                            <AutoPlayVideo
                                                                                                src={
                                                                                                    file.url
                                                                                                }
                                                                                                className={
                                                                                                    style[
                                                                                                        "gallery-video"
                                                                                                    ]
                                                                                                }
                                                                                            />
                                                                                        ) : (
                                                                                            <>
                                                                                                <video
                                                                                                    src={
                                                                                                        file.url
                                                                                                    }
                                                                                                    className={
                                                                                                        style[
                                                                                                            "gallery-video"
                                                                                                        ]
                                                                                                    }
                                                                                                    muted
                                                                                                    preload="metadata"
                                                                                                />
                                                                                                <PlayCircleOutlined
                                                                                                    className={
                                                                                                        style[
                                                                                                            "video-play-icon"
                                                                                                        ]
                                                                                                    }
                                                                                                />
                                                                                            </>
                                                                                        )}
                                                                                    </div>
                                                                                ) : (
                                                                                    <Image
                                                                                        src={
                                                                                            file.url
                                                                                        }
                                                                                        alt={
                                                                                            file.primaryName
                                                                                        }
                                                                                        width={
                                                                                            "100%"
                                                                                        }
                                                                                        height={
                                                                                            "100%"
                                                                                        }
                                                                                        className={
                                                                                            style[
                                                                                                "gallery-image"
                                                                                            ]
                                                                                        }
                                                                                    />
                                                                                )}
                                                                                <div
                                                                                    className={
                                                                                        style[
                                                                                            "file-info"
                                                                                        ]
                                                                                    }
                                                                                >
                                                                                    <span
                                                                                        className={
                                                                                            style[
                                                                                                "file-name"
                                                                                            ]
                                                                                        }
                                                                                    >
                                                                                        {
                                                                                            file.primaryName
                                                                                        }
                                                                                    </span>
                                                                                    <span
                                                                                        className={
                                                                                            style[
                                                                                                "file-size"
                                                                                            ]
                                                                                        }
                                                                                    >
                                                                                        {
                                                                                            file.sizeText
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    )
                                                                }
                                                            )}
                                                            {showExpand && (
                                                                <div
                                                                    className={
                                                                        style[
                                                                            "image-item"
                                                                        ]
                                                                    }
                                                                    onClick={() =>
                                                                        setExpandedGroups(
                                                                            prev =>
                                                                                new Set(
                                                                                    prev
                                                                                ).add(
                                                                                    shareGroup.groupId
                                                                                )
                                                                        )
                                                                    }
                                                                >
                                                                    <div
                                                                        className={
                                                                            style[
                                                                                "expand-more"
                                                                            ]
                                                                        }
                                                                    >
                                                                        <PlusOutlined />
                                                                        <span>
                                                                            +
                                                                            {shareGroup
                                                                                .files
                                                                                .length -
                                                                                9}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        </Image.PreviewGroup>
                                                    </div>
                                                )
                                            }
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Spin>

            {/* 视频全屏播放弹窗：铺满整个视口，黑色背景 */}
            <Modal
                open={videoModal.open}
                footer={null}
                onCancel={() => setVideoModal({ open: false, url: "" })}
                width="100vw"
                style={{ top: 0, maxWidth: "100vw", paddingBottom: 0 }}
                styles={{
                    content: {
                        height: "100vh",
                        padding: 0,
                        background: "#000",
                        borderRadius: 0,
                        border: "none",
                        overflow: "hidden",
                    },
                    body: {
                        height: "100vh",
                        padding: 0,
                    },
                }}
                closeIcon={<CloseOutlined style={{ color: "#fff" }} />}
                destroyOnClose
            >
                <video
                    src={videoModal.url}
                    controls
                    autoPlay
                    style={{
                        width: "100%",
                        height: "100vh",
                        objectFit: "contain",
                        background: "#000",
                    }}
                />
            </Modal>

            {hasMore && (
                <div className={style["loading-more"]} ref={sentinelRef}>
                    <Spin spinning={loadingMore} tip="加载更多..." />
                </div>
            )}

            {!hasMore && groups.length > 0 && (
                <div className={style["no-more"]}>
                    <p>已经到底了</p>
                </div>
            )}
            </div>

                {/* 左侧详情人信息：路由携带 userId 时展示该用户，否则展示登录人 */}
                <aside className={style["profile-aside"]}>
                    <TheProfile
                        userId={userId}
                        fallbackName={userName}
                        currentUserId={currentUserId}
                    />
                </aside>
            </div>
        </div>
    )
}

export default DailyListPage
