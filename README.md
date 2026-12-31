# 像素游戏厅

**[打开游戏大厅](https://lixiang90.github.io/games/)**

点击游戏封面即可进入。也可以用方向键选择，按 Enter 确认。

| 游戏 | 玩法 | 源码 |
| --- | --- | --- |
| [星骰归途](https://lixiang90.github.io/games/astral-dice/) | 化身星行者岚，掷骰探索异星地表，挑战怪兽，在重生中变强。 | [astral-dice](./astral-dice/) |
| [矿流工坊](https://lixiang90.github.io/games/oreflow/) | 探索矿区，规划自动化产线，从炼铁走向卫星制造。 | [oreflow](./oreflow/) |
| [废品山车神](https://lixiang90.github.io/games/scrap-rush/) | 拼装废品赛车，挑战六条山道，与好友的幽灵车竞速。 | [scrap-rush](./scrap-rush/) |
| [芯火食堂](https://lixiang90.github.io/games/chip-diner/) | 用 CPU 模拟煎台，控制火候、接单出餐、升级摊位。 | [chip-diner](./chip-diner/) |
| [落日航线 · 第零封信](https://lixiang90.github.io/games/sunset-relay/) | 驾驶雨燕号穿过弹幕，追寻一封神秘的来信。 | [sunset-relay](https://github.com/lixiang90/sunset-relay) |
| [衔月之蛇](https://lixiang90.github.io/games/mooncoil/) | 吞食月屑，在地牢里用蛇身合围异兽。 | [mooncoil](https://github.com/lixiang90/mooncoil) |

## 运行与维护

首页是静态网页，无需构建。双击 `index.html` 可以在本地浏览。也可在本目录运行 `python -m http.server 8000 --bind 127.0.0.1` 后访问 [本地首页](http://127.0.0.1:8000/)。

- `main` 分支根目录通过 GitHub Pages 发布。`index.html` 中的游戏列表使用相对路径，页面样式、星空和键盘操作在 `arcade/`。
- [星骰归途](./astral-dice/README.md) 支持离线运行、回合存档与多周目挑战。
- [矿流工坊](./oreflow/README.md) 支持离线运行和导入导出存档。可以先[参观示例工厂](https://lixiang90.github.io/games/oreflow/?demo=1)，示例中的改动不会覆盖正式进度。
- [废品山车神](./scrap-rush/README.md) 随此仓库发布。自带物理引擎和音画资源，支持离线运行、图纸导入和本机回放。
- [芯火食堂](./chip-diner/README.md) 随此仓库发布。浏览器在本机保存进度，直接打开的本地文件和线上版各自存档。
- `sunset-relay/` 与 `mooncoil/` 分别跳转到两个独立仓库的 Pages 网站。游戏代码、更新和存档仍由原站点管理。首次打开独立游戏时需要联网。
- 两款独立游戏的封面来自 [落日航线标题画面](https://github.com/lixiang90/sunset-relay/blob/main/screens/title.png) 和 [衔月之蛇标题画面](https://github.com/lixiang90/mooncoil/blob/main/preview/title.png)。大厅与《芯火食堂》共用[缝合像素字体](./chip-diner/assets/FONT-LICENSE.txt)。
