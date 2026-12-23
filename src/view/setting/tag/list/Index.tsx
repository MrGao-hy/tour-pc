import {
    Card,
    Space,
    Button,
    Table,
    TableProps,
    Modal,
    Form,
    Input,
    InputNumber,
    notification, Tag, Select
} from "antd"
import { useEffect, useState } from "react"
import { getTagListApi, addTagApi, updateTagApi, deleteTagApi } from "@/api"
import type { TagType } from "@/typing"

const TagList = () => {
    const [tagList, setTagList] = useState<TagType[]>([])
    const [loading, setLoading] = useState(false)
    const [openModal, setOpenModal] = useState(false)
    // 当前编辑的标签；null 表示新增
    const [editing, setEditing] = useState<TagType | null>(null)
    const [form] = Form.useForm()

    useEffect(() => {
        loadTagList()
    }, [])

    /**
     * 请求标签列表（后端按 sort_order、创建时间升序）
     * */
    const loadTagList = async () => {
        setLoading(true)
        try {
            const res = await getTagListApi()
            setTagList(res.map(item => ({ ...item, key: item.id })))
        } finally {
            setLoading(false)
        }
    }

    /**
     * 打开新增弹窗
     * */
    const onAdd = () => {
        setEditing(null)
        form.resetFields()
        setOpenModal(true)
    }

    /**
     * 打开编辑弹窗并回显
     * */
    const onEdit = (record: TagType) => {
        setEditing(record)
        form.setFieldsValue({ name: record.name, sortOrder: record.sortOrder })
        setOpenModal(true)
    }

    /**
     * 保存（新增或更新，增删改接口仅管理员可用）
     * */
    const onSave = async () => {
        const values = await form.validateFields()
        try {
            if (editing) {
                await updateTagApi(editing.id, values.name, values.sortOrder, values.color)
                notification.success({ message: "标签更新成功" })
            } else {
                await addTagApi(values.name, values.sortOrder)
                notification.success({ message: "标签新增成功" })
            }
            setOpenModal(false)
            loadTagList()
        } catch {
            notification.error({ message: "保存失败" })
        }
    }

    /**
     * 删除标签（后端级联清理用户-标签关联，需二次确认）
     * */
    const onDelete = (record: TagType) => {
        Modal.confirm({
            title: "确认删除该标签？",
            content: `删除后将同时移除所有用户与「${record.name}」的关联`,
            okText: "删除",
            okButtonProps: { danger: true },
            cancelText: "取消",
            onOk: async () => {
                try {
                    await deleteTagApi(record.id)
                    notification.success({ message: "删除成功" })
                    loadTagList()
                } catch {
                    notification.error({ message: "删除失败" })
                }
            }
        })
    }

    const columns: TableProps<TagType>["columns"] = [
        { title: "id", dataIndex: "id", key: "id", width: 210 },
        { title: "标签名称", dataIndex: "name", key: "name" },
        {
            title: "颜色",
            dataIndex: "color",
            key: "color",
            width: 100,
            render: (color: string) => <Tag color={color}>{color || "-"}</Tag>
        },
        {
            title: "排序值",
            dataIndex: "sortOrder",
            key: "sortOrder",
            width: 100
        },
        { title: "创建时间", dataIndex: "createTime", key: "createTime" },
        {
            title: "操作",
            key: "operation",
            width: 160,
            render: (_, record) => (
                <Space>
                    <Button
                        type="primary"
                        ghost
                        size={"small"}
                        onClick={() => onEdit(record)}
                    >
                        编辑
                    </Button>
                    <Button danger size={"small"} onClick={() => onDelete(record)}>
                        删除
                    </Button>
                </Space>
            )
        }
    ]

    return (
        <>
            <Card
                style={{ flex: 1 }}
                bordered={false}
                title={
                    <Button type="primary" onClick={onAdd}>
                        新增标签
                    </Button>
                }
            >
                <Table
                    loading={loading}
                    columns={columns}
                    dataSource={tagList}
                    size={"small"}
                    pagination={false}
                />
            </Card>
            <Modal
                title={editing ? "编辑标签" : "新增标签"}
                open={openModal}
                onOk={onSave}
                onCancel={() => setOpenModal(false)}
                forceRender
            >
                <Form form={form} layout={"vertical"} initialValues={{ sortOrder: 0 }}>
                    <Form.Item
                        label="标签名称"
                        name="name"
                        rules={[{ required: true, message: "请输入标签名称" }]}
                    >
                        <Input placeholder="请输入标签名称" maxLength={20} showCount />
                    </Form.Item>
                    <Form.Item label="颜色" name="color">
                        <Input placeholder="请输入标签颜色" maxLength={20} showCount />
                    </Form.Item>
                    <Form.Item label="排序值" name="sortOrder">
                        <InputNumber min={0} precision={0} style={{ width: "100%" }} />
                    </Form.Item>
                </Form>
            </Modal>
        </>
    )
}

export default TagList
