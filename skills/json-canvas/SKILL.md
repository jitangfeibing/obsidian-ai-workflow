---
name: json-canvas
description: 维护 Obsidian JSON Canvas 的布局、节点、文件路径和连线。
---

# 维护关系图

顶层包含 nodes 和 edges 数组，使用 UTF-8 JSON。保留原 ID 与扩展属性，新节点和边使用唯一标识。

- 每个节点填写 id、type、x、y、width、height。使用整数坐标和正尺寸。先放 group 背景再放内容，按流程分列，留出连线空间。
- text 需要 text，file 需要含扩展名的库内路径 file，可用 subpath 指向标题。link 使用 url，group 可带 label。发布画布只引用包内通用页面。
- 边的 fromNode 和 toNode 指向节点，可设 label、fromSide 与 toSide。边界可用 top、right、bottom、left。颜色用预设编号字符串或十六进制颜色。
- 解析 JSON，检查 ID 唯一、引用存在、路径无越界。移动文件后重验所有 file 节点与连线方向。
