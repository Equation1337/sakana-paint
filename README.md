# sakana-paint

## 生图22

从蓝铅草稿到分层 PSD 的 Q 版兽设插画技能。用同一张画接续清线、平涂与精修，在 Photoshop 内保留四个可切换的阶段。

<img src="assets/moon-post.png" width="480" alt="原创示例月牙邮差，一只蓝发大耳狐向观众递出星封信件">

## 开始使用

从本仓库选择 **Code → Download ZIP** 并解压。把包含 [SKILL.md](SKILL.md) 的整个目录放进支持此格式的技能宿主，保留 references、agents、scripts 和 assets 的相对位置。例如在 Codex 中可将目录放到 `~/.codex/skills/shengtu22`。使用支持图片编辑的模型时，附上角色设定和已有的最新稿件。

> 用 $shengtu22 画一张 4∶3 的双人图。圆耳小熊和垂耳犬在共撑一把伞，熊握上段，犬握下段。保留两个角色的眼色。先做草稿和清线，暂不上色。

## 画稿与工作流

| 阶段 | 重点 | 文件 |
| --- | --- | --- |
| 草稿 | 眼轴、动作、遮挡和剪影 | rough.png |
| 线稿 | 保持位置，建立外轮廓与内折的线宽差别 | ink.png |
| 平涂 | 确认毛色分区、左右眼和道具 | flat.png |
| 完稿 | 一阶投影、分区染线、背景与精修 | final.png |

- [二十张样本的匿名标注](references/samples.csv) 和 [画法分析](references/style.md)
- [四阶段提示词、验收与返工](references/studio.md)
- [头像、双人和暗场示例](references/examples.md)
- [Photoshop 操作与故障排查](references/photoshop.md)

## 在 Photoshop 中建立工程

本地工具使用 Node.js 18+，只依赖内置模块。先把四张同尺寸、不透明、8 位 RGB 真彩 PNG 放进新的任务文件夹。要拆分局部精修层，在同一目录放入按本稿重新标注的 `regions.json`。[样例坐标](assets/example-regions.json) 仅适用于上图。以下命令从仓库根目录运行，请将 JOB 替换为任务目录。

```sh
node scripts/job.cjs "JOB" ps_check
node scripts/job.cjs "JOB" ps_prepare
```

在 Photoshop 的「文件 → 脚本 → 浏览」中运行上一步生成的 `run.jsx`。等待任务回执，再执行下面的命令。

```sh
node scripts/job.cjs "JOB" ps_collect
```

返回 `verified` 后，打开任务目录中的 `ST22.psd`，在「窗口 → 图层复合」切换四个阶段。成图导出为 `ST22.png`。也可将 `node scripts/ps-mcp.cjs "JOB"` 注册为 stdio MCP 服务，用相同的三个工具完成任务。

示例经 Photoshop 28.0.0 验证，含 4 个图层组、4 个图层复合和 13 个像素层。四张阶段图由模型连续绘制，七个精修层来自完稿局部选区。脚本不调用网络或模型，不包含参考画稿原件。
