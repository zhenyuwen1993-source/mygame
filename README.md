# 余烬拾荒者 EMBERLOOT

像素风 2.5D 网页刷宝地牢。零依赖、零素材文件：画面由自写的 WebGL2 体素渲染器生成，音效和音乐实时合成。

- 直接玩：双击 `dist/emberloot.html`
- 局域网：`python3 serve.py`（默认端口 8090），把打印出的地址发给别人。只提供打包后的页面
- 开发：`python3 -m http.server 8765`，然后打开 http://localhost:8765
- 打包：`node build.mjs`，产物是单个 HTML，可上传到任意静态托管
- 测试机器人：网址加 `?bot=1&hero=war`（war 牛马 / ran 猪狗 / mag 鸡鸭 / leek 韭菜；数字是倍速）。机器人会写入同一份存档
- 强制触屏界面：网址加 `?touch`

## 位面与装备

- 三个世界都是开放大地图：灰烬荒原（ember）、霓虹 3027（cyber）、九州仙域（xian）。消耗穿越卷轴切换，层数共用，物品和等级都带走
- 每张大地图有 5 位领主和 4 个副本入口（含 1 个首领副本）。击败领主或通关副本各得 1 枚印记，集齐 3 枚可挑战祭坛首领，打赢后前往下一张
- 进副本时大地图状态存在 `run.ow`，未通关离开的副本存在 `run.dn`。世界名称、地域、副本主题都在 `src/worlds.js` 的 `OW`
- 自动识别电脑、手机、平板并切换操作界面（`UI.setUI`，设置里可手动指定）
- 按 G 飞行（飞毯 / 悬浮板 / 御剑）可越过江河，部分宝箱只能飞过去拿
- 八个防具部位、13 套套装（2/4/6 件加成）。身上有 2 或 3 个世界的装备时触发“位面共鸣”
- 按键：V 穿越，M 地图，G 飞行，B 背包，C 图鉴

## AI 铁匠

在铁砧的“灵感打造”里用一句话描述武器，由 Claude（`claude-opus-5-6`）设计名字、外观、属性和特效，数值由游戏决定。没有凭据、断网、超时或额度用完时，自动改用游戏内置的本地工艺。

```bash
python3 -m venv .venv && .venv/bin/python -m pip install -r requirements.txt
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
python3 serve.py
```

Windows（PowerShell）：

```powershell
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
ant auth login   # 或者设置 ANTHROPIC_API_KEY
py serve.py
```

环境变量：`SMITH_PER_PLAYER` 每台设备每天次数（默认 10），`SMITH_PER_DAY` 全部玩家每天合计（默认 100），`SMITH_TIMEOUT` 超时秒数（默认 45）。计数存在 `.smith-usage.json`。

| 文件 | 内容 |
| --- | --- |
| `src/engine.js` | 渲染管线（阴影、点光源、描边、泛光、抖动）和音频合成 |
| `src/data.js` | 武器、卷轴、遗物、天赋、怪物、场景主题。加新物品只改这里 |
| `src/gear.js` | 位面、防具、套装、异界武器和卷轴。加新套装改这里 |
| `src/worlds.js` | 赛博城市与修仙开放世界的生成、怪物表、妖王 |
| `src/mobs2.js` | 异界怪物、首领、头盔和防具的模型 |
| `src/world.js` | 地牢生成、场景几何、宠物和场景物件 |
| `src/models.js` | 主角、小怪、首领的模型和动作 |
| `src/game.js` | 战斗、掉落、AI、首领、成长。难度曲线在 `eScale` / `dScale`，掉率在 `rollRar` / `loot` |
| `src/ui.js` | 界面、输入、战报图、主循环 |
| `serve.py` / `smith.py` | 局域网服务 / AI 铁匠的提示词、输出校验和次数限制 |
