# 建任务、续画与多光位比较

示例用 Node.js 22，命令从技能根目录运行。`JOB` 代表新建的本地任务目录。MCP、命令行和图像工具使用同一个目录，原图另存。任务文本为 UTF-8 JSON，单个文件不超过 32 KiB。

## 三个起点

```sh
node scripts/plan.cjs
node scripts/plan.cjs A1 "小熊在桥头借伞" B1 1:1 - bottom portrait split
node scripts/plan.cjs B2 "保持原姿势试光" - 3:4 flat rim portrait volume
node scripts/job.cjs JOB ps_plan
node scripts/job.cjs JOB ps_next
```

`plan.cjs` 位置参数依次为 `style subject light ratio start key route stop`，用 `-` 跳过，未传主编号时列出八种选项。实际作画用 `JOB/brief.json`，参数比位置命令完整。缺少该文件时按 A1 新稿规划，续画务必明确起点。

- 新角色与风景一起画，用 [combined-brief.json](../assets/combined-brief.json)。
- 纯场景用 [lake-brief.json](../assets/lake-brief.json)，切到城堡时同步换透视和消失点。
- 已有平涂用 [light-brief.json](../assets/light-brief.json)，把原图副本命名为 `flat.png`。先读原图宽高，修改比例后再执行。
- 还原旧委托用 [moon-brief.json](../assets/moon-brief.json) 或 [forest-brief.json](../assets/forest-brief.json)。没有 `pipeline` 字段的旧四张文件任务应补 `"pipeline":"classic"`。不要拿成图倒推虚构的中间图。

## brief.json 可选字段

|字段|可填值与含义|
|---|---|
|`style`|主编号 A1、A2、A3、A4、B1、B2、B3、B4。默认 A1。决定结构、线、构图及默认画幅。|
|`subject`、`lock`|各自 1–2400 字符。前者写主体、动作、构图。后者写保持不变的外形、左右、遮挡和数量。用于试光的共同描述里不要指定固定灯位。|
|`drawing`|可选对象。`focus` 先看哪，`rest` 舍去哪，`gesture` 动势，`contact` 受力与遮挡，`expression` 表情，`fur` 毛束转折。每项如提供须为 1–160 字符的非空字符串。纯场景不填表情与毛束。|
|`light`|可选的第二个风格编号，只借环境色，默认跟随主编号。`light.png` 单独提供照明画面参考。|
|`key`|`diffuse` 柔光、`side` 侧光、`rembrandt` 伦勃朗、`rim` 逆光、`bottom` 底光、`top` 顶光。按 A1 至 B4 顺序默认柔、侧、逆、侧、顶、逆、侧、柔。纯场景不能选伦勃朗。|
|`from`|`left / center / right` 按画面方向。侧光和伦勃朗光默认左，不能用中轴。其余默认中轴。|
|`ratio`|如 `1:1`、`16:9`、`3:4`，两侧各 1–4 位正整数。续画遵循原稿。|
|`route`|`portrait` 角色、`scene` 纯场景、`combined` 人景合绘。默认角色。|
|`motif`|默认 `free`。其他可选 `village / lake / castle`，用于场景和合绘。|
|`perspective`|`flat / one / two`。角色默认平面，城堡默认两点，其他环境默认一点。|
|`horizon`、`vanish`|非平面可设。视平线 y 为 0–1，缺省 0.48。消失点 x 数组默认 `[0.5]` 或 `[-0.45,1.4]`。各 x 在 −20 到 20 之间，双点从左到右。画面左上原点，向右向下为正。已有底稿保留原透视。|
|`pipeline`|默认 `full`。`classic` 限角色，保留草稿、清线、固有色、成图。|
|`start`、`stop`|使用当前路线的英文阶段名，含起止两端。默认从第一步至 `final`。起点晚于第一步时必须提供该步 PNG。已有第一步加 `"provided":true`。同名起止只处理这一步，已有该步时直接核对。|
|`registration`|默认 `strict` 同尺寸，`trim-edge` 仅在确认右或下边有无内容的窄边时显式使用。|

单个任务只保留一条连续路径。`layout → rough → ink → flat → split → volume → hair → detail → final` 是合绘顺序。角色去掉 `layout`。纯场景去掉 `rough / ink / hair`。例如已有线稿仅铺色时选择 `start=ink`、`stop=flat`，不需要提交草稿。已有底稿但想重画该阶段时，保留原件作参考，在新目录从它的上一步开始编辑。

## 每轮实际做什么

1. `ps_plan` 返回阶段、输入、提示、复核问题、修复建议和相关分集编号。可放 `character` 角色、`look` 画法、`detail-ref` 局部、`light` 照明，每个名称限一个 png、jpg、jpeg 或 webp 文件。完整流程保留 `detail.png` 作为细化阶段，旧任务的局部 PNG 参考须改名为 `detail-ref.png`。按 `inputs` 顺序附上真实图片。纯场景忽略人物参考，清线和平涂不附光图。没有附图能力时明确告知并用文字记录限制。
2. `ps_next` 读已有文件的连续前缀。`provide` 要求提供起始原稿，`draw` 时用 `next.prompt` 和 `next.inputs` 进行一次实际新绘或编辑。图像工具若只支持一张输入，优先上一步，其他约束转文字并重排提示中的图号。每次只把该步作品保存为 `next.file`。
3. 对照 `manual.review` 与 `manual.repair` 目检。`review` 时先复核警告，即便还有 `next` 也先不画下去。`files-ready` 后仍须目检。工具只检查当前提供的文件，没有自动识别角色或匹配画风。文件中间缺步、完全相同的文件或尺寸不符会报错，先恢复正确的上游。
4. 严格锁定身份时，把已有且每张可见的 2–32 个点记入 `landmarks.json`。从任务起点连续记录，每步点名相同。比较相邻阶段与首张的位移，超过短边约 2% 会提醒。透视变化或故意调整要结合画面判断。

