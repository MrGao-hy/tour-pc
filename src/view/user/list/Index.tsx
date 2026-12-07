import {
    Row,
    Col,
    Card,
    Table,
    TableProps,
    Space,
    Button,
    Modal,
    Checkbox,
    Avatar,
    Tag,
    notification,
} from "antd"
import React, { useState, useEffect, Dispatch, SetStateAction } from "react"
import {
    bindLimitsApi,
    getRoleListApi,
    getUserListApi,
    selectUserInfoApi,
    setUserLoginStatusApi,
    exportUserExcelApi,
} from "@/api"
import { withApiPrefix } from "@/utils/url"
import type { PageOrderType, RoleType, UserInfoType } from "@/typing"
import { Link } from "react-router-dom"
import TheSearch from "./components/TheSearch"
import TheRoleTag from "@/components/TheRoleTag/TheRoleTag"
import config from "@/config"
import { getAge } from "@/utils"
import { UserOutlined } from "@ant-design/icons"
import { useDispatch, useSelector } from "react-redux"
import { selectCurrent, setCurrent } from "@/store/reducer/userSlice"
import { AppDispatch } from "@/store"

type TableRowSelection<T> = TableProps<T>["rowSelection"]

interface ActionPropsType {
    record: UserInfoType
    handleOpenModal: (e: UserInfoType) => void
    setCheckRole: Dispatch<SetStateAction<number[]>>
    onToggleLogin: (e: UserInfoType) => void
}

/**
 * 操作按钮
 * */
const ActionComponent = ({
    record,
    handleOpenModal,
    setCheckRole,
    onToggleLogin,
}: ActionPropsType) => {
    /**
     * 打卡对话框
     * */
    const onSetLimit = (temp: UserInfoType) => {
        handleOpenModal(temp)
        if (record.roles?.length) {
            setCheckRole(record.roles.map(item => item.id))
        }
    }

    return (
        <>
            <Space wrap>
                <Button
                    type="primary"
                    ghost
                    size={"small"}
                    onClick={() => onSetLimit(record)}
                >
                    设置权限
                </Button>
                <Link to={"/user/detail"} state={{ id: record.id }}>
                    <Button type="primary" ghost size={"small"}>
                        查看
                    </Button>
                </Link>
                <Link
                    to={"/daily/list"}
                    state={{ userId: record.id, userName: record.userName }}
                >
                    <Button type="primary" ghost size={"small"}>
                        查看日常
                    </Button>
                </Link>
                <Button
                    size={"small"}
                    danger={record.loginEnabled !== false}
                    onClick={() => onToggleLogin(record)}
                >
                    {record.loginEnabled === false ? "启用登录" : "禁用登录"}
                </Button>
            </Space>
        </>
    )
}

