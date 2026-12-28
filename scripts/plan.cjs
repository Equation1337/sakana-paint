'use strict';
// The same pure planner powers both the offline selector and the MCP.
function plan(db,opts={}){
 if(!opts||typeof opts!=='object'||Array.isArray(opts))throw Error('Expected a brief object');
 const {style=db.default,subject='原创兽设角色完成一次清晰的行动',lock='以设定图为准，锁定耳型、双眼、毛色、尾数、服装和道具',ratio,light,start='rough',registration='strict'}=opts;
 const keys=['style','subject','lock','ratio','light','start','registration'];
 if(Object.keys(opts).some(k=>!keys.includes(k)))throw Error('Unexpected brief field');
 const order=['rough','ink','flat','final'],offset=order.indexOf(start);
 if(offset<0||offset>2)throw Error('Start at rough, ink or flat');
 const find=id=>{const s=db.styles.find(x=>x.id===id);if(!s)throw Error('Unknown style. Use '+db.styles.map(s=>s.id).join(', '));return s};
 const s=find(style), t=light===undefined?s:find(light);
 if(!['strict','trim-edge'].includes(registration))throw Error('Use strict or trim-edge');
 if(![subject,lock].every(x=>typeof x==='string'&&x.trim()&&x.length<=2400))throw Error('Empty or oversized brief');
 const f=db.families[s.id[0]],r=ratio===undefined?s.ratio:ratio;
 if(typeof r!=='string'||!/^([1-9][0-9]{0,3}):([1-9][0-9]{0,3})$/.test(r))throw Error('Use a positive W:H ratio');
 const cross=s.id!==t.id;
 const lightOnly=(cross||offset>0)?t.borrow:t.light;
 const resume=offset>0;
 const styleShape=resume?'沿用原稿轮廓、表情、瞳形和场景，不新增背景物件。仅处理已有可见区域。':f.shape;
 const base=[r,subject,lock,styleShape,resume?'':s.layout,resume?'':f.avoid,
  '仅从画法样本读形与笔触，角色设定优先。不要照搬样本角色、字样、叠图和界面。'].join(' ');
 const edit='编辑第一张阶段图。保留画布、双眼、动作接点与物件位置，不镜像。';
 const steps=[f.rough+' 只出结构稿。',f.ink,f.flat,f.final+' '+lightOnly];
 const sources=['brief','rough.png','ink.png','flat.png'];
 return {
  style:s.id,light:t.id,name:cross?s.name+' × '+t.name:s.name,ratio:r,registration,start,
  family:f.label,swatches:t.swatches,example:'assets/'+f.example,
  stages:order.map((k,i)=>{
   const provided=i===offset&&offset>0;
   const source=provided?'provided':sources[i];
   const path=k+'.png';
   const extra=i>=2?' 仅用于环境的候选色 '+t.swatches.join(' ')+'。':'';
   const prompt=provided?'核对用户原稿的画布、身份与动作，保持原件。':
    [i?edit:'',base,steps[i],extra,"闭眼、眼罩或特殊瞳形保持原样，眼部细节仅适用于可见区域。"].filter(Boolean).join(' ');
   return {file:path,source,prompt,review:f.review[i],
    repair:provided?'沿用原稿，按委托范围处理。':'保留其他部位，先在当前阶段局部修正。若错误来自前稿，回到首次出错处。'};
  }).slice(offset)
 };
}

// Only list the fixed local reference slots. No outbound calls or file uploads.
function bind(plan,names){
 const slots={};
 for(const role of ['character','look','detail','light']){
  const files=names.filter(n=>new RegExp('^'+role+'[.](png|jpe?g|webp)$','i').test(n));
  if(files.length>1)throw Error('Choose one local file for '+role);
  if(files.length)slots[role]=files[0];
 }
 plan.references=slots;
 plan.referenceNote=slots.look?'画法取自 look。':'如有对话画稿，优先使用。同组示例仅供观察笔触，不能替换设定。';
 for(const stage of plan.stages){
  const n=stage.file;
  if(stage.source==='provided'){stage.inputs=[n];continue}
  const files=[];
  function add(file,role){if(file)files.push({file,role})}
  if(stage.source!=='brief')add(stage.source,'唯一编辑底稿，锁位置');
  add(slots.character,'只取身份与配色');
  add(slots.look,'只取造型、眼部和笔触');
  if(n!=='flat.png')add(slots.detail,'局部笔法补充');
  if(n==='final.png'||n==='rough.png')add(slots.light,'只看明暗分区');
  stage.inputs=files.map(x=>x.file);
  if(files.length)stage.prompt=files.map((x,i)=>'图'+(i+1)+' '+x.role).join('，')+'。'+stage.prompt;
 }
 return plan;
}
module.exports=plan;
module.exports.bindReferences=bind;
if(require.main===module){
 const db=require('../assets/styles.json');
 const [id,subject,light,ratio,start]=process.argv.slice(2);
 console.log(JSON.stringify(id?plan(db,{style:id,subject,light:light==='-'?undefined:light,ratio,start}):db.styles.map(s=>[s.id,s.name,s.use,s.ratio]),null,2));
}
