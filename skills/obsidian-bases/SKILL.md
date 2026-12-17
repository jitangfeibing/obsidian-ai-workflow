---
name: obsidian-bases
description: 维护 Obsidian Bases 的过滤范围、公式、排序、分组与嵌入。
---

# 维护 .base

先查看实际字段，全局 filters 限定范围，单独视图细分。用 and 表示全部，or 表示任选，取反表达式加引号。

```yaml
filters:
  and:
    - file.inFolder("personal-system-starter")
    - file.ext == "md"
    - '!file.inFolder("personal-system-starter/91_模板")'
    - '!file.inFolder("personal-system-starter/99_迁移记录")'
    - note.is_example != true
    - note.archived != true
    - note.type == "task"
formulas:
  有日期: 'if(note.due, true, false)'
views:
  - type: table
    name: 日程
    filters:
      and:
        - formula.有日期
    order: [file.name, due, status]
    sort:
      - property: due
        direction: ASC
```

日期先判断空值再转换。按状态分组用 groupBy，卡片用 cards。视图改名时同步 .md 嵌入。解析 YAML，检查空值、模板、归档和库外记录。归档视图单独要求 archived 为 true。
