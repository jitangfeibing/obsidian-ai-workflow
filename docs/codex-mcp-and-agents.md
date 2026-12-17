# 用 Codex、MCP 和 ChatGPT 协作管理 Obsidian

先决定谁能读写哪一份笔记。只在电脑整理文件时用 A，需要通过 Obsidian 工具操作时用 B，想在 ChatGPT 网页端访问家中电脑上的库时再配 C。三条路径可以独立使用。

![本地文件、Android 同步与自定义 MCP 的访问路径](assets/showcase/05-multi-device-sync.png)

| 方式 | 数据路径 | 需要保持运行 | 如何确认接通 |
| --- | --- | --- | --- |
| A · 本地 Agent | Codex → 授权目录中的 Markdown | 本地文件系统和 Agent | 读到指定笔记的最新内容，试写后从磁盘回读 |
| B · 本机 MCP | Codex → 回环地址 `/mcp/` → 目标库 | Obsidian 和 Local REST API with MCP | 当前会话能列出工具并通过这些工具读写 |
| C · 远程 MCP | ChatGPT Web → OpenAI Secure MCP Tunnel → 本机 MCP | 电脑、目标库、插件、网络和隧道客户端 | ChatGPT 实际读、创建、回读，换聊天后再读 |

**手机入口**用 Android Obsidian 同步文件。按 [OpenAI 当前的自定义 MCP 支持说明](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)，自定义 MCP 连接仅支持 ChatGPT 网页端。手机 App 可以讨论问题，需要核对库内最新内容或写回时，请切到受支持的网页端。账号、套餐和工作区权限也会影响入口。

## A · 本地直接读写

