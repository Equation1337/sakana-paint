# 新版 Photoshop 工作流

本地命令从技能根目录执行。JOB 是独立任务目录，所有文件都放在其顶层。Node.js 18+。客户端通过标准输入输出调用工具，固定目录和文件名，工具参数均为空对象。手动注册时将 node 设为命令，脚本绝对路径与任务目录绝对路径作为两个参数。模型编辑由创作端调用，脚本不发起模型请求。

|工具|输入|成功时返回|
|---|---|---|
|ps_styles|空目录也可|八种画法、参考色与默认画幅|
|ps_plan|可选 brief.json|主画风、光影、附图顺序和分步提示及复核项|
|ps_review|可选 landmarks.json|手标点偏移与视觉复查提醒|
|ps_check|从起点到完稿的 PNG 与可选设置|画布、各图尺寸、摘要和选区|
|ps_prepare|上述输入与空闲目标文件名|pending、run.jsx、任务编号|
|ps_collect|已由 Photoshop 执行的任务|verified、软件版本、结构和导出文件摘要|
|ps_portable|已有阶段图、可选设置与两个附加依赖|portable-verified、PSD 与 PNG，无 Adobe 回执|
|ps_verify|同一批输入及已有 Portable.psd 和 Portable.png|只读复查每个像素层、复合与合成结果|

## 续画与交付范围

默认 start 为 rough，按完整四阶段处理。若只有现成清线，使用 `"start":"ink"`，任务目录只需 ink.png、flat.png、final.png。若由平涂续画，使用 `"start":"flat"`，只需 flat.png 与 final.png。规划中的 provided 表示用户给定的起点。对应地建立 3 或 2 组及同数复合，不追补之前的阶段。单独交草图或清线时直接交所需稿件，不必运行完稿导出。

命令行规划器依次接受主画风、主题、光影编号、画幅、起点。光影编号用短横线表示跟随主画风。示例命令为 `node scripts/plan.cjs A1 "犬与熊合撑雨伞" B1 4:3 ink`。若要把计划交给 PS 工具，使用同样的设置保存为 brief.json。

## 画风与配准

```json
{"style":"A1","light":"B1","ratio":"4:3","subject":"两位森林信使交换地图","lock":"小熊在画面左，垂耳犬在右，两只爪分别握住纸的两角","registration":"strict"}
```

省略 light 就用主画风的光影。ratio 按宽:高填写，这是构图意图，不触发重采样。默认 strict 要求已提供的画布相同。只有检查位置后确认差异仅在右侧或底侧的边缘空隙，才显式使用 trim-edge。每边差异不超过 3 像素且不超过该边的 0.5% 时，以左上为基准取共同范围，不拉伸源图。构图或角色移位要重新编辑，不能靠这个选项自动配准。

## 两种分层

- regions.json 中每个多边形从成图切出一块完整的不透明像素。关闭后露出平涂副本。标一个眼睛不等于自动分出瞳孔、眼白和反光。先列的区域优先，避免交叠。坐标按裁切后宽高归一化。复核 100% 放大图，边缘沿低对比处走。
- glazes.json 单独生成可关闭的光色层，位于完稿选区上面。用 screen 在光口或反光处提亮，multiply 给背光侧和近景压暗。每层含 label、points、六位十六进制 color（无井号）、mode、opacity（1–60，百分数）、feather（0–0.12，短边比例）。最多六层，PS 羽化半径上限 250 像素。先做小范围试色，关闭和打开比较，避免高光剪白。没有合适区域时省略该文件。
- 两种设置都使用左上原点、3 至 96 个点、每层唯一名称。完整流程有 6 个基础像素层，清线起步有 5 层，平涂起步有 3 层，另加选区与光色层。例子见 assets/forest-brief.json、forest-regions.json、forest-glazes.json，只用于《林间投递》。草稿、清线、平涂、完稿在四组与四个图层复合中独立切换。需要完整分角色、透明主体或可编辑文字时，另外在 Photoshop 中制作。

## 两条执行路径

```sh
node scripts/job.cjs "JOB" ps_styles
node scripts/job.cjs "JOB" ps_plan
# 根据提示连续绘制，依次保存 rough.png、ink.png、flat.png、final.png
node scripts/job.cjs "JOB" ps_check
node scripts/job.cjs "JOB" ps_prepare
# Photoshop 中选「文件 → 脚本 → 浏览」，打开本次生成的 run.jsx
node scripts/job.cjs "JOB" ps_collect
```

有原生回执再交付 ST22.psd 与 ST22.png。ps_prepare 或 ps_collect 只返回 pending 时不能声称 Photoshop 已执行。保留 PSD，按需在「窗口 → 图层复合」中检查。输入或设置改变后另开目录。

没有桌面宿主时，以下可选命令在技能目录安装两个本地依赖并输出 Portable.psd 和 Portable.png。已有依赖可跳过第一行。该路径限制 600 万像素，软件羽化采用三次方框模糊近似，Photoshop 原生羽化与混合模式可能有像素差。文件读回检查会核对所交付的各组、图层复合的启用关系、层数和合成预览与 PNG 的一致性。它不会启动 Photoshop，也不生成原生回执。

```sh
npm install --no-save --no-package-lock ag-psd@34.4.1 pngjs@7.0.0
node scripts/job.cjs "JOB" ps_portable
node scripts/job.cjs "JOB" ps_verify
```

## 返工定位

尺寸错误先对照四幅图与关键点。区域为空先看多边形顺序、交叠和面积。工具报告已有输出就换一个新目录。原生脚本启动前核对输入图已经关闭且没有同名目标，把已有工程保留在原处。需要局部改颜色时，只动对应像素层或光色层，先冻结另外三组，再另存并复查图层复合。

## 把图片实际交给绘图工具

任务目录可放四种参考文件，每类最多一张，扩展名可用 png、jpg、jpeg、webp。character 提供身份，look 提供主画法，detail 补充眼或笔触，light 只提供明暗。对话内已有的参考也可直接使用。勿将私有参考提交到公开项目。ps_plan 只列文件名，不解码、不上传、不调用模型。每步按 inputs 实际附图，阶段稿必须居首。若所用模型支持的图片数较少，先保留阶段稿、角色设定与主画法，再改提示里的顺序。命令行 plan.cjs 不读取任务目录。

## 检查是否画偏

运行 `node scripts/job.cjs JOB ps_review`。没放 landmarks.json 就只列各阶段肉眼检查项。在第一张可用稿上手动标出至少两个清楚的点，按画面左上角为原点，记 [x/宽,y/高]。后续稿用同名点，依序追加。续画时从 ink 或 flat 起写。可见单眼就选眼中心、耳根、爪尖等可见点，别编造被遮住的点。

```json
{"rough":{"鼻点":[0.5,0.6],"爪尖":[0.7,0.8]},"ink":{"鼻点":[0.5,0.6],"爪尖":[0.74,0.8]}}
```

按 brief 中画幅估算相邻两步与累计位移。超过短边 2% 提示 review，逐项看 step 与 total，并目视复核。within-guide 仅说明已标点未超过建议线。位置相同仍可能画错表情、颜色或笔法。检查不会暂停导出，不会更改原稿。参考 assets/moon-landmarks.json 与 forest-landmarks.json，勿直接套到新画面。
