'use strict';
// One route describes model edits, references, file checks and PSD groups.
const lights={
 diffuse:['柔光','受光面连成大色块。只在转折和实际遮挡处留窄影，落影较散。','去掉氛围后还看得出前后吗？','撤掉满边灰，只留接触和必要的转折。',[1,2,9]],
 side:['侧光','从侧面横切体积。球面走弧，盒面在棱处换值，圆柱沿轴转折。投影落向对侧。','头、袖筒与落影是否服从同一方向？','在物件旁想象小球和盒子，重切方向相反的暗面。',[1,2,9]],
 rembrandt:['伦勃朗光','斜上侧光。前脸鼻影接背光颊影，远眼下留小块三角亮面。兽脸短鼻时减小，侧脸或背影不硬造三角。','亮隙是否由鼻影和颧面围出？下颌影落到颈上吗？','先连鼻影和颊影，再从中保留小块受光面。',[3]],
 rim:['逆光','主光在主体后方。先并正面暗形，仅在朝向光源且无遮挡的边缘截出宽窄不等的亮段，投影朝镜头。','遮挡内侧是否误亮，是否绕了一整圈？','关掉亮边，恢复大暗形，再开两三段迎光口。',[4]],
 bottom:['底光','光从低处上照，下向面先亮。鼻下、下颌底或檐底接光，凸起向上投影，顶面收暗。','鼻影、手影或檐影是否向上，头顶是否误成第二主光？','从下沿向上追遮挡，删除惯用的向下鼻影。',[5]],
 top:['顶光','头顶、肩顶或屋顶先接光。额发压住眼带，鼻尖可接小亮面，下颌投影压颈。近垂直投影靠近基底。','上向面是否统一，眼眶或屋檐下是否收暗？','合并额下与颈部阴影，恢复顶面，不给每束毛描亮边。',[6]]
};
const scene={
 free:['以委托物件的剪影分近中远，留出主形与背景间的缺口。','远景减对比，中景定主形，近景选择一处明确遮挡。','只在焦点点材质，远景合成整块。',[10,11,12]],
 village:['定塔尖、山脊、两三组低屋和雪地的高差。','屋顶与背光墙分色，远山与天空靠近，近树压住雪面。','屋檐窗孔重疏密，山脊破边，天空到地平线留一带淡暖。',[10]],
 lake:['定水线和小屋落点，大树群压两侧，岸与倒影沿同一竖轴。','冷树林按远近分组，暖屋与雪顶分面。水面下留倒影区。','窗光沿竖轴落水，倒影降对比并横向打断。树顶留断雪。',[11]],
 castle:['确定街口、塔底和塔尖相对高度，先画主楼转角和两翼遮挡。','暖墙区分朝向，冷屋盖分坡面，侧楼压低对比。','拱洞先暗后点亮，窗列随透视收窄，花纹只放近侧。',[12]]
};
const routes={
 portrait:['rough','ink','flat','split','volume','hair','detail','final'],
 scene:['layout','flat','split','volume','detail','final'],
 combined:['layout','rough','ink','flat','split','volume','hair','detail','final'],
 classic:['rough','ink','flat','final']
};
const titles={layout:'空间小稿',rough:'结构草稿',ink:'清线',flat:'固有色',split:'光影二分',volume:'体积与反光',hair:'发束与材质',detail:'焦点细化',final:'整合完稿'};
function guard(ok,msg){if(!ok)throw Error(msg)}
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
function plan(db,opts={}){
 guard(opts&&typeof opts==='object'&&!Array.isArray(opts),'Expected a brief object');
 const {style=db.default,subject,lock,ratio,light=style,registration='strict',route='portrait',motif='free',pipeline='full',
   start,stop='final',provided, perspective=motif==='castle'?'two':route==='portrait'?'flat':'one',
   horizon=.48,vanish=perspective==='two'?[-.45,1.4]:[.5]}=opts;
 const keys='style subject lock ratio light registration route motif pipeline start stop provided perspective horizon vanish key from drawing'.split(' ');
 guard(Object.keys(opts).every(k=>keys.includes(k)),'Unknown field. Use '+keys.join(', '));
 guard(['portrait','combined','scene'].includes(route)&&['full','classic'].includes(pipeline),'Invalid route or pipeline');
 const pure=route==='scene', env=route!=='portrait', classic=pipeline==='classic';
 guard(own(scene,motif)&&(env||motif==='free'),'Choose scene or combined for village, lake, castle');
 guard(!(classic&&env),'Use full for scene or combined');
 const find=id=>{const s=db.styles.find(x=>x.id===id);guard(s,'Use '+db.styles.map(s=>s.id).join(', '));return s};
 const s=find(style),t=find(light),f=db.families[s.id[0]],a=style[0]==='A',r=ratio===undefined?s.ratio:ratio;
 const key=opts.key===undefined?({A1:'diffuse',A2:'side',A3:'rim',A4:'side',B1:'top',B2:'rim',B3:'side',B4:'diffuse'})[style]:opts.key;
 guard(own(lights,key),'Unknown key. Use '+Object.keys(lights).join(', '));
 guard(!pure||key!=='rembrandt','Rembrandt needs a face. Use side for architecture');
 const from=opts.from===undefined?(['side','rembrandt'].includes(key)?'left':'center'):opts.from;
 guard(['left','center','right'].includes(from)&&!(from==='center'&&['side','rembrandt'].includes(key)),'Use left or right for side/Rembrandt');
 guard(['strict','trim-edge'].includes(registration),'Use strict or trim-edge');
 guard(typeof r==='string'&&/^[1-9]\d{0,3}:[1-9]\d{0,3}$/.test(r),'Use a positive W:H ratio');
 for(const x of [subject,lock])guard(x===undefined||typeof x==='string'&&x.trim()&&x.length<=2400,'Invalid brief text');
 guard(['one','two','flat'].includes(perspective)&&Number.isFinite(horizon)&&horizon>=0&&horizon<=1,'Invalid perspective or horizon');
 guard(Array.isArray(vanish)&&vanish.length===(perspective==='two'?2:1)&&vanish.every(x=>Number.isFinite(x)&&Math.abs(x)<=20)&&(vanish.length===1||vanish[0]<vanish[1]),'Invalid vanishing point coordinates');
 guard(perspective!=='flat'||opts.horizon===undefined&&opts.vanish===undefined,'Flat view has no perspective guides');
 const geometry=perspective==='flat'?'平面组织，以遮挡、大小差与负形拉开层次。':
  '坐标按画面左上为原点、宽高归一。视平线 y='+horizon+'。'+(perspective==='one'?'正面水平竖直，纵深线汇到 x='+vanish[0]+'。':'竖线平行，左右两组水平退线分别汇向 x='+vanish.join('、')+'。');
 const [label,rule,test,fix,lessons]=lights[key],dir={left:'画面左',right:'画面右',center:'中轴'}[from];
 const environmentRules={
   side:'同向立面同值，棱角处换面，树干用圆柱，落影向对侧并沿地形转折。',
   bottom:'低处灯火照亮檐底和下向面，阳台或枝条往高处投影。上向面收暗。',
   top:'上向面和屋顶先亮，檐下收暗，落影靠近基底。'
 };
 const lightRule=label+'，'+dir+'来光。'+(pure&&environmentRules[key]||rule);
 const [space,blocks,finish,refs]=scene[motif];
 const list=routes[classic?'classic':route],lo=start===undefined?0:list.indexOf(start),hi=list.indexOf(stop);
 guard(lo>=0&&hi>=lo,'Invalid stage range. Follow '+list.join(' → '));
 const supplied=provided===undefined?lo>0:provided;
 guard(typeof supplied==='boolean'&&(supplied||lo===0),'Resume requires a supplied stage');
 const mix=style!==light;
 const intro=[r,subject??(pure?'绘制一幅有明确主景的原创环境插画':'原创兽设完成一个明确动作'),
   lock??(pure?'保留地形、建筑比例与遮挡':'锁定物种、耳尾、眼色、斑纹、动作、服装和道具。'),
   pure?'纯场景，不加角色。'+(a?'简笔彩线，留大块平色。':'轻细线，按距离收边。'):supplied?'原稿五官和姿态优先，保持物件数量与位置。':env?'只用剪影确定角色占位。':f.shape+' '+f.avoid,
   supplied?'保留原幅、方向及所有既有接点，不补造物件。':pure?'':s.layout,
   '不画辅助文字、界面、签名或水印。只交一张同画幅阶段图。'].join(' ');
 const budget=a?'保持整片平色，单阶投影为主。体积只靠少量相邻色和断笔。':'大面概括，交界线有软硬，重点清楚，远处省略。';
 const hue='只借环境色。'+(pure||mix||opts.key!==undefined?'只参考色相和冷暖，不引入新景物或光源。':t.borrow)+' 候选 '+t.swatches.join(' ')+'。显式光位与设定色优先。';
 const camera=supplied?'沿用原透视，若与目标冲突先指出，不重构。':geometry;
 const profileLight=(mix||supplied||pure||a||opts.key!==undefined||opts.from!==undefined)?'':s.light;
 const split='沿固有色建立明暗两组。先大暗面，再检查遮挡者、投影方向和承影面。保留原色，暂不画反光、高光、颗粒或光晕。';
 const volume=a?'只在相接处压一小块，影内回一点环境色。保留一阶轮廓。':'分受光面、转灰面、暗面。先修形体交界，再补窄接触影和弱反光，最亮点留到焦点。';
 const hair=a?'依发束或主要材质走向收一两处折面，保留平色和断笔。':'按发束或主材质走势分大块明暗，反光带随朝向变宽、折断、收尖。遮挡处停笔。';
 const focus=a?'只校对表情与交叠的短线。':'只校对视线与动作落点，衣扣与饰物服从衣料整块。';
 const jobs={
  layout:[space+' '+camera+' 用三块灰试主次和地面。'+(pure?'':'用剪影预留角色、视线和接触点。'),'缩小后主形是否从远景分离？同组退线是否相交在同一消失点？','先改视平线、落点和大形，清掉纹理。',[...(perspective==='one'?[7]:perspective==='two'?[8]:[]),...refs]],
  rough:[f.rough+' 头球接下颌，眼带随转面，肩颈与手势先于刘海配件。用简单体说明朝向。'+camera,f.review[0],'只修眼带、头颈比、手势负形和肩宽，再盖发束。',[1,2,13]],
  ink:[f.ink+' 先过发束和脸的交叉，再清领口、手势与可见五官，删除透视辅助线。',f.review[1],'降低草稿可见度，逐条重接错线，保留有意断笔。',[14]],
  flat:[(pure?'去掉辅助线。以硬边分铺天、地、主物材质，不带投影。':f.flat)+(env?blocks:'')+' 把需变色的区域分开，检查尖角漏白。',pure?'去线后屋顶、墙体或地形是否分得开？':f.review[2],'按前后遮挡补漏，先修遮罩再换色。',pure?refs:env?[15,...refs]:[15]],
  split:[split+profileLight,pure?'同向坡面是否同亮，檐下、拱洞、墙脚投影是否符合光位？':test,pure?'先按朝向重新分面，再沿主光反向检查投影落点。':fix,[...new Set([1,2,...lessons])]],
  volume:[volume,'眯眼后是否仍是原来的两组？同材质的反光能否压在受光面以下？','暂隐高光和反光，先恢复二分，再局部加回。',[9]],
  hair:[hair,'是否出现横贯每一束的发光条或逐根碎毛？','把高光按曲面切开，抹掉背光侧和遮挡处的亮带。',[16]],
  detail:[(pure?'':focus)+(pure||env&&motif!=='free'?finish:''),'最高对比是否落在叙事点？材质边缘是否有远近之分？','弱化非焦点纹理，恢复遮挡次序。',pure?refs:env?[17,...refs]:[17]],
  final:[(classic?[split+profileLight,volume,hair,focus].join(' '):'保持已通过的明暗和形状。')+(pure?'统一天空与地面色温，虚化次要边，明确主景。':f.final),
   pure?'遮掉细节，空间、光向与主景是否成立？':f.review[3],'关掉新增光效。结构错回草稿，光向错回二分，材质错只改局部。',classic?[1,2,...lessons,9,16,17]:pure?refs:[17]]
 };
 const stages=list.slice(lo,hi+1).map((k,i)=>{
   const [task,review,repair,parts]=jobs[k],source=i?list[lo+i-1]+'.png':supplied?'provided':'brief';
   const lit=['split','volume','hair','detail','final'].includes(k);
   const prompt=source==='provided'?'核对原图、画幅和锁定项，直接使用这张底稿。'+intro:
     [i?'只编辑第一张底稿，锁定画幅、左右、数量和动作，不加字。'+(lock||''):'',
      !i?intro:k==='rough'?[subject,f.shape,f.avoid].filter(Boolean).join(' '):'',task,
      k==='layout'?'只画空间大形，角色只作无五官剪影占位。':!pure&&['rough','ink','flat','detail'].includes(k)?'闭眼及遮挡处不补虹膜。':'',
      lit?lightRule:['rough','layout'].includes(k)?'仅规划光向 '+label+' '+dir+'，不做成稿光效。':'',
      k==='split'||classic&&k==='final'?hue:'',lit?budget:''].filter(Boolean).join(' ');
   return {key:k,title:String(lo+i+1).padStart(2,'0')+'  '+titles[k],file:k+'.png',source,prompt,review,repair,lessons:[...new Set(parts)]};
 });
 require('./hand.cjs')(stages,opts.drawing,{style,pure,classic});
 return {version:5,style,light,name:mix?s.name+' × '+t.name:s.name,route,pipeline,motif,ratio:r,registration,start:list[lo],stop,provided:supplied,
  family:f.label,swatches:t.swatches,example:'assets/'+f.example,exampleUse:'旧流程存档，不用作画法参考',studyIndex:'references/studies.md',key,from,lightRule,perspective,geometry:camera,stages};
}
function bind(p,names){
 const slots={};
 for(const role of ['character','look','detail','light']){
  const files=names.filter(n=>{
   if(role!=='detail')return new RegExp('^'+role+'[.](png|jpe?g|webp)$','i').test(n);
   return /^detail-ref[.](png|jpe?g|webp)$/i.test(n)||
     /^detail[.](jpe?g|webp)$/i.test(n)||(p.pipeline==='classic'&&/^detail[.]png$/i.test(n));
  });
  guard(files.length<=1,'Choose one local file for '+role);
  if(files.length)slots[role]=files[0];
 }
 p.references=slots;
 p.referenceNote='原稿定位置，角色图定身份，画法样本仅定笔触，光图仅看分区。';
 for(const s of p.stages){
  if(s.source==='provided'){s.inputs=[s.file];continue}
  const files=[];
  function add(file,role){if(file)files.push({file,role})}
  if(s.source!=='brief')add(s.source,'唯一编辑底稿');
  if(p.route!=='scene')add(slots.character,'只取身份与配色');
  add(slots.look,'只取造型笔触');
  if(['ink','hair','detail','final'].includes(s.key))add(slots.detail,'只看局部笔法');
  if(!['ink','flat'].includes(s.key))add(slots.light,'只看明暗分区');
  s.inputs=files.map(x=>x.file);
  if(files.length)s.prompt=files.map((x,i)=>'图'+(i+1)+' '+x.role).join('，')+'。'+s.prompt;
 }
 return p;
}
module.exports=plan;
module.exports.bindReferences=bind;
if(require.main===module){
 const db=require('../assets/styles.json'),[style,subject,light,ratio,start,key,route,stop]=process.argv.slice(2).map(x=>x==='-'?undefined:x);
 console.log(JSON.stringify(style?plan(db,{style,subject,light,ratio,start,key,route,stop}):db.styles.map(s=>[s.id,s.name,s.use,s.ratio]),null,2));
}
