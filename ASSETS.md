# 数字绍大 · 程序与素材的使用范围

公开预览版由 **caoln** 整理和发布，联系邮箱为 **cln001x@163.com**。这是个人制作的非官方校园漫游。作者标记和发行签名标识这一版的来源，不改变第三方的著作权、署名或授权条件。

## 程序

本项目原创的游戏程序、启动和校验工具以 [GNU GPL 第 3 版](LICENSE)（GPL-3.0-only）提供。可使用、阅读和修改。分发时依照许可提供相应源代码，保留适用的版权和许可声明，标明变更。游戏没有联网授权要求，签名验证不影响运行或修改。

下列程序或适配部分保留上游许可。

| 来源 | 仓库内对应文件和调整 |
| --- | --- |
| [Three.js r174](https://github.com/mrdoob/three.js/tree/r174)，[MIT 声明](THREE-LICENSE.txt) | three.core.js、three.module.js、Water.js、GLTFLoader.js、GLTFExporter.js、RGBELoader.js、BufferGeometryUtils.js 以及 vendor 中相关加载器。适配本地导入、反射与光照。 |
| [CUHK Campus 3D](https://github.com/PeterZh6/cuhk-campus-3d)，[MIT 声明](CUHK-LICENSE.txt) | weather.js、lamps.js 适配天气粒子和灯位，未使用其校园数据。 |
| [meshoptimizer](https://github.com/zeux/meshoptimizer)、Basis Universal、ktx-parse、zstddec、Zstandard | [解码器及库许可](vendor/CREDITS.txt)与 [meshoptimizer 声明](vendor/meshoptimizer-LICENSE.md)。保留适用的 MIT、Apache-2.0 和 BSD 条款。 |
| Noto Sans SC、Ma Shan Zheng | 场景题字用字形的[字体声明](vendor/NOTICE-rock.txt)。 |

## 地图和空间数据

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[校园地图](map.json)和[外围数据](background.json)中的 OSM 派生道路、水系及边界已投影、裁切、简化与调整。这些派生数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。
- 部分建筑轮廓参考 Li, Zhuohong 等的 [SinoBF-1 V1.0](https://doi.org/10.5281/zenodo.17844789)，做了投影、裁剪、方向和尺寸修正。原始数据及其相应修改遵循 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。**该部分仅限非商业用途**。
- Contains modified Copernicus Sentinel data (2026). 水体及植被分布参考 Sentinel-2。地形重采样自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)。SRTM data courtesy of the U.S. Geological Survey.
- 建筑体量、走廊、房间用途和内部布局含推定。游戏内导航仅供虚拟游览。校名、校徽和第三方标识各归相应权利人，学校未参与本项目的发布或背书。

## 角色、模型与环境

本仓库包含运行所需的模型、贴图、游戏内生成的图片和讲堂放映副本。项目原创美术、渲染画面与视听作品随游戏提供，供下载和非商业体验，其他使用请联系作者。它们与上述地图数据有各自的权利范围，程序的 GPL 许可不自动延伸至这些独立资源。第三方原有的许可不因本声明受到限制。

- 柳青、林杉和校园人群使用 [MakeHuman / MPFB](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md) 的 CC0 数据、[系统素材](https://download.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)、[Mint](https://mint.gg/) 的 Asian Man 和 Asian Woman、[Tevy](https://tevy.dev/models) 的动作。进行了骨骼、服装、贴图、动画和分级精度适配。公开版使用虚构角色。
- 云雀 SX-01、霜星、五款冰雪装备、木舟和专用效果由项目制作。部分树木、天空和材质来自 [Poly Haven](https://polyhaven.com/license)，做过简化、分层或贴图转换。选用的第三方素材按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 使用。
- 环境音源为 CC0 素材，已选段、编辑、混音和转码。脚步声与讲堂游戏影片配乐《入画》由 Sound 生成。具体作者、链接、程序及字体声明见 [制作与来源](credits.html)，也可在游戏内打开 **U → 制作与授权**。

## 原版核对

本版的来源标记为 `caoln` 和 `cln001x@163.com`。项目源码和模型包含版本署名，部分自制建筑含几何指纹。校验清单中的发行人标记用于登记打包来源，不代替每项素材自己的作者署名。修改副本后保留原有声明，并写明自己的变更。请勿将修改版当作本仓库的原版发行。
