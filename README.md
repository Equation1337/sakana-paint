# 生图22 v5 · 从动作到笔触

> 用 $shengtu22 画 B1 林间递信。小鸟刚咬到纸角，狐狸还没松爪。我要看出它在等小鸟接稳。眼神跟着信走，远处桥栏只留一道灰绿。

v5 把这句话拆到每个绘制阶段。草稿先交代手腕和纸边的遮挡，清线处理毛束的长短和交叠，细化时回到小图删去抢眼的叶片和配件。只修一处时可以锁定蒙版以外的像素。保留八种画风、六种光位、旧四步和完整分阶段 PSD。

[绘画入口](SKILL.md) · [同一动作如何改稿](references/decisions.md) · [五套课逐节选读](references/studies.md) · [新简报示例](assets/combined-brief.json) · [蒙版局改](references/production.md#局部补丁)

用一句话选择 A1–A4 糖彩贴纸或 B1–B4 轻线薄涂，指定画到哪一步、光从哪里来。可以从零起稿，也能拿现有线稿铺色、用同一张平涂比较灯位，最后在 Photoshop 里逐阶段查看。

> 用 $shengtu22，保持我这张 B2 雪地小狐平涂的脸型和动作。用同一张底稿分别试右上顶光、右下底光，两张都先停在明暗二分。

[使用入口](SKILL.md) · [17 集回看索引](references/course.md) · [绘制与返修](references/drawing.md) · [任务字段和命令](references/production.md) · [Photoshop 交付](references/photoshop.md)

## 选择路线

|想画什么|如何说|实际保存|
|---|---|---|
|头像或角色|“A1 小熊借伞，左侧光，画到清线”|完整角色有 8 步，本例停在草稿与清线|
|纯场景|“B2 雪林湖畔，屋子靠右，雪地侧光”|空间、固有色、二分、体积、焦点、完稿，共 6 步|
|人景合绘|“B1 林间递信，先定栈道透视，再让叶影落到肩头”|空间、草稿、清线、固有色、二分、体积、发束、焦点、完稿，共 9 步|
|只改光|“现有平涂，保持位置，从右后方打光，只看二分”|原平涂与新二分，共 2 步|

主画法 `style` 决定形和线。可用 `light` 借另一编号的冷暖色调，`key` 独立选择柔光、侧光、伦勃朗光、逆光、底光或顶光。`from` 取画面左、中、右。纯场景排除需要面部结构的伦勃朗光。[画风索引与样本统计](references/atlas.md)收录了原先两批标注。

|糖彩贴纸|轻线薄涂|
|---|---|
|A1 亮底图形，表情头像|B1 林隙斑光，树影场景|
|A2 图形叙事，双人互动|B2 晴空水色，雪景与海面|
|A3 暗底霓虹，夜色海报|B3 暗场局部光，窗边与灯光|
|A4 环境叙事，小角色大空间|B4 清透图版，角色设定和动态单图|

## 使用

下载本分支或克隆到支持本地技能的客户端的技能目录下，文件夹名为 `shengtu22`。让客户端加载 `SKILL.md`，保留同级 `agents`、`assets`、`references`、`scripts`。命令行示例使用 Node.js 22。

```sh
git clone --branch hand-drawn-v5 --single-branch https://github.com/Equation1337/sakana-paint.git shengtu22
cd shengtu22
node scripts/plan.cjs
node scripts/plan.cjs B1 "邮差在林间递信" - 16:9 - top combined
```

把[人景简报](assets/combined-brief.json)、[纯场景简报](assets/lake-brief.json)或[试光简报](assets/light-brief.json)之一复制到单独的任务目录，改名为 `brief.json`。将下方 `JOB` 换成目录路径。

```sh
node scripts/job.cjs JOB ps_plan
node scripts/job.cjs JOB ps_next
```

根据返回的输入和提示，使用可用的图像生成或编辑工具，或在 Photoshop 实际作画，按阶段保存 PNG 后再次调用 `ps_next`。有平涂后可用 `ps_lights` 取多套独立计划。工具不会自动把图上传给服务商。`ps_review` 根据人工标点提示漂移，`ps_values` 比较相同材质的受光与暗部。

要求原生 PSD 时用 `ps_check` 和 `ps_prepare`，在本机 Photoshop 运行生成的 `run.jsx`，用 `ps_collect` 核对重开回执。缺少 Photoshop 时可选 `ps_portable` 和 `ps_verify` 生成与回读离线 PSD。归档层按实际画过的步骤创建。保留原生工作稿以继续编辑每笔和蒙版。

## 课程如何进入工作流

五套新增视频的目录共 453 个分集条目，按动作、造型、线条、明暗与用色选出 46 节，共 137 个画面定位，另抽听部分讲解。包含重复案例，未逐集完整观看。见[观察与练习的逐项对照](references/studies.md)。阶段返回的 `study` 是该表索引，`lessons` 是原有光影课序号。

本地执行 `node scripts/test.cjs` 可复测规划、蒙版保护和离线分层文件。需要 Node.js 22 可加载 `pngjs@7.0.0` 和 `ag-psd@34.4.1`，可在技能根目录执行 `npm install --no-save --no-package-lock pngjs@7.0.0 ag-psd@34.4.1`。测试使用合成图案，画风需实际看稿判断。


参照[天生绘画入门的 17 集视频 BV1rDckzGEiX](https://www.bilibili.com/video/BV1rDckzGEiX/)。P1–6 的同稿光位比较用于二分，P7–9 的透视与素描用于空间和体积，P10–12 分成三种场景练习，P13–17 用于从头像起稿到分轮细化。根据分集画面抽样和可读画内提示整理，未逐句核对音频。新增的文件阶段、工具、质检方法和画风适配由本项目设计。库内不分发原片、课件或参考截图，也没有模型权重训练。

## 旧四阶段样例

下图保留 v3 真实制作阶段。使用 `pipeline: classic` 可以复用这两份旧任务。它们只展示旧版过程，未补造新版中间图。

|阶段|A1 · 月牙邮差|B1 · 林间投递|
|---|:---:|:---:|
|草稿|<img width="165" alt="方图起形" src="examples/moon-rough.png">|<img width="293" alt="横图起形" src="examples/forest-rough.png">|
|清线|<img width="165" alt="手写粗线" src="examples/moon-ink.png">|<img width="293" alt="轻线与眼形修正" src="examples/forest-ink.png">|
|平涂|<img width="165" alt="头像平涂" src="examples/moon-flat.png">|<img width="293" alt="林景平涂" src="examples/forest-flat.png">|
|完稿|<img width="165" alt="大耳狐挥爪" src="assets/moon-post.png">|<img width="293" alt="林间递信" src="assets/forest-post.png">|

[校准与返修](references/calibration.md) · [A 系列旧例](references/studio.md) · [B 系列旧例](references/painting.md) · [旧委托](references/examples.md) · [许可证](LICENSE)
