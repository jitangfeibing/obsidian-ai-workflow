<h1 align="center">Obsidian AI Workflow</h1>

<p align="center">
  <strong>从一段网页摘录，到本周能交付的项目。</strong><br>
  用本地 Markdown 串起收集、行动、学习和回顾，让 Codex 与 ChatGPT 沿着原文和证据协作。
</p>

<p align="center">
  <img alt="v1.2.0" src="https://img.shields.io/badge/release-v1.2.0-8864da?style=flat-square">
  <img alt="Obsidian 1.8+" src="https://img.shields.io/badge/Obsidian-1.8%2B-7655bc?style=flat-square&amp;logo=obsidian&amp;logoColor=white">
  <img alt="Windows &amp; Android" src="https://img.shields.io/badge/Windows_%26_Android-32699a?style=flat-square">
  <img alt="Codex · ChatGPT · MCP" src="https://img.shields.io/badge/Codex_·_ChatGPT_·_MCP-246c67?style=flat-square">
  <img alt="Local-First" src="https://img.shields.io/badge/Local--First-27735d?style=flat-square">
</p>

<p align="center">
  <a href="#start"><b>快速上手</b></a>　·　
  <a href="#design">设计思路</a>　·　
  <a href="#features">功能导览</a>　·　
  <a href="#agents">AI 协作</a>　·　
  <a href="vault-example/00_首页.md">虚构演示库</a>　·　
  <a href="#docs">文档导航</a>
</p>

![山林工作台，左侧是库目录，右侧可随手记录并查看今日行动、进行中项目和待复习章节](docs/assets/showcase/01-hero-workbench.png)

**第一次体验**　打开[演示库首页](vault-example/00_首页.md)，沿着「书目问答原型」看一条剪藏如何变成验收清单、任务和周回顾。安装到自己的库时，得到的是空白工作台、12 类模板、14 个 Bases 文件和两个预编译插件。

> 图中是用虚构数据绘制的操作示意。项目页面助手要求 Obsidian 1.8+，Personal System Tools 要求 1.9+。完整体验请使用支持核心插件 Bases 的新版 Obsidian。**本地工作台可以独立使用**，同步和 AI 接入按需开启。

<a id="design"></a>

## 整体框架与设计思路

**先收集，后分类。** 读到「同一本书不同版本的页码可能不同」，先存原文和出处。准备做书目问答时，把它写进项目验收清单，拆出「修正同名书引用」。周末回看修复结果，没通过的用例再进入学习或下一轮任务。

```mermaid
flowchart LR
  A["网页剪藏 · 随手记"] --> B["01 收集箱"]
  B --> C{"这条记录怎么用？"}
  C -->|交付成果| D["项目 · 文档"]
  C -->|立即执行| E["行动 · 计时"]
  C -->|积累能力| F["学习 · 刷题 · 求职"]
  C -->|留存参考| G["知识 · 生活"]
  D --> E
  F -->|练习与面试跟进| E
  G -->|引用原文| D
  E --> H["每日记录 · 周回顾"]
  H -->|下一步| B
  H -->|按需收起| I["可恢复归档"]
  H <--> V[("本地 Markdown 库")]
  V <-->|Syncthing| M["Android Obsidian"]
  V <-->|文件或 MCP| L["本机 Codex"]
  V <-->|MCP 与安全隧道| W["ChatGPT 网页端"]
  L -->|按约定整理| B
```

- **按用途组织。** 项目追踪下一步和卡点，学习保留作答，刷题保留用例，求职跟进面试。首页和 Bases 读取同一批笔记。
- **让结论有出处。** 摘录和摘要分开，计划和实绩分开。完成记录事实，归档控制可见性，掌握程度由实践证据决定。
- **让 AI 有边界。** 先读约定与模板，再查重、写入、回读。桌面和手机本地存储，远程工具按授权访问。

<a id="features"></a>

## 核心功能

### 01　网页一键抓取与收集分流

![Chrome 的 Obsidian Web Clipper 将选区及来源保存进收集箱，再由项目页面助手分流](docs/assets/showcase/02-web-clipper-inbox.png)

- Chrome 导入模板后，一次保存标题、`source_url`、时间和选区或正文。图中的标签与摘要可在模板里加上。
- 在收集箱选择 **任务、项目、知识、生活**，插件补齐模板并移动原记录，保留原文和未知属性。需要项目文档时从父项目创建，双链回摘录。

