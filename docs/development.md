# 维护与构建

安装用户只需要预编译文件和 PowerShell，无需 Node/Python。

开发校验使用 Node.js 20+、Python 3.10+（PyYAML 6.0.3）与 PowerShell。Windows 原生语法与安装检查由 CI 使用 Windows PowerShell 5.1 执行。

```powershell
python -m pip install -r tests/requirements.txt
python scripts/build.py
node plugins/personal-project-pages/test.js
node plugins/personal-project-pages/home-test.js
node plugins/personal-project-pages/project-test.js
node plugins/personal-project-pages/study-test.js
node --test plugins/personal-project-pages/learning-test.js
node --test tests/system-logic.test.js tests/system-ui.test.js tests/system-workflow.test.js tests/capture-panel.test.js
.\tests\Test-ScriptSyntax.ps1
.\tests\Test-SystemInstall.ps1
.\tests\Test-ClientOptions.ps1
.\backup\tests\Backup.Tests.ps1 -WorkPath (Join-Path $env:TEMP ("ob-backup-test-" + [guid]::NewGuid().ToString("N")))
.\backup\tests\TaskDefinition.Tests.ps1
python scripts/verify-repo.py
```

`plugins/personal-project-pages/src` 是首页、项目、分类和学习实现；`plugins/personal-system-tools/src` 是计时、甘特图与回顾。编译产物位于各自 `plugin/`。安装模板在 `vault-template/`；release.json 是带 SHA-256 的安装白名单。

修改源文件后重新构建，确认编译产物与哈希一起提交。安装器不会读取用户库生成发布清单，也不会把插件 data.json 或运行凭证收进源码。

测试使用 tests/yaml-codec.js 通过临时文件与 Python 交换 YAML，完成后清理。受限环境若禁止 Node 测试进程管道，可用 Node 24 的 `node --test --test-isolation=none tests/*.test.js`，学习测试也可直接执行 `node plugins/personal-project-pages/learning-test.js`。

安装与备份写入会先尝试标准原子替换。Windows 拒绝合并元数据时，仅在新旧文件的安全描述符匹配且未生成旧副本时重试，保留原子替换。

## 重绘 GitHub 展示图

在仓库根目录使用 Node.js 22.4+ 和已安装的 Chrome 或 Edge，无需安装 npm 包。推荐在具备 Microsoft YaHei UI 与 Cascadia Code 的 Windows 上运行。

```powershell
node scripts/generate-showcase.mjs
```

脚本使用临时浏览器配置和本机 CDP，自动查找浏览器，也可用环境变量 `SHOWCASE_BROWSER` 指定可执行文件。横幅内嵌在 HTML 中，页面尺寸为 1280 × 750，透明边距 28 px，输出到 `docs/assets/showcase/`。

如果运行环境限制浏览器子进程，执行 `node scripts/generate-showcase.mjs --html-only`。将输出的临时 `render.js` 路径作为 Playwright MCP 的 `browser_run_code_unsafe` 的 `filename` 参数。运行前可以检查同目录的七个独立 HTML。临时脚本含本机路径，请勿提交。此路径使用 Playwright 的 `omitBackground: true`，与 CDP 路径共用模板和布局检查。

重绘后在深浅两种背景上检查边距、阴影和文字，运行 `python scripts/verify-repo.py` 核对引用和 PNG 格式。展示图不进入安装清单。
