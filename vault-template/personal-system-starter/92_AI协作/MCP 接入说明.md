---
type: guide
archived: false
---

# MCP 接入说明

连接尚待你自己的环境配置与验收。安装 Local REST API with MCP，在本机设置 API Key，确认本地服务可用；随后配置自己的 OpenAI Secure MCP Tunnel 和 ChatGPT 自定义 MCP 连接。

本仓库不包含密钥、隧道 ID 或已授权的 ChatGPT 连接。先验证实际读取，再新建独立测试记录并回读。详细设置见 GitHub README 与 docs/codex-migration.md。

## 分步验收

1. 先在本机确认服务、认证和目标库。只记录结果，不粘贴请求头或凭证。
2. 在当前聊天确认实际可用的工具，用一篇获准读取的笔记核对标题与内容。
3. 获得写入授权后，在收集箱创建一条无敏感内容的测试记录，按返回路径回读。写入超时时先查重，避免重复创建。
4. 更换账号或工作区后重新检查连接。无法访问时说明失败的环节，不推断已保存。