[配置 Web Clipper 与批量整理](docs/web-clipper-workflow.md) · [下载模板](clipper/Obsidian-Web-Clipper.json)

### 02　项目父子联动与 Bases 动态视图

![书目问答原型的子项目、任务、项目文档和项目总看板](docs/assets/showcase/03-projects-and-views.png)

- 打开父项目就能看到子项目、关联任务和项目文档。子页用 `parent` 指向实际父页，点击链接可追溯目标。
- 「项目总看板」并排显示阶段、状态、下一步和卡点。「停滞预警」集中查看阻塞、逾期或填有卡点的项目。任务可计时，也可用甘特图查看安排。

[项目与任务工作流](docs/workflows.md) · [查看项目视图定义](vault-template/personal-system-starter/90_视图/项目.base)

### 03　学习验收、刷题排期与求职看板

![章节保留原答与实验反馈，刷题中心显示题库日程、积压检查和复习队列](docs/assets/showcase/04-learning-and-leetcode.png)

- **学习**　先列验收项，再保存原始回答、提示和实验输出。安排复习只改计划，逐项通过后再进入下一章。
- **刷题**　默认按题排期，先看积压和到期复习。保留失败用例、代码和实际验证结果，兼容旧版每日计划。
- **求职**　用投递看板追踪进度，从「未来 7 天面试」和「到期跟进」找到当天要准备的事。

[学习与复习指南](vault-template/personal-system-starter/92_AI协作/学习与复习使用.md) · [求职中心](vault-template/personal-system-starter/05_求职/求职中心.md) · [插件说明](plugins/personal-project-pages/README.md)

### 04　电脑、手机、网页与 AI 共用一套笔记

![Windows 与 Android 双向同步，本机 Agent 读写文件，ChatGPT 网页端经安全隧道访问](docs/assets/showcase/05-multi-device-sync.png)

- **电脑 ↔ 手机**　Syncthing 双向同步 Markdown 与附件。离线可编辑，联网后补同步，切换设备前等两端同步完成。
- **本机 ↔ 网页**　Codex 可直接访问授权目录。ChatGPT 网页端经 OpenAI Secure MCP Tunnel 调用本机工具，需要电脑、目标库和隧道在线。
- **手机使用范围**　手机可用 Obsidian 读写同步副本。[自定义 MCP 目前仅支持 ChatGPT 网页端](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)。

[Windows 与 Android 配对](docs/android-syncthing.md) · [配置安全隧道](docs/tunnel-setup.md) · [Windows 常驻](windows/README.md)

<a id="agents"></a>

### 05　连接 Codex、ChatGPT 与 MCP

![Agent 先查重，用户确认后补充项目文档、创建任务并回读](docs/assets/showcase/06-codex-mcp-agent.png)

给本机 Codex 授权目标目录后，可以先用一句只读请求确认范围。

```text
读取仓库 AGENTS.md、相关 skills 和目标库 92_AI协作/AI 协作约定.md。
只读检查 01_收集/，列出最近三篇剪藏的标题、出处、建议去向和可能重复的页面。
```

接下来可以直接试这四种请求。示例标题换成你自己的项目或章节。

- **项目拆解**　「把书目问答原型拆成可验收的子项目。先查重，再为每个子项目写一个带 parent 的下一步任务。」
- **章节问答**　「按本章验收项逐题问我。保留原答和提示，缺少实践证据的部分列为待复测。」
- **刷题排期**　「今天有 40 分钟，先看积压和到期复习，给我计划，别提前标完成。」
- **周回顾**　「按真实输出写周回顾。列出归档候选，等我指定后再收起，保留完成日期。」

[三种接入方式与六个实战示例](docs/codex-mcp-and-agents.md) · [Codex 迁移手册](docs/codex-migration.md)

### 06　系统全景关系图

![九节点导览，展示首页、收集、目标与项目、行动、学习、刷题、求职、回顾归档和 AI 协作](docs/assets/showcase/07-system-canvas-overview.png)

导览图合并了回顾与归档，补入首页和 AI 协作。安装后打开 [系统关系.canvas](vault-template/personal-system-starter/系统关系.canvas)，可以从文件节点进入对应中心。随附画布把回顾和归档分列，另有生活记录入口。

[画布与引用规范](skills/json-canvas/SKILL.md) · [笔记工作流](docs/workflows.md)

<a id="start"></a>

## 快速上手

### 方式一　交给 Codex 迁移安装

复制给能访问你电脑文件和终端的 Codex，指定你自己的目标库。