```json
{
  "flat":{"左耳根":[0.28,0.26],"信封角":[0.67,0.59]},
  "split":{"左耳根":[0.28,0.26],"信封角":[0.67,0.59]}
}
```

5. 需要检查亮暗时，把已确定光位下、同一材质且没有纹样干扰的受光点与暗点放入 `values.json`，再运行 `ps_values`。以下仅示意格式，坐标必须根据当前图重标。切换光位后重新预测亮暗点。

```json
[{"label":"同一片袖料","lit":[0.42,0.53],"shade":[0.49,0.57],"min":12}]
```

可放 1–24 对，`min` 可省略。自二分或本任务首张有光图起，逐图计算采样点周围的 8 位加权亮度中位数，权重为 0.2126、0.7152、0.0722，邻域半径约为短边的 0.2%，限 1–5 像素。亮减暗不为正或低于自定差值就提示复核。透明采样区会报错。它不能推断光源、材质或遮挡。数值属于本工具的复核规则。

## 同一张平涂换光

```sh
node scripts/job.cjs JOB ps_lights
```

任务路径中要已有 `flat.png`。返回同一来源的摘要和六份备选计划，纯场景五份。只取用户要比较的光位。每个 `folder` 建一个新目录，复制完全相同的平涂和必要参考，把 `changes` 覆盖进原简报。检查并移除与新光源冲突的文字和旧光图，再重新运行 `ps_plan`。各目录都只从平涂画到 `split.png`。禁止用前一版二分作为下一版底图。选好后在新任务保留同一份平涂和选中的二分，改 `stop` 到要求的终点，从 `ps_next` 接续。

## 可重复测试

```sh
npm install --no-save --no-package-lock pngjs@7.0.0 ag-psd@34.4.1
node scripts/test.cjs
```

规划、文件检查、定位与原生 JSX 准备只需 Node。取样需要 pngjs，离线 PSD 和测试还需 ag-psd。依赖安装在本地可写副本，或用独立安装目录的 `node_modules` 设置 `NODE_PATH`。测试使用临时合成图，检查路线、输入顺序、无效参数、反向亮暗、定位漂移、旧任务与离线 PSD 回读。输出的 `photoshopFixture` 是可选原生回归测试目录，未调用绘图模型或 Photoshop。原生验证见 [Photoshop 交付](photoshop.md)。

## 局部补丁

只改完稿上的爪尖、帽檐或眼神时，先在新的 `JOB` 存一份未改的 `final.png`。假设画幅为 16:9，写入 `brief.json` 如下，其他画幅须按原图改。

```json
{"style":"B1","ratio":"16:9","start":"final","stop":"final","lock":"只允许重画摸到信纸的指尖，整张脸、眼色和背景锁定。"}
```

1. 以原图为第一张输入，用图像编辑工具或 PS 实画一张等大 `candidate.png`。例如“只改按在纸上的近趾。趾腹碰纸处略平，纸边到趾下中断，手腕与纸张方向不动”。`ps_next` 看到已提供的完稿会返回 `files-ready`，这不创建候选图。
2. 另做等大的 `mask.png`。使用 **8 位 RGB 或 RGBA、完全不透明、R=G=B** 的蒙版。白区采用候选，黑区逐像素保留原图，中间灰按透明度加权过渡。禁止把眼睛、整脸或未授权区域涂白或灰。至少留一个纯黑像素和一个非黑像素。灰度模式、索引色、仅用透明度的蒙版需先转换。三张图须在同一色彩空间，建议统一 sRGB。补丁输出为 8 位 RGBA，保留解码像素，不继承元数据或 ICC。
3. 从技能根目录执行 `node scripts/job.cjs JOB ps_patch`。需可加载 `pngjs@7.0.0`。源图是所选路线内最后一个连续阶段，若只改线稿就改为 `start` 与 `stop` 均为 `ink` 并放入 `ink.png`。辅助图始终用固定文件名。输出 `patched.png`，不覆盖原图、既有补丁或 PSD。
4. 检查 `base`、`changedPixels`、`protectedPixels`、`outsideChanged`。重新解码后纯黑区必须零变化。另在 100% 观察灰区接缝、笔触宽度和接触位置，再看小图确认动作。蒙版圈错或候选错位仍需返工。若要原生分层保留，把候选和同一蒙版作为独立图层放在原稿之上，另存工作 PSD。
5. 接受补丁后另建目录，复制简报和合格前缀，用 `patched.png` 的副本充当对应的阶段文件，不复制后续过期图或旧回执。再次 `ps_next` 后按需续画或导出。旧目录永远保留作对照。