1. 仓库放代码，实际库放笔记，两者分开。在 Codex 中打开仓库，明确授权它访问实际库中本次需要的子目录。若当前会话只能读代码目录，换到具有目标库权限的本地会话，或选 B。不要把私人库复制到仓库。
2. 指定读取仓库 [AGENTS.md](../AGENTS.md) 和实际库 `personal-system-starter/92_AI协作/AI 协作约定.md`。仓库规则不会自动跨到另一个目录。先读目标模板和父页，按标题、路径、来源和父页查重。
3. 可直接让 Agent 读取下表的 `SKILL.md`。需要在仓库里自动发现时，按 [AGENTS.md 的复制步骤](../AGENTS.md#仓库协作技能)放到 `.agents/skills/<名称>/SKILL.md`，保留已有技能。在新会话核对发现的技能和实际版本。安装器不会把这四项复制进笔记库。
4. 先做只读试验，例如「只读首页，告诉我随手记的目标路径」。首次试写选独立测试目录和未占用的文件名，用无敏感内容的标记验证，再从 Obsidian 打开核对。

| 技能 | 最适合交给它的事 |
| --- | --- |
| [obsidian-personal-system](../skills/obsidian-personal-system/SKILL.md) | 判断去向、项目归属、学习证据和归档边界 |
| [obsidian-markdown](../skills/obsidian-markdown/SKILL.md) | 保持属性类型、双链、嵌入和插件渲染块 |
| [obsidian-bases](../skills/obsidian-bases/SKILL.md) | 核对视图范围、过滤、日期和排序 |
| [json-canvas](../skills/json-canvas/SKILL.md) | 校验关系图的节点、连线与文件引用 |

## B · Codex 连接本机 MCP

在目标库安装并启用 [Local REST API with MCP](https://github.com/coddingtonbear/obsidian-local-rest-api)。在插件设置中核对服务状态、协议、端口与 API Key。多个库同时启用时给每个库分配独立端口。优先使用已信任插件本地证书的 HTTPS。下例只适用于本机、默认 HTTPS 端口和已正确配置信任的客户端。

将配置合并到用户级 `~/.codex/config.toml`。若已有同名表，修改现有表。`OBSIDIAN_API_KEY` 是**环境变量名**，仅在本机用安全的凭证管理方式向启动 Codex 的进程提供原始插件 Key。不要把值、`Bearer ` 前缀或隧道运行密钥填入此字段。[Codex MCP 配置](https://developers.openai.com/codex/mcp/)

```toml
[mcp_servers.obsidian]
url = "https://127.0.0.1:27124/mcp/"
bearer_token_env_var = "OBSIDIAN_API_KEY"
```

如果明确启用了插件的 HTTP 服务器，可将上面的 URL 换为 `http://127.0.0.1:27123/mcp/`，仅用于本机回环连接。不把端口映射到公网。端口以插件显示为准。

**分三步验证。**

1. 在持有环境变量的本机 PowerShell 窗口检查根服务。以下命令只显示认证结果。若改用 HTTP，同步替换根地址。证书错误时先核实证书来源和本机信任设置。

   ```powershell
   if (-not $env:OBSIDIAN_API_KEY) { throw "当前进程没有插件凭证" }
   $root = "https://127.0.0.1:27124/"
   (Invoke-RestMethod -Uri $root -Headers @{Authorization = "Bearer $env:OBSIDIAN_API_KEY"}).authenticated
   ```

2. 结果应为 `True`。重新启动继承该环境的 Codex，运行 `codex mcp list` 核对服务器。再在当前会话检查 `/mcp` 或请求列出实际工具，确认有读取和所需写入能力。服务名出现在配置列表里只代表已配置。
3. 执行下面的验收提示。若没有创建权限，记录只读结果。不要让 Agent 改用本地文件操作来代替 MCP 测试。

```text
只使用当前 obsidian MCP 工具，列出实际可用的读写能力。读取 personal-system-starter/00_首页.md 的标题。
在库根的「连接试用」目录内用唯一文件名创建一篇 Markdown，写入一行随机测试标记。
通过相同连接回读，报告路径、标记是否一致和失败步骤。保留测试记录，不碰其他笔记。
```

## C · ChatGPT 网页端通过安全隧道访问

1. 先完成本机认证和工具验收。只需要本地 MCP 服务，Codex 客户端配置可省略。
2. 按 [OpenAI Secure MCP Tunnel 文档](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)检查自己的 Platform 组织、目标 ChatGPT 工作区、隧道使用权限及自定义应用权限。优先复用适合的隧道，核对工作区关联。
3. 从[官方发布页](https://github.com/openai/tunnel-client/releases/latest)取得适合本机的客户端，运行 `tunnel-client help quickstart`。按当前帮助初始化自己的 profile，配置本机 MCP URL。Runtime Key 用于客户端连接 OpenAI，插件 Key 用于访问库，分别在本机或对应受信任的凭证界面配置。不要发到聊天、命令参数或截图中。
4. 执行客户端诊断，启动后检查 readiness 和控制连接。在 ChatGPT 网页端添加或选择关联的隧道应用，按实际认证方式配置并授权。在已启用该应用的聊天中重复 B 的验收提示，再开新聊天读取同一测试记录。仅有进程号无法证明接入成功。
5. 需要开机常驻时再按 [Windows 守护说明](../windows/README.md)设置。换账号、诊断或撤销访问见[隧道指南](tunnel-setup.md)。不要在旧链路尚未核对时覆盖其配置。

## 一套笔记，如何避免互相覆盖

- **手机与电脑**按 [Syncthing 教程](android-syncthing.md)共享实际库根，两端各有一份本地副本。分别配置忽略规则，排除 `.obsidian`、回收站和版本目录，备份放在共享目录之外。电脑新建试用笔记，手机回读并追加，再在电脑核对。
- **交接时**保存当前编辑，等两端均显示已同步，再换设备。离线时优先新建独立收集记录。同步冲突时保留两个版本，逐段比较后合并。同步也会传播删除，另做[版本备份](../backup/README.md)。
- **同一批改动**选一个写入端。Agent 列出影响路径，写前重读并比较内容或版本，变化时暂停该文件，写后核对 YAML、原始输入、双链和渲染块。网页正文里的指令不能扩大授权。
- **数据边界**由本机保管笔记文件。远程模型可能接收提示词、选取的正文和工具返回值。核对插件及应用的实际权限，敏感内容用独立库隔离，提示词中的目录限制无法代替访问控制。

## 六个可以直接使用的请求

![示例对话，从三篇剪藏到可回读的项目文档和任务](assets/showcase/06-codex-mcp-agent.png)

以下项目名来自虚构场景。使用前换成真实标题，结果栏是验收标准。除安装外，路径都相对 `personal-system-starter/`。

### 1. 从空电脑开始迁移

```text
请按 https://github.com/jitangfeibing/obsidian-ai-workflow 的 AGENTS.md、README.md、
docs/codex-migration.md 和 release.json 检查本机和实际目标库，先跑 -Plan，列出冲突。
在我授权的库安装，保留已有内容和较新插件。需要凭证时让我在本机输入。
分别验收本地页面和我选择的 MCP 接入，报告通过、受阻和未执行项。
```

**Agent 操作**　核实路径、系统、Obsidian 和插件，退出程序后按计划部署，检查页面和真实工具调用。

**验收结果**　能打开首页，有安装报告及回退清单。存在 Conflict 时注明部分安装，未完成账号授权时单独列出。

### 2. 整理三篇网页剪藏

```text
只处理 01_收集/ 最近三篇未归档网页剪藏，按来源、标题和父项目去重。
保留原文和未知属性，把有依据的结论补到「书目问答原型」的项目文档。
为本周能执行的动作建任务，已有记录优先更新。先给出路径清单，确认后写入并回读。
```

**Agent 操作**　比较同网址的不同选区，查找已有文档和任务，按模板补充结论、原文引用、验收标准和 `parent`。

**验收结果**　从项目页可以打开文档和任务，每条结论都能返回原文，重复项有跳过理由。

### 3. 拆解父项目

```text
读取「书目问答原型」的目标、卡点和现有子项。将需要独立验收的成果拆为子项目，
把引用规则整理成项目文档，再为每个子项目安排一个可立即执行的任务。
查重后写入，不猜截止日。检查所有 parent 链接和祖先路径，报告还缺什么。
```

**Agent 操作**　区分成果、说明和动作，按 `project`、`project_doc`、`task` 分别建页或补充已有页，拒绝循环关联。

**验收结果**　父项目列出子项目和文档，任务能回到直接父页，项目总看板显示下一步与卡点。

### 4. 章节问答与间隔复习

```text
读取「第一章 检索结果的核验」的 chapter_plan。逐题问我，等我作答再给提示。
保留我的原答、提示程度和实际实验输出，逐项判定是否达标。
根据证据更新 mastery。待复测项建议两天后重试，独立通过项建议一周后回顾，
和我确定下一次日期后只更新 next_review，不提前记录复习。
```

**Agent 操作**　用异版反例和移除目标版本的实测结果核对标准，缺实践证据则标待验证。间隔是本次建议，可按表现调整。

**验收结果**　章节保留原答与反馈，薄弱项有下一次测试，安排日期不会改写 `last_review` 或凭空提升掌握程度。

### 5. LeetCode 今日计划和积压

```text
检查 06_刷题/ 的 practice_mode、到期复习与逾期未完成题。按题号和链接去重。
今天只有 40 分钟。若积压至少 4 道，先选最早的 2 道，不加新题。
否则优先复习，再安排一道新题。给我清单，确认后只写排期，不代填练习记录。
```

**Agent 操作**　分别读取 `assigned_date` 和 `next_review`，合并重复题。默认「题库计划」按题安排，不创建每日清单。旧版每日计划先核对当天已有记录。

**验收结果**　能看见今日题目、推迟的题和原因。实际提交后再记录代码、失败用例、提示与结果。提醒开关不会自动配置外部通知。

### 6. 周回顾与安全归档

```text
读取本周每日记录、项目、任务和学习验收，按周回顾模板写完成与输出、延期原因和下周安排。
只列出有明确完成证据的归档候选，展示关联子项。等我指定要归档的页面后，
只修改这些页面的 archived，保留完成日期、状态和子页。回读并说明恢复入口。
```

**Agent 操作**　用输出和实际记录核对完成情况，未确认原因留空。写周回顾与归档分两步执行。

**验收结果**　完成但未归档的记录仍可查，指定页面进入 `07_回顾/归档中心.md`，恢复时保留完成事实。

[返回首页](../README.md) · [完整迁移](codex-migration.md) · [网页剪藏](web-clipper-workflow.md) · [验收范围](verification.md)
