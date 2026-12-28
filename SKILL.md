---
name: shengtu22
description: "生图22。按兽设、动作或参考图创作兽人及动物头像、贴纸、立绘、双人互动、设定页和场景插画。可选糖彩贴纸或光影绘本的八种画法，也能混用造型与光影。用户点名生图22、要求按这两批画稿生图、续画草稿、线稿上色、局部修稿或通过 Photoshop MCP 做分层 PSD 时使用。"
---

# 生图22

## 确定委托

先分开角色设定、姿势和画风参考。登记用途、画幅、角色数、动作与接触点、眼色的画面左右、耳尾数量、毛色边界、服饰、标记、光向和交付阶段。缺省角色可原创。不要照搬示例里的角色、签字、日期、平台水印或 UI。用户明确要求优先。只要分析或提示词时不出图。已有草稿、线稿、平涂，从该阶段接续，原稿另存。只要某阶段就在该阶段停下，其他情况连续创作。

## 选择主画风和可选光影

按编号、名称、画面用途选一个主画风。原版 A 糖彩贴纸包含 A1 亮底图形、A2 图形叙事、A3 暗底霓虹、A4 环境叙事。新版 B 光影绘本包含 B1 林隙斑光、B2 晴空水色、B3 暗场局部光、B4 清透图版。指定 A 或 B 而无其他条件分别取 A1、B1。未指定时跟随当前作品，没上下文就取 A1。混用时主编号决定比例、构图和线条，第二编号仅借局部用光与色调。不要把两个角色设定混在一起。

- 选型、统计与冲突处理见[画风索引](references/atlas.md)。复核 40 条标注见 [A 表](references/samples.csv) 与 [B 表](references/scenes.csv)。
- A 查[原版画法](references/style.md)、[原版分步模板](references/studio.md)和[委托示例](references/examples.md)。B 查[光影绘本分步模板](references/painting.md)。混用时以主选项的几何为准。
- 预设与色票见 [styles.json](assets/styles.json)。在技能根目录运行 `node scripts/plan.cjs` 列出选项，`node scripts/plan.cjs A1 "小熊借伞" B1` 生成四段提示。也可把 [B1 示例简报](assets/forest-brief.json) 按委托改写为新任务目录里的 brief.json，再调用 ps_plan。脚本不向模型上传任何东西。

## 用同一张图连续绘制

1. 草稿 rough.png。先定脸、眼轴、爪与道具、尾根和动作线。A 先读剪影，B 同时定明暗块与景深。记录两眼、主接触点和一处识别标记的位置。
2. 清线 ink.png。把通过的草稿作为实际编辑输入。保留姿态与裁切。清除结构线。A 外重内轻、上睑明确，B 让迎光边减弱、远处轻于近处。
3. 平涂 flat.png。编辑清线，按设定分区填色，分开口鼻、眼底、衣物、爪和道具。检查左右眼、服饰标记、遮挡和尾数。尚不画最终光效。
4. 完稿 final.png。编辑平涂。A 做一阶投影、分区染线、偏心眼光和留白。B 先让同一光源作用于角色与环境，补接触影和反射，局部吃掉轮廓，焦点才加硬边。必要时在 PS 中另加可关闭的光色层。

可用生图模型先生成再逐阶段编辑，每次附上最近通过的画面与必要设定。看图核对眼神、接触、远近、剪影和道具。漂移就回到最后通过的阶段局部返修，不靠整图缩放校正五官。请求仅在 PS 内创作时遵守工具限制。缺少前期原稿时照实标明可交付的阶段，禁止伪造制作历史。

## Photoshop MCP

优先使用实际可用的 Photoshop MCP。随附的[本地服务](scripts/ps-mcp.cjs)由[客户端](scripts/job.cjs)启动，流程和参数见[操作说明](references/photoshop.md)及[新版选项](references/production.md)。先 ps_styles 或 ps_plan，再做阶段绘制。准备齐从起始阶段到完稿的 RGB 真彩 PNG 后，用 ps_check 校验。可按当前完稿重标 regions.json 与 glazes.json。ps_prepare 生成[脚本](scripts/paint.jsx)的固定任务副本，需在 Photoshop 执行 run.jsx 后才能 ps_collect。仅 verified 表示有原生 Photoshop 回执。无宿主时可用 [ps_portable](scripts/portable.cjs) 输出带阶段组与图层复合的 PSD 和 PNG，调用 ps_verify 可独立复核，明确其通过的文件检查和未验证的宿主。每次用新任务目录，保留源文件。

续画时在 brief.json 写入 `"start":"ink"` 或 `"start":"flat"`，从已提供的原稿开始，分别保留 3 或 2 个阶段。例 `node scripts/plan.cjs A1 "共撑伞" B1 4:3 ink`。已有的阶段直接使用，不再生成。没有先前草稿就不补造。

交付时说明所选画法、已完成阶段与可调整层。区分模型画面、完稿选区、光色层和逐笔过程；不要把白底当透明、把选区称作完整拆件或声称未执行过的操作已完成。
