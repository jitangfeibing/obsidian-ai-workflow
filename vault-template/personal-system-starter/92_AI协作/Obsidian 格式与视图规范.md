---
type: guide
archived: false
---

# Obsidian 格式与视图规范

## 笔记

先读取实际模板。保留 YAML 布尔值和日期类型，列表使用数组。parent 放一个带引号的父页双链，related 可放多条。移动笔记后检查反向链接与嵌入。保留原有插件代码块。

## Bases

查询限定在 personal-system-starter 内，排除模板、迁移记录和示例。按 type 区分业务记录，默认排除归档，归档中心只查 archived 为真的记录。日期比较前排除空值。视图改名时同步页面中的文件名和 # 后的视图名。

## Canvas

节点使用唯一标识，文件节点使用含扩展名的库内路径。连线两端必须存在。检查 [[personal-system-starter/系统关系.canvas|模块关系]] 中的节点能否打开，分享时去掉私人文件、外部链接和附件。
