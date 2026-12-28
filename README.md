# 生图22 · 双画风插画工作流 v3

用同一个兽设画头像、双人互动、设定页或环境插画。A 糖彩贴纸从宽颊、直上睑和圆爪起形。B 轻线薄涂（旧名光影绘本）从鼻点、颊面和虹膜起形。八种预设保留原编号，借光色时保持主画风的线与形。支持从现成的线稿或平涂继续绘制。

| A1 · 月牙邮差 | B1 · 林间投递 |
|:--:|:--:|
| <img src="assets/moon-post.png" width="300" alt="大耳狐握信挥爪的方形头像"> | <img src="assets/forest-post.png" width="518" alt="林间树影下，大耳狐俯身把星封信件递给小鸟"> |

同一个月牙邮差。左边用两笔上睑和一颗虎牙画出得意，右边通过视线把脸和鸟喙连在一起。两张分别起稿。下表可打开原图查看每次修改。

|阶段|A1 挥爪邮差|B1 林间投递|
|---|:--:|:--:|
|草稿|<img width="165" alt="方图起形" src="examples/moon-rough.png">|<img width="293" alt="横图起形" src="examples/forest-rough.png">|
|线稿|<img width="165" alt="手写粗线" src="examples/moon-ink.png">|<img width="293" alt="轻线与眼形修正" src="examples/forest-ink.png">|
|平涂|<img width="165" alt="头像平涂" src="examples/moon-flat.png">|<img width="293" alt="林景平涂" src="examples/forest-flat.png">|

[画法对照与返修](references/calibration.md) · [头像简报](assets/moon-brief.json) · [林景简报](assets/forest-brief.json)

## 开始使用

从 **Code → Download ZIP** 下载并解压。把含 [SKILL.md](SKILL.md) 的目录放到支持此格式的技能宿主中，保留 assets、agents、references、scripts 的相对位置。例如在 Codex 中可将目录放到 `~/.codex/skills/shengtu22`。使用支持图像编辑的模型，附上自己的角色设定和已有稿件。

> 用 $shengtu22，A1 亮底图形，给我的大耳狐画一张 1:1 挥爪头像。保留月牙刘海和星形封印。

> 用 $shengtu22，B1 林隙斑光，16:9。邮差俯身给树桩上的小鸟递信，阳光从右上方穿过湿叶。保留四阶段和分层 PSD。

> 用 $shengtu22，A1 造型借 B1 的光，4:3。接着我给的清线给犬和熊上色，两人各握住伞柄一端。只交线稿、平涂和完稿。

|糖彩贴纸|适用方向|轻线薄涂|适用方向|
|---|---|---|---|
|A1 亮底图形|头像、贴纸、双人合影|B1 林隙斑光|森林、花田、雨后|
|A2 图形叙事|动作海报、道具特写|B2 晴空水色|海边、雪地、仰拍|
|A3 暗底霓虹|夜游、太空|B3 暗场局部光|室内、窗缝、灯火|
|A4 环境叙事|简笔场景、情绪留白|B4 清透图版|设定页、动态海报|

[40 张参考的统计与选型](references/atlas.md) · [A 组标注](references/samples.csv) · [B 组标注](references/scenes.csv) · [原版画法](references/style.md) · [原版示例](references/examples.md) · [糖彩贴纸步骤](references/studio.md) · [轻线薄涂步骤](references/painting.md)

## 规划与创作

工具使用 Node.js 18+。运行命令的起点为本目录。命令中的 JOB 表示一个新的任务目录。先列出画风并生成计划，按需把 [示例简报](assets/forest-brief.json) 改写成 JOB 里的 brief.json。画风、光影、画幅和起点也可直接传给规划器。

```sh
node scripts/plan.cjs
node scripts/plan.cjs A1 "犬与熊共撑伞" B1 4:3 ink
node scripts/job.cjs "JOB" ps_plan
```

用绘图模型或 Photoshop 连续编辑同一张画，依次存出 rough.png、ink.png、flat.png 与 final.png。模型需由宿主单独调用。默认按四张同尺寸、8 位 RGB、不透明 PNG 检查。简报设置 `"start":"ink"` 时只需后三张，`"start":"flat"` 时只需后两张。若需单改眼睛、道具、光色，按本次构图另画 regions.json 和 glazes.json 中的范围，两个演示的选区不能互用。

把需要使用的图片放进任务目录。**character** 提供身份，**look** 提供画法，**detail** 提供局部笔法，**light** 只负责光色。各选一张或留空，支持 PNG、JPG、JPEG 和 WebP。按 ps_plan 中每步的 inputs 顺序在绘图工具中附图，先核对 review 提醒，再进入下一步。规划器只读取文件名，不上传图片。

可选的 ps_review 比较人工标记的点，检查相对上一步和第一步的累计变化。可参考 [A 的记录](assets/moon-landmarks.json) 和 [B 的记录](assets/forest-landmarks.json)。B 的远眼在修正后触发提醒，见[复核记录](references/painting.md)。新稿需重新标点。

## Photoshop MCP

用内置客户端或把 `node scripts/ps-mcp.cjs "JOB"` 注册为 stdio 服务。MCP 负责检查、创建任务和核对输出。Photoshop 原生路径通过本地脚本执行，只需 Node.js 内置模块。

```sh
node scripts/job.cjs "JOB" ps_review
node scripts/job.cjs "JOB" ps_check
node scripts/job.cjs "JOB" ps_prepare
```

在 Photoshop 选择「文件 → 脚本 → 浏览」，运行上一步返回的 run.jsx。然后调用 `node scripts/job.cjs "JOB" ps_collect`。返回 verified 后查看 ST22.psd 与 ST22.png。用「窗口 → 图层复合」切换制作阶段。原版月牙邮差在 Photoshop 28.0.0 复开验收，含 4 个组、4 个复合和 13 个像素层。

### 离线导出

没有启动 Photoshop 时，可使用附加依赖导出 Portable.psd 和 Portable.png。最后一行能只读复查已有输出。

```sh
npm install --no-save --no-package-lock ag-psd@34.4.1 pngjs@7.0.0
node scripts/job.cjs "JOB" ps_portable
node scripts/job.cjs "JOB" ps_verify
```

两例均由模型逐阶段编辑，经本地 MCP 离线导出。文件读回与像素合成核验通过，未获得 Photoshop 原生复开回执。各有 4 个组和 4 个图层复合。A 有 12 个像素层，B 有 14 个，均含 6 个局部选区，B 另有 2 个光色层。局部选区从完稿提取，不代表逐笔绘制历史。项目只附匿名标注和原创示例。

[新版工具、字段与验收](references/production.md) · [Photoshop 原生操作](references/photoshop.md) · [预设与色票](assets/styles.json) · [许可证](LICENSE)
