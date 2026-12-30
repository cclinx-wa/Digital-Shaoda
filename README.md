# 数字绍大

**河西 · 河东 · 南山**　|　[下载开源预览版](https://github.com/cclinx-wa/Digital-Shaoda/releases/tag/v0.3.0-preview.1)　|　[源码 ZIP](https://github.com/cclinx-wa/Digital-Shaoda/archive/refs/heads/main.zip)　|　[素材与授权](ASSETS.md)

从绍兴大学河西正门走进校园，去树人湖畔读一会儿书，在水岸廊桥找一艘木舟，或从云雀的驾驶舱俯看三个校区。**数字绍大**是由 **caoln** 制作的非官方三维校园漫游项目，使用原生 JavaScript 模块、Three.js 和 WebGL 2。

![数字绍大公开版实机画面，柳青站在河西正门前](docs/campus.jpg)

> 本版为第三阶段的开源预览，仍有已知问题。建筑与室内布局含推定，导航路线仅供游戏使用。建议在带独立显卡的电脑上先试用。地图和美术资源有独立条款，其中部分数据仅限非商业用途。

## 在本机运行

需要 Python 3.9 或更新版本，以及开启硬件加速、支持 WebGL 2 的现代浏览器。首次下载约半 GB，解压后请保留原目录结构。运行游戏无需 npm、外部账号或付费服务。

1. 点击上方的 **源码 ZIP** 并完整解压，或使用下方的 Git 命令。
2. Windows 双击 **play.cmd**。macOS 和 Linux 在项目目录执行 `python3 -I -B play.py`。
3. 等待浏览器打开 [本机校园](http://127.0.0.1:19436/)。点击画面后用鼠标转头，按 **W A S D** 移动。结束时关闭游戏页，在启动终端按 **Ctrl+C**。

```sh
git clone --depth 1 https://github.com/cclinx-wa/Digital-Shaoda.git
cd Digital-Shaoda
python3 -I -B play.py
```

请通过本机 HTTP 服务打开，直接双击 HTML 无法正常加载模块。启动器只绑定本机回环地址。若端口被占用，可以用 `python3 -I -B play.py --port 19438` 选择其他端口。更换端口、浏览器或配置文件会进入独立的本地存档。

## 第一次去哪里

| 体验 | 操作 |
| --- | --- |
| 正门与树人湖 | **M** 搜索地标。面向空座位按 **E** 坐下，**R** 看书或收书，**E** 起身。看台上可按 **A / D** 沿排换位。 |
| 树人湖低岸 | **E** 下水，**WASD** 游动，深水按 **C / Ctrl** 下潜，空格上浮。游至合适的低岸按 **E** 上岸。 |
| 水岸廊桥东北侧 | 见到水院木舟按 **E** 登船，**W / S** 前后划，**A / D** 转向，**C** 停船，**E** 离船。 |
| 树人湖东南岸 | 走近蓝花楹，**E** 抓树，**W / S** 上下，**A / D** 绕树，看到主枝提示后按 **E**。 |
| 教学楼与校园生活 | **O** 室内导览，**K** 换角色，**B** 骑车，**V** 切换视角，**P** 摄影，**T** 天气，**N** 昼夜。 |
| 空中漫游 | 步行时 **G** 自由飞行。**Y** 进入云雀相关操作，**F** 登离机，**L** 返场，驾驶改键见 **U** 菜单。 |
| 冰雪装备 | **I** 选择。**1–5** 依次为霜隼、流雪、雪岚、极光和寒光。**左键 / X** 释放，**R** 补能，**0** 收起。**J** 取放原霜星。 |
| 恢复场景 | **U → 校园互动 → 恢复校园**。局部破坏只在本局生效。**Esc** 暂停或返回。 |

**公开版的游戏口令由你自己设置。** 首次使用飞机、霜星或冰雪装备时，输入两遍至少 6 位的本地口令。请使用独立的游戏口令。浏览器只保存加盐后的校验信息，当前页面仅需验证一次，刷新或重新打开后需再次验证。普通探索无需口令。这是本地游戏偏好，不能保护敏感数据。清除站点数据会同时清除进度与口令。

## 版本与开发

本仓库直接提供可编辑的运行源码和可公开的游戏资源。公开角色为柳青和林杉。开发用的私人素材、个人档案、建模母版与历史测试目录没有随游戏发布。

| 入口 | 负责的内容 |
| --- | --- |
| [main.js](main.js) · [upgrade.js](upgrade.js) | 场景初始化、时钟、交互和统一主循环 |
| [controls.js](controls.js) · [players.js](players.js) · [crowdFlow.js](crowdFlow.js) | 视角、按键、角色与校园人群 |
| [interaction.js](interaction.js) · [equipment.js](equipment.js) | 座位、水域、划船、攀爬与装备 |
| [campusPhysics.js](campusPhysics.js) · [campusDamage.js](campusDamage.js) | 碰撞、支撑、局部变化与恢复 |
| [inside.js](inside.js) · [floorPlans.js](floorPlans.js) | 室内分区、房间、门洞与楼层 |

已在桌面 Chrome 检查加载、公开角色、首次设置口令、重开验证、装备切换和霜星互斥。大场景和密集破坏可能出现卡顿。旧行政楼部分外接区域会暂时缺少楼层提示，个别座位和树木受空间限制。手机、微信环境及长时间稳定性尚未完整验证。

欢迎通过 [Issues](https://github.com/cclinx-wa/Digital-Shaoda/issues) 反馈。请写明地点、操作顺序、角色、浏览器和现象。请勿提交个人口令、存档或私人影像。

## 核对原版

发行人 **caoln**　·　**cln001x@163.com**　·　[原始仓库](https://github.com/cclinx-wa/Digital-Shaoda)

可选用 Node.js 18 或更新版本运行 `node verify.cjs`。它会离线核对 Ed25519 签名和 SHA-256 清单，报告改动、新增或缺少的文件。修改代码后出现差异是预期行为，不影响运行。也可以在可信的原版目录中运行 `node verify.cjs "另一份解压目录"`。检验陌生副本时，请使用可信来源的校验工具和公钥指纹。

本次发行的公钥指纹（SHA-256，DER SPKI）为

```text
9dcdfe4c9ca57ac2423b7618415886a179d1be0cd1fb6080cdd8b8ff5d7b55f3
```

清单和签名用于核对发行内容，源码内的两组署名可以被编辑。请用原始仓库或作者另行提供的指纹交叉确认来源。

## 许可

原创程序采用 [GNU GPL v3.0](LICENSE)。第三方代码、校园地图、模型和视听作品分别遵循[各自的许可与使用范围](ASSETS.md)。地图数据包含 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）和 Li 等的 [SinoBF-1](https://doi.org/10.5281/zenodo.17844789)（CC BY-NC 4.0）。项目与校方无隶属或背书关系。
