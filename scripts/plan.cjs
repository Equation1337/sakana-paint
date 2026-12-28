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
 const base=[r,subject,lock,f.shape,s.layout,cross?'采用'+s.name+'的造型、构图和线条，仅借用'+t.name+'的空间用光，原角色色不变。':'','不引入水印、签字、用户界面或未委托的字样。'].filter(Boolean).join(' ');
 const edit='在附带的上阶段原图上编辑。保留画布、耳尖、双眼、接触点与道具坐标，禁止镜像或重构姿态。';
 const prompts=[f.rough+' 只出结构稿。',f.ink+' 此步不铺色。',f.flat+' 此步不加表面反光。',f.final+' '+(cross?'仅借光色与投影，保留主风格的轮廓处理。':'')+t.light+' '+f.avoid];
 return {style:s.id,light:t.id,name:cross?s.name+' × '+t.name:s.name,ratio:r,registration,start,swatches:t.swatches,
   stages:order.map((k,i)=>({file:k+'.png',source:i===offset&&offset?'provided':i?['rough','ink','flat'][i-1]+'.png':'brief',prompt:i===offset&&offset?'沿用提供的原稿，核对画布、身份与接触点，不重新生成。':base+' '+(i?edit:'')+prompts[i]+(i>=2?' 环境备选色（角色设定优先）'+t.swatches.join(' ')+'。':'' )})).slice(offset)}
}
module.exports=plan;
if(require.main===module){
 const db=require('../assets/styles.json');
 const [id,subject,light,ratio,start]=process.argv.slice(2);
 console.log(JSON.stringify(id?plan(db,{style:id,subject,light:light==='-'?undefined:light,ratio,start}):db.styles.map(s=>[s.id,s.name,s.use,s.ratio]),null,2));
}
