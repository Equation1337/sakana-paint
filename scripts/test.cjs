'use strict';
// Offline synthetic fixtures. No network requests, model calls or Photoshop automation.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const check=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{PNG}=require('pngjs');
const db=require('../assets/styles.json'),plan=require('./plan.cjs'),make=b=>plan(db,b);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'st22-v4-'));
let cases=0;
for(const {id:style} of db.styles)for(const key of ['side','diffuse','rembrandt','top','bottom','rim'])
 for(const [route,count] of [['portrait',8],['scene',6],['combined',9]]){
  if(route==='scene'&&key==='rembrandt'){check.throws(()=>make({style,key,route}));continue}
  const p=make({style,key,route});
  check.equal(p.stages.length,count);
  check.equal(p.stages[0].source,'brief');
  p.stages.slice(1).forEach((s,i)=>check.equal(s.source,p.stages[i].file));
  check.equal(p.stages.at(-1).key,'final');
  check(p.stages.find(s=>s.key==='split').prompt.includes(p.lightRule));cases++;
 }
check.equal(cases,136);
check.equal(make({style:'A1',light:'B1'}).key,'diffuse');
check.equal(make({route:'scene',motif:'castle'}).perspective,'two');
for(const b of [{key:'side',from:'center'},{key:'__proto__'},{style:'A5'},{start:'flat',stop:'ink'},
 {start:'flat',provided:false},{start:'layout'},{horizon:1.1},{perspective:'two',vanish:[.7,.3]},
 {pipeline:'classic',route:'scene'},{route:'scene',stop:'hair'},{unknown:1}])check.throws(()=>make(b));
const p=plan.bindReferences(make({start:'flat'}),['look.png','detail.webp','character.jpg','light.png']);
check.deepEqual(p.stages[1].inputs,['flat.png','character.jpg','look.png','light.png']);
check.deepEqual(plan.bindReferences(make({}),['detail.png']).stages.at(-1).inputs,['detail.png']);
check.deepEqual(plan.bindReferences(make({}),['detail.png','detail-ref.png']).stages.at(-1).inputs,['detail.png','detail-ref.png']);
check.deepEqual(plan.bindReferences(make({pipeline:'classic'}),['detail.png']).stages.at(-1).inputs,['flat.png','detail.png']);
check.throws(()=>plan.bindReferences(make({}),['look.png','look.jpg']));
let dir;
function save(name,data){fs.writeFileSync(path.join(dir,name),Buffer.isBuffer(data)?data:JSON.stringify(data))}
function job(name,opts){
 dir=path.join(root,name);fs.mkdirSync(dir);
 const b={ratio:'1:1',...opts};save('brief.json',b);return make(b).stages;
}
function rpc(method,error){
 const r=spawnSync(process.execPath,[path.join(__dirname,'job.cjs'),dir,method],{encoding:'utf8',windowsHide:true});
 check.equal(r.status,error?1:0,method+': '+r.stdout+' '+r.stderr);
 if(error){check.match(r.stdout,error);return}
 return JSON.parse(r.stdout);
}
function png(n,w=128){
 const im=new PNG({width:w,height:128});
 for(let i=0;i<128*w;i++)im.data.set([i%w<64?210:65,90+n*4,120,255],i*4);
 return PNG.sync.write(im);
}
const full=job('combined',{route:'combined',style:'B1',motif:'lake',key:'top'});
check.equal(rpc('ps_styles').length,8);
check.equal(rpc('ps_plan').stages.length,9);
check.equal(rpc('ps_next').next.key,'layout');
rpc('ps_lights',/flat.png/);
full.forEach((s,i)=>save(s.file,png(i)));
const studies=rpc('ps_lights').studies;
check.equal(studies.length,6);
check(studies.every(x=>x.study.source==='flat.png'&&x.study.key==='split'));
const probes=[{label:'屋面',lit:[.2,.5],shade:[.8,.5]}];
save('values.json',probes);
check.equal(rpc('ps_values').status,'within-guide');
save('values.json',[{...probes[0],lit:[.8,.5],shade:[.2,.5]}]);
check.equal(rpc('ps_next').status,'review');
save('values.json',probes);
save('landmarks.json',{layout:{a:[.2,.2],b:[.4,.4]},rough:{a:[.24,.2],b:[.4,.4]}});
check.equal(rpc('ps_review').status,'review');
save('landmarks.json',{layout:{a:[.2,.2],b:[.4,.4]},rough:{a:[.21,.2],b:[.4,.4]}});
check.equal(rpc('ps_next').status,'files-ready');
const points=[[.1,.1],[.35,.1],[.35,.4],[.1,.4]];
save('regions.json',[{label:'屋顶',points}]);
save('glazes.json',[{label:'阴影',points,mode:'multiply',color:'556677',opacity:12,feather:.01}]);
check.equal(rpc('ps_check').layers,13);
check.equal(rpc('ps_prepare').status,'pending');
new vm.Script(fs.readFileSync(path.join(dir,'run.jsx'),'utf8').replace(/^.*#target photoshop/,''));
check.equal(rpc('ps_collect').status,'pending');
rpc('ps_prepare',/new job/);
check.equal(rpc('ps_portable').groups,9);
check.equal(rpc('ps_verify').layers,13);
for(const [name,opts,len] of [
 ['castle',{route:'scene',motif:'castle'},6],['ink',{start:'ink',stop:'ink'},1],
 ['relight',{style:'B2',start:'flat',stop:'volume',key:'bottom'},3],['classic',{pipeline:'classic'},4],
 ['late',{start:'hair'},3],['final',{start:'final'},1]]){
 const stages=job(name,opts);
 check.equal(rpc('ps_next').status,opts.start?'provide':'draw');
 stages.forEach((s,i)=>save(s.file,png(i+1)));
 check.equal(rpc('ps_portable').comps,len);
 check.equal(rpc('ps_verify').groups,len);
 if(name==='castle')check.equal(rpc('ps_lights').studies.length,5);
}
job('bad',{});
save('ink.png',png(2));rpc('ps_next',/earlier/);
save('rough.png',png(2));rpc('ps_check',/Duplicate/);
save('rough.png',png(1,132));rpc('ps_next',/ratio/);
save('rough.png',png(1,129));rpc('ps_next',/dimensions/);
save('rough.png',png(1));rpc('ps_check',/Missing stage/);
console.log(JSON.stringify({status:'ok',cases,portable:7,photoshopFixture:path.join(root,'combined')}));
