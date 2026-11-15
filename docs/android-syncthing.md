# Windows 与安卓同步 Obsidian

Syncthing 在电脑和手机各保留一份笔记。同步时两端的 Syncthing 都要运行。手机离线时仍可读写已同步的笔记，下次连接后会补同步。

文件同步可在 Obsidian 关闭时后台运行。ChatGPT 通过 MCP 访问笔记时，Windows 上的目标 Obsidian 库及隧道仍要在线。

## 1. 安装

- Windows 从 [Syncthing 官方发布页](https://github.com/syncthing/syncthing/releases/latest) 下载对应架构的压缩包，解压并启动 `syncthing.exe`。用电脑打开本机管理界面 `http://127.0.0.1:8384/`。自定义过地址时以启动日志为准。
- 安卓安装 [Obsidian](https://obsidian.md/download) 和 [Syncthing-Fork](https://github.com/researchxxl/syncthing-android/releases/latest)。常见安卓手机用 `arm64-v8a`，拿不准可选不带架构后缀的通用 APK。按 App 提示授予所选目录的读写权限。
- 首次配对让两台设备连同一局域网，例如电脑接网线、手机连同一路由器的 Wi-Fi。电脑保持开机且未睡眠。两边已有不同内容时，先各自备份。

## 2. 配对并共享笔记库

1. 在任一端显示设备 ID 二维码，让另一端扫描，然后在被添加的一端接受设备邀请。也可以互相手动添加各自的设备 ID。
2. 在电脑端 Syncthing 点「添加文件夹」，路径填实际 Obsidian 库根，例如 `E:\Notes\MyVault`。文件夹 ID 可设为 `obsidian-personal-vault`，已有同步文件夹时沿用现有 ID。先设置下方忽略规则，再到「共享」勾选手机。
3. 手机收到文件夹邀请后，选择内部存储的空目录，例如 `Documents/Obsidian/MyVault`。没有邀请时，可手动添加，**文件夹 ID 必须与电脑端完全一致**，名称可自行填写，并在「设备」里选中电脑。两台受信任的个人设备可选择「发送和接收」。
4. 两端都显示「已同步」后，在手机 Obsidian 选择「打开文件夹作为库」，打开刚才同步到的目录。

设备 ID 用于配对设备，文件夹 ID 用于配对目录。两端的显示名称和实际路径可以不同。[Syncthing 配对教程](https://docs.syncthing.net/intro/getting-started.html)

### 忽略本机设置

各设备分别在库根维护 `.stignore`，已有规则时合并。也可在本机 Web GUI 的文件夹「忽略模式」录入。手机可从 Syncthing-Fork 菜单打开 Web GUI。若手机只能先保存文件夹再编辑规则，可以先暂停该文件夹，设好后再恢复。

```text
/.obsidian
/.git
/.trash
/.stversions
*.lnk
```

忽略 `.obsidian` 可以让 MCP 插件密钥、插件配置和桌面布局留在本机。手机端按需单独启用 Bases 等核心功能。附件和 Markdown 笔记仍可同步。备份存放在共享目录之外。[忽略规则说明](https://docs.syncthing.net/users/ignoring.html)

## 3. 后台运行与验收

- **Windows 登录自启**。在任务计划程序创建当前用户登录时触发的任务，程序填自己的 `syncthing.exe` 路径，参数用 `--no-console --no-browser`，取消「运行时间超过指定时长就停止」。使用同一 Windows 用户和相同配置目录启动。重新登录后用本机 GUI 核对原来的设备 ID 和共享文件夹。[Windows 自动启动说明](https://docs.syncthing.net/users/autostart.html#windows)
- **手机按需同步**。「睡眠」表示 App 当前未运行同步，在「状态」页查看原因。需要时点「强制启动」，等显示「已同步」后点「强制停止」。要恢复 Wi-Fi、充电或定时规则时，选「遵循运行条件」。[运行条件与耗电说明](https://github.com/researchxxl/syncthing-android/blob/main/wiki/Info-on-battery-optimization-and-settings-affecting-battery-usage.md)
- **验收双向同步**。确认设备已连接、对应库已同步。先在电脑的独立测试目录写一条笔记，手机打开核对。再在手机给同一篇测试笔记追加一行，等同步后回到电脑核对。双向同步也会传播删除，可以分别配置版本控制，并继续做独立备份。[Syncthing 版本控制](https://docs.syncthing.net/users/versioning.html)

## 4. 排查连接

| 现象 | 检查 |
| --- | --- |
| 没有文件夹邀请 | 确认电脑在文件夹「共享」里选了手机。需要时用电脑端的文件夹 ID 手动添加。 |
| 手机显示「睡眠」 | 打开「状态」检查运行条件，需要时点「强制启动」。 |
| 创建文件夹后无法保存 | 用系统选择器选中空目录并授予读写权限。也可以用手机端 Web GUI 添加。 |
| 一连就断，进度不动 | 手机上打开日志，右上角选择「查看 Syncthing 日志」。若连局域网握手都失败，再检查 Wi-Fi、VPN 局域网分流和防火墙。 |

### 握手成功后报 `remote device missing in cluster config`

实测这条错误来自电脑端共享文件夹配置。电脑和手机已经建立安全连接，但电脑自身的文件夹设备条目误带了加密密码，手机在交换共享配置时退出。

若同样使用两个可信设备的普通双向共享，并确认密码是误设的，可先备份配置，再通过本机 Syncthing REST API 的 `GET /rest/config/folders/<文件夹ID>` 检查完整文件夹配置。找到 `devices` 中 **电脑自己的设备 ID** 对应的条目，把误设的 `encryptionPassword` 设为空字符串，再 `PUT` 回同一端点。保留路径、其他设备和配置。实际使用「接收加密」时应保留其配置。管理 API Key、API 响应和配置文件留在本机。

修正后重新确认设备持续在线、进度达到 100%，且手机 Obsidian 能打开笔记。[Syncthing 配置 API](https://docs.syncthing.net/rest/config.html) · [同类问题 #10884](https://github.com/syncthing/syncthing/issues/10884)
