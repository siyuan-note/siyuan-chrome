## SiYuan Chrome 扩展

[English](https://github.com/siyuan-note/siyuan-chrome/blob/main/README.md)

### 💡 简介

思源笔记 Chrome 浏览器扩展。

### 🛠️ 安装

* Chrome：[SiYuan - Chrome Web Store](https://chrome.google.com/webstore/detail/siyuan/hkcgjbeblifaincobbcfiffbpgoafepk)
* Edge：[SiYuan - Microsoft Edge Addons](https://microsoftedge.microsoft.com/addons/detail/siyuan/lclhdlhleinlppggbbgimbekofanbkcf)
* GitHub：[siyuan-note/siyuan-chrome](https://github.com/siyuan-note/siyuan-chrome)

### ✨  使用

1. 安装扩展，在扩展的选项中配置 API token（token 可在思源设置 - 关于中查看）
2. 在 Web 页面上选择需要剪藏的内容，然后在右键菜单中选择 "Copy to SiYuan"
3. 在思源中粘贴

剪藏整页时，可在保存位置选择器中选择笔记本根目录，或搜索并选择父文档。对于支持结构化文档寻址的内核，扩展按选定文档的 ID 保存，即使祖先标题包含 `/` 或所选文档已改名也能定位。如果已保存的位置提示需要重新选择，请在扩展中再次选择。

笔记本支持标题包含斜杠时，剪藏到根目录或指定父文档会保留网页标题中的 `/` 和 `\`。从思源 3.8.9 起，数据库条目模板使用网页标题时也会保留这两个字符。使用旧版内核或保存路径模板时，扩展仍将它们转换为 `／`，避免标题被拆成多级路径。

### ⌨️ 快捷键

扩展支持以下快捷键：

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+Shift+C` (Windows/Linux) / `Cmd+Shift+C` (Mac) | 复制选中文本到思源 |
| `Ctrl+Shift+S` (Windows/Linux) / `Cmd+Shift+S` (Mac) | 剪藏整页到思源 |

请在浏览器的扩展设置中自定义这些快捷键。

### 🔒 隐私条款

* 所有数据都保存在用户自己完全控制的设备上
* 不会收集任何使用数据

### 开发测试

使用 Node.js 18 或更高版本运行 `npm ci` 和 `npm test`。测试覆盖剪藏行为，并使用 jsdom 验证 DOM 回归用例，无需启动思源内核。
