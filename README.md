# 余烬拾荒者 EMBERLOOT

像素风 2.5D 网页刷宝地牢。零依赖、零素材文件：画面由自写的 WebGL2 体素渲染器生成，音效和音乐实时合成。

- 直接玩：双击 `dist/emberloot.html`
- 局域网：`python3 serve.py`（默认端口 8090），把打印出的地址发给别人。只提供打包后的页面
- 开发：`python3 -m http.server 8765`，然后打开 http://localhost:8765
- 打包：`node build.mjs`，产物是单个 HTML，可上传到任意静态托管
- 测试机器人：网址加 `?bot=1&hero=war`（war / ran / mag；数字是倍速）。机器人会写入同一份存档
- 强制触屏界面：网址加 `?touch`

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
| `src/world.js` | 地牢生成、场景几何、宠物和场景物件 |
| `src/models.js` | 主角、小怪、首领的模型和动作 |
| `src/game.js` | 战斗、掉落、AI、首领、成长。难度曲线在 `eScale` / `dScale`，掉率在 `rollRar` / `loot` |
| `src/ui.js` | 界面、输入、战报图、主循环 |
| `serve.py` / `smith.py` | 局域网服务 / AI 铁匠的提示词、输出校验和次数限制 |
