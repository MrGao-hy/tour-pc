import { ManOutlined, WomanOutlined } from "@ant-design/icons";
import { Space } from "antd";
import React from "react";

interface SexMetaType {
  icon: React.ReactElement;
  label: string;
  color: string;
}

/** 性别展示映射：0 女，1 男（兼容数字与字符串，其余值按未知处理） */
const SEX_MAP: Record<string, SexMetaType> = {
  "0": { icon: <WomanOutlined />, color: "#eb2f96" },
  "1": { icon: <ManOutlined />, color: "#1677ff" }
};

/**
 * 性别图标（0 女 / 1 男），用户列表与详情共用；空值或未知值展示 "-"
 * */
const TheSexIcon = ({ sex }: { sex?: string | number }) => {
  const meta =
    sex === undefined || sex === null || sex === ""
      ? undefined
      : SEX_MAP[String(sex)];
  if (!meta) return <>-</>;
  return (
    <Space size={4}>
      <span style={ { color: meta.color } }>{ meta.icon }</span>
    </Space>
  );
};

export default TheSexIcon;
