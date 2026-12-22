# Petpet 宠物表情工坊

[打开网页版](https://petpet-sticker-studio.coralwren16.chatgpt.site/)

Petpet 是一个宠物表情包制作工具的交互原型，包含微信小程序和可直接在浏览器里使用的网页版本。

## 试做一张表情

1. 点击「开始制作」，从加菲猫、橘猫、边牧小狗和牡丹鹦鹉中选一张参考照片。
2. 选择插画风、像素风、蜡笔画或扁平风。点「看原图」可以对照照片。
3. 选择姿势和心情，输入文字并拖到合适的位置。还可以更换背景颜色、选择透明背景或上传背景图片。
4. 点击「生成表情包」，下载 768 × 768 像素的 PNG。点「加入表情组」可以收集最多六张表情，生成后勾选多张即可下载 ZIP。

每个内置案例有四种画风、十种姿势和六种心情。四组形象由 AI 提前制作。自选宠物照片仅在当前设备预览，暂不支持实时生成新形象。

## 本地运行

### 浏览器预览

在项目根目录使用 Node.js 启动本地服务，无需安装其他依赖。

```sh
node preview/server.cjs
```

在浏览器打开 [本地预览](http://127.0.0.1:4177/preview/)。按 Ctrl+C 可停止服务。

### 生成离线版和部署文件

以下两个脚本只使用 Python 3 标准库。在 Windows 上可用 `py -3` 代替 `python3`。

| 命令 | 用途 |
| --- | --- |
| `python3 build_offline.py` | 生成可双击打开的独立文件 `Petpet-离线体验版.html` |
| `python3 build_web.py` | 生成静态网站目录 `dist/`，将该目录作为站点根目录即可部署 |

脚本会保留已有输出。再次生成前，请先移走或重命名上次生成的文件或目录。

### 微信开发者工具

导入包含 `project.config.json` 的项目根目录。工程使用游客 AppID，展示体验以网页版为准。正式发布需要自行配置小程序 AppID。

## 工程目录

| 目录 | 内容 |
| --- | --- |
| `preview/` | 网页界面、封面动画、配乐、图片导出与本地服务 |
| `miniprogram/pages/` | 小程序封面与表情制作页面 |
| `miniprogram/utils/` | 图集索引、画风、姿势、心情、配字和绘制逻辑 |
| `miniprogram/assets/` | 界面素材与音效 |
| `miniprogram/sample-*/` | 参考照片 |
| `miniprogram/style-*/`、`dog-*/`、`bird-*/`、`exotic-*/` | 宠物图集与小程序资源分包 |

## 第三方资源

项目附有 [JSZip 许可](preview/JSZip-LICENSE.md)、[opentype.js 许可](miniprogram/vendor/opentype-LICENSE.txt) 和 [字体许可](miniprogram/caption-font/OFL.txt)。