const UserList = () => {
    const [userList, setUserList] = useState<UserInfoType[]>([])
    const [id, setId] = useState("")
    const [openModal, setOpenModal] = useState(false)
    const [roleList, setRoleList] = useState<RoleType[]>([])
    const [checkRole, setCheckRole] = useState<number[]>([])
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
    const current = useSelector(selectCurrent)
    const [page, setPage] = useState({
        current,
        size: config.pageSize,
        total: 0,
    })
    // 当前生效的搜索条件；非空表示处于搜索分页模式，翻页时按条件请求
    const [searchParams, setSearchParams] = useState<UserInfoType | null>(null)
    // 服务端排序参数（表头点击排序时更新，请求时透传给后端）
    const [sortOrders, setSortOrders] = useState<PageOrderType[]>([])
    const dispatch: AppDispatch = useDispatch()

    useEffect(() => {
        userListService(page.current, page.size).then(res => {
            setPage(prevPage => ({
                ...prevPage,
                total: res,
            }))
        })
        getRoleListApi().then(res => {
            setRoleList(res)
        })
    }, [])

    /**
     * 重置：清空搜索条件后重新请求完整用户列表，并回到第一页
     * */
    const onResetUserInput = async () => {
        const firstPage = 1
        const size = page.size
        setSearchParams(null)
        setSortOrders([])
        dispatch(setCurrent(firstPage))
        const total = await userListService(firstPage, size)
        setPage(prev => ({
            ...prev,
            current: firstPage,
            total,
        }))
    }

    /** 判断搜索条件是否全为空（空条件等价于"查全部"，走分页列表） */
    const isEmptyCondition = (e: UserInfoType): boolean =>
        Object.values(e || {}).every(
            v =>
                v === undefined ||
                v === null ||
                v === "" ||
                (Array.isArray(v) && v.length === 0)
        )

    /**
     * 搜索请求接口（分页，后端仅返回当前页）；条件全空时按重置处理
     * */
    const onSearchUserInput = async (e: UserInfoType) => {
        if (isEmptyCondition(e)) {
            await onResetUserInput()
            return
        }
        setSearchParams(e)
        const firstPage = 1
        dispatch(setCurrent(firstPage))
        const res = await selectUserInfoApi(e, firstPage, page.size, sortOrders)
        setUserList(mapUserList(res.records))
        setPage(prev => ({
            ...prev,
            current: firstPage,
            total: res.total,
        }))
    }

    /**
     * 打开对话框
     * */
    const handleOpenModal = async (e: UserInfoType) => {
        setId(e.id as string)
        setOpenModal(true)
    }

    /**
     * 选择权限
     * */
    const onChangeRole = (e: number[]) => {
        setCheckRole(e)
    }

    /**
     * 请求接口, 绑定权限
     * */
    const onSelectRole = async () => {
        await bindLimitsApi({
            userId: id,
            roleIds: checkRole,
        })
        setOpenModal(false)
    }

    /**
     * 表格选择行
     * */
    const rowSelection: TableRowSelection<UserInfoType> = {
        selectedRowKeys,
        onChange: (newSelectedRowKeys: React.Key[]) => {
            setSelectedRowKeys(newSelectedRowKeys)
        },
    }

    /**
     * 分页查询函数；搜索模式下按搜索条件翻页，否则走完整列表
     * */
    const onChange = async (current: number, pageSize: number) => {
        setPage(prevPage => ({
            ...prevPage,
            current,
            size: pageSize,
        }))
        // 存储当前页保存到本地
        dispatch(setCurrent(current))
        if (searchParams) {
            const res = await selectUserInfoApi(
                searchParams,
                current,
                pageSize,
                sortOrders
            )
            setUserList(mapUserList(res.records))
            setPage(prevPage => ({
                ...prevPage,
                total: res.total,
            }))
            return
        }
        await userListService(current, pageSize)
    }

    /**
     * 表头排序（服务端排序）：更新排序参数并回到第一页重新请求
     * */
    const onTableChange: TableProps<UserInfoType>["onChange"] = (
        _pagination,
        _filters,
        sorter,
        extra
    ) => {
        if (extra.action !== "sort") return
        const single = Array.isArray(sorter) ? sorter[0] : sorter
        const orders: PageOrderType[] =
            single?.field && single?.order
                ? [
                      {
                          key: String(single.field),
                          order: single.order === "descend" ? "desc" : "asc",
                      },
                  ]
                : []
        setSortOrders(orders)
        const firstPage = 1
        dispatch(setCurrent(firstPage))
        if (searchParams) {
            selectUserInfoApi(searchParams, firstPage, page.size, orders).then(
                res => {
                    setUserList(mapUserList(res.records))
                    setPage(prev => ({
                        ...prev,
                        current: firstPage,
                        total: res.total,
                    }))
                }
            )
            return
        }
        userListService(firstPage, page.size, orders)
        setPage(prev => ({ ...prev, current: firstPage }))
    }

    /**
     * 删除用户
     * */
    const onDeleteUser = () => {
        notification.error({
            message: "做无法实现的梦",
        })
    }

    /**
     * 切换用户登录状态（后端接口 /user/login/status）
     * */
    const onToggleLogin = async (record: UserInfoType) => {
        const loginEnabled = record.loginEnabled === false
        try {
            await setUserLoginStatusApi(record.id as string, loginEnabled)
            setUserList(prev =>
                prev.map(item =>
                    item.id === record.id ? { ...item, loginEnabled } : item
                )
            )
            notification.success({
                message: loginEnabled ? "已允许登录" : "已禁止登录",
            })
        } catch {
            notification.error({ message: "操作失败" })
        }
    }

    /**
     * 导出用户信息（调用后端 GET /user/export 导出全部用户的 Excel）
     * */
    const exportUserInfoExcel = async () => {
        try {
            await exportUserExcelApi()
        } catch (error) {
            notification.error({ message: "导出失败，请稍后重试" })
        }
    }

    /**
     * 请求列表接口（orders 服务端排序参数，默认读当前排序状态）
     * */
    const userListService = async (
        current: number,
        size: number,
        orders: PageOrderType[] = sortOrders
    ) => {
        const res = await getUserListApi(current, size, orders)
        setUserList(mapUserList(res.records))
        return res.total
    }

    /** 统一映射表格数据：补 key 与年龄 */
    const mapUserList = (records: UserInfoType[]): UserInfoType[] =>
        records.map(item => ({
            ...item,
            key: item.id,
            age: getAge(item.birthDate),
        }))

    const formatEmpty = (value: any): any => {
        if (
            value === null ||
            value === undefined ||
            value === "" ||
            (Array.isArray(value) && value.length === 0)
        ) {
            return "-"
        }
        return value
    }

    // 自动为所有没有 render 的列添加空值处理
    const withEmptyRender = <T extends object>(
        columns: TableProps<T>["columns"]
    ): TableProps<T>["columns"] => {
        return columns?.map(col => {
            if (col.render) return col // 已有自定义 render 的不处理

            return {
                ...col,
                render: value => formatEmpty(value),
            }
        })
    }

    const columns = withEmptyRender([
        { title: "id", dataIndex: "id", key: "id", width: 210 },
        {
            title: "用户名",
            width: 120,
            dataIndex: "userName",
            key: "userName",
            fixed: "left",
        },
        {
            title: "头像",
            dataIndex: "avatar",
            key: "avatar",
            width: 60,
            render: record => (
                <Avatar icon={<UserOutlined />} src={withApiPrefix(record?.url)} />
            ),
        },
        {
            title: "权限",
            dataIndex: "roles",
            key: "roles",
            render: TheRoleTag,
        },
        {
            title: "登录状态",
            dataIndex: "loginEnabled",
            key: "loginEnabled",
            width: 90,
            render: (value: boolean | undefined) => (
                <Tag color={value === false ? "red" : "green"}>
                    {value === false ? "已禁用" : "正常"}
                </Tag>
            ),
        },
        { title: "手机号", dataIndex: "phone", key: "phone" },
        { title: "身份证号", dataIndex: "idCard", key: "idCard", width: 200 },
        { title: "邮箱", dataIndex: "email", key: "email", width: 240 },
        { title: "出生日期", dataIndex: "birthDate", key: "birthDate" },
        { title: "性别", dataIndex: "sex", key: "sex" },
        {
            title: "年龄",
            dataIndex: "age",
            key: "age",
            // 服务端排序：后端按出生日期反向换算（年龄升序 = 生日降序）
            sorter: true,
        },
        { title: "星座", dataIndex: "constellation", key: "constellation" },
        {
            title: "注册时间",
            dataIndex: "createTime",
            key: "createTime",
            // 服务端排序：后端按 create_time 排序
            sorter: true,
        },
        {
            title: "签名",
            dataIndex: "signature",
            key: "signature",
            ellipsis: true,
        },
        { title: "省/自治区", dataIndex: "province", key: "province" },
        { title: "市", dataIndex: "city", key: "city" },
        { title: "县/区", dataIndex: "counties", key: "counties" },
        {
            title: "详细地址",
            dataIndex: "address",
            key: "address",
            ellipsis: true,
        },
        { title: "学历", dataIndex: "education", key: "education" },
        { title: "院校", dataIndex: "school", key: "school" },
        { title: "专业", dataIndex: "major", key: "major" },
        {
            title: "操作",
            key: "operation",
            fixed: "right",
            width: 320,
            render: (_, record) => (
                <ActionComponent
                    record={record}
                    handleOpenModal={handleOpenModal}
                    setCheckRole={setCheckRole}
                    onToggleLogin={onToggleLogin}
                />
            ),
        },
    ])

    return (
        <>
            <Card style={{ marginBottom: "16px" }}>
                <TheSearch
                    onSearchUserInput={onSearchUserInput}
                    onResetUserInput={onResetUserInput}
                ></TheSearch>
            </Card>
            <Card
                style={{ flex: 1 }}
                bordered={false}
                title={
                    <Space wrap>
                        <Button type="primary" onClick={exportUserInfoExcel}>
                            导出
                        </Button>
                        <Button
                            type="primary"
                            danger
                            disabled={!selectedRowKeys.length}
                            onClick={onDeleteUser}
                        >
                            删除
                        </Button>
                    </Space>
                }
            >
                <Table
                    rowSelection={rowSelection}
                    columns={columns}
                    dataSource={userList}
                    scroll={{ y: 305, x: 3500 }}
                    size={"small"}
                    onChange={onTableChange}
                    pagination={{
                        current: page.current,
                        showSizeChanger: true,
                        defaultPageSize: page.size,
                        hideOnSinglePage: true,
                        total: page.total,
                        showQuickJumper: true,
                        showTotal: total => `总数：${total}条`,
                        onChange: onChange,
                    }}
                />
            </Card>
            <Modal
                title="权限管理"
                open={openModal}
                onOk={onSelectRole}
                onCancel={() => setOpenModal(false)}
            >
                <Checkbox.Group
                    style={{ width: "100%" }}
                    onChange={onChangeRole}
                    value={checkRole}
                >
                    <Row gutter={[5, 24]}>
                        {roleList.map(item => (
                            <Col span={10} key={item.id}>
                                <Checkbox value={item.id}>
                                    {item.label}
                                </Checkbox>
                            </Col>
                        ))}
                    </Row>
                </Checkbox.Group>
            </Modal>
        </>
    )
}
export default UserList