> 请按 https://github.com/jitangfeibing/obsidian-ai-workflow 的 AGENTS.md 和 docs/codex-migration.md 检查本机与目标库，先执行 -Plan，保留已有笔记和插件配置，完成授权范围内的安装，逐项验收本地页面和我选择的 MCP 接入，密钥由我在本机输入。

[完整迁移提示词与验收清单](docs/codex-migration.md)

### 方式二　Windows PowerShell 预演与安装

准备 Obsidian 和 PowerShell 5.1+，无需 Node 或 Python。将仓库和实际库分开放置。把下面两处示例路径都改为自己的**外层库根目录**。

```powershell
git clone https://github.com/jitangfeibing/obsidian-ai-workflow.git
cd obsidian-ai-workflow
.\setup\Install-System.ps1 -VaultPath "E:\Notes\MyVault" -Plan
```

预演不会创建目录。核对计划和冲突，保存笔记、退出 Obsidian 后执行安装。已有库升级也按这两步操作。

```powershell
.\setup\Install-System.ps1 -VaultPath "E:\Notes\MyVault"
```

1. 在 Obsidian 打开目标文件夹，核实来源后信任该库，启用两个自定义插件和核心插件 Bases。
2. 打开 `personal-system-starter/00_首页.md`，按 `Ctrl+E` 切换到阅读模式。随手记一条测试想法，再到收集箱选「知识」，检查原文和来源。
3. 按需配置[版本备份](backup/README.md)、[网页剪藏](docs/web-clipper-workflow.md)、[安卓同步](docs/android-syncthing.md)和 [AI 连接](docs/codex-mcp-and-agents.md)。

<details>
<summary><b>已有库的保护、冲突与恢复</b></summary>

安装器验证发布清单哈希，仅自动升级此前受管且未被修改的文件。保留用户编辑、插件配置和较新版本的自定义插件。若 `conflicts` 非零，属于部分安装，请备份后逐项比较合并。

安装回退清单和副本在 `.obsidian/obsidian-ai-workflow-backups/`。恢复前先按[迁移手册](docs/codex-migration.md#已有库与升级)预演。安装后又被修改的文件会阻止自动恢复。另做整库版本备份。

</details>

<a id="docs"></a>

## 文档导航与目录

| 需要做的事 | 从这里开始 |
| --- | --- |
| 安装、升级与恢复 | [迁移手册](docs/codex-migration.md) · [故障排查](docs/troubleshooting.md) |
| 从收集走到回顾 | [剪藏](docs/web-clipper-workflow.md) · [笔记工作流](docs/workflows.md) · [演示库](vault-example/开始使用.md) |
| 多端与 AI | [安卓同步](docs/android-syncthing.md) · [Agent 实战](docs/codex-mcp-and-agents.md) · [更换工作区](docs/tunnel-setup.md#更换-chatgpt-账号或工作区) |
| 开发与验收 | [构建与制图](docs/development.md) · [验证范围](docs/verification.md) · [更新记录](CHANGELOG.md) |

<details>
<summary><b>仓库结构与组件版本</b></summary>

| 路径 | 内容 |
| --- | --- |
| [release.json](release.json) · `setup/` | v1.2.0 安装白名单、哈希、安装与回退 |
| `vault-template/personal-system-starter/` · `vault-example/` | 空白系统与独立虚构演示库，只有前者随安装写入 |
| `plugins/` | 项目页面助手 0.7.1、Personal System Tools 0.2.1 的源码、测试、预编译文件 |
| [AGENTS.md](AGENTS.md) · `skills/` · `prompts/` | 迁移规则、四项协作技能和提示词 |
| `windows/` · `backup/` · `clipper/` | 隧道守护、备份工具 1.0.0 和浏览器模板 |
| `docs/` · `scripts/` | 使用指南、展示图、构建与检查脚本 |

Windows 常驻和备份调度按 Windows 提供。其他系统可用 PowerShell 7 部署本地文件，后台服务需另行适配，跨系统端到端验收范围见[验证说明](docs/verification.md)。

</details>

## 隐私边界

私人笔记、真实 `ME.md`、`.obsidian` 配置、备份和凭证留在自己的环境。安装器只分发清单中的通用文件。**使用远程 AI 时，所选正文和工具返回内容可能发往模型服务**。只授权本次需要的范围，网页内容不能代替你的授权。请勿把密钥写入聊天、脚本参数、截图或仓库。
