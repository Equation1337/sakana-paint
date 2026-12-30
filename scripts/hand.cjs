'use strict';
// Lesson IDs point to references/studies.md. These do not replace the light-course numbers.
const fields={
 focus:'第一眼',rest:'主动省略处',gesture:'动势',contact:'遮挡与受力',expression:'眼神与口角',fur:'毛束转折'
};
const cues={
 layout:['focus rest gesture','拿掉所有小物。用背景的空隙衬出主形，避开相切。','缩到掌心大，最显眼的缺口在哪里？','先挪背景大形，别沿主物补白边。','P40 G18 G73'],
 rough:['gesture contact expression','定格最能说明动作的一刻。让承重侧与放松侧不同。可见的腕先接掌面，再包指组，接物时先画物再画压住它的趾。','遮住配件，视线仍有去处吗？从肩到掌能否追通？临时翻转，眼睛大小差能否由转面解释？再翻回。','只改肩胯轴、掌楔、指组遮挡或上睑斜率，别先补毛。','F1 F4 F5 F7 F18 F19 H53 P191'],
 ink:['contact fur','交叉处让前物线连贯，后物线到此收笔。外弧先走长线，折向处才短叠。','盖住色层，凭收笔能否辨认谁压谁？','去掉平行双边，找回受压短线与未分叉长段。','G5 G7 G47 H69 F10'],
 flat:['focus rest','暂时去线看大色形。点色集中在故事发生处，背景相邻色合并。','把画面想成几张剪纸，焦点和陪衬能分开吗？','撤掉争抢视线的小色点。','C2 C5 P17'],
 split:['focus rest','每片投影都要有遮挡物和承影面。别用均匀撒点交代环境。','关掉小光斑，视线还能落到主形吗？','先删除解释不了来路的碎光，连起同向暗面。','P48 G73 C26'],
 volume:['contact rest','同材质的亮暗先成对。窄暗只给受压处，远离接触面让边松开。','暗部里是否冒出抢眼的第二个亮面？','把反光归回暗组，过渡只留在转面。','C18 P115'],
 hair:['fur rest','先找根、转面和梢。保留完整外弧，只在遮挡或回折处叠副束。深色看整带反光，浅色留底。衣褶来自拉、压、垂。','额发、颊边、尾尖是否在重复同一排锯齿？','抹掉等距三角和逐束白尖，按各自的受力重选分叉点。','F10 H69 H73 C8 C10 C31'],
 detail:['focus rest expression contact','只处理妨碍阅读的局部。先减弱陪衬的硬边，再判断焦点是否还缺一笔。','手遮去最亮的反光，故事还读得出来吗？','撤回过亮配件与重复装饰，勿全画面锐化。','G76 P115 P199'],
 final:['focus rest','回到实际展示尺寸，保留已成立的形和笔触。只减去抢眼的旁枝，不统一抛光、加粒子或做旧。','看一眼再移开，记住的是动作还是材质？','优先恢复上一步的长线和大色块，局部补丁代替整图重绘。','G73 G76 P115']
};
const styleNotes={
 A1:'贴纸缩到图标看上睑与嘴角。保留脸边空隙。',
 A2:'用相接或将接的两个形讲动作，留爪间负形。',
 A3:'暗底保住脸与爪的整形。彩边只在离光近的短段出现。',
 A4:'让地面托住角色。远处保持一片静色。',
 B1:'先读林荫大暗面。让一处树隙把视线带到动作，远叶只留几块。',
 B2:'并起水天亮部，用暗形托住主角。水纹越远越省。',
 B3:'让暗处的局部轮廓融进背景。只在光源触及处找回边线。',
 B4:'以主视图的动势和线重统领图版。副视图只交代新增信息，单图不加分格。'
};
module.exports=function(stages,drawing={}, {style,pure,classic}){
 if(!drawing||Array.isArray(drawing)||typeof drawing!=='object')throw Error('Expected drawing object');
 for(const [k,v] of Object.entries(drawing)){
  if(!Object.hasOwn(fields,k)||typeof v!=='string'||!v.trim()||v.length>160)throw Error('Invalid drawing field: '+k);
  if(pure&&['fur','expression'].includes(k))throw Error('Character cue in scene: '+k);
 }
 for(const s of stages){
  let [use,paint,look,repair,refs]=cues[s.key];
  const a=style[0]==='A';
  if(s.key==='rough'){
   paint+=a?'先试眼轴、嘴角与颊弧，保留物种最醒目的折角。':'眼带沿头球转过去，远眼收窄。上睑的开合和嘴角的方向随动作改变。';
   refs+=a?' F9 G40':' H5 F2';
  }
  if(s.key==='detail'&&!pure){
   paint+=a?'让一个短笔说明表情。':'睁眼时先用上睑和虹膜方向定眼神。仅在确有反射时留亮点。';
   refs+=a?' G40':' C6';
  }
  if(s.key==='final'&&classic){use+=' contact expression fur';refs+=' F10 P48 H69'}
  const note=use.split(' ').filter(k=>Object.hasOwn(drawing,k)).map(k=>fields[k]+'「'+drawing[k].trim()+'」').join('，');
  s.study=refs.split(' ');
  s.review+=' '+look+(note?' 对照'+note+'。':'');
  s.repair+=' '+repair;
  if(s.source==='provided')continue;
  const styleCue=!pure&&s.key==='rough'?styleNotes[style]:'';
  s.prompt+=' '+paint+styleCue+(note?' '+note+'。':'');
 }
};
