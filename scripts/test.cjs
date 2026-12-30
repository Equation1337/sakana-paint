'use strict';
// Offline synthetic fixtures. No network requests, model calls or Photoshop automation.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const check=require('node:assert/strict'),{spawnSync}=require('node:child_process'),{PNG}=require('pngjs');
const db=require('../assets/styles.json'),plan=require('./plan.cjs'),make=b=>plan(db,b);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'st22-v5-'));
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

const notes=fs.readFileSync(path.join(__dirname,'../references/studies.md'),'utf8');
const entries=new Set(Array.from(notes.matchAll(/^\| ([FGHPC]\d+) \[/gm),m=>m[1]));
check.equal(entries.size,46);
check.equal((notes.match(/\?p=\d+&t=\d+/g)||[]).length,137);
for(const {id:style} of db.styles){
 for(const route of ['portrait','scene','combined']){
  const p=make({style,route});
  check.equal(p.version,5);
  for(const s of p.stages){
   check(s.study.length>0&&s.study.every(id=>entries.has(id)));
   if(route==='scene')check(!s.prompt.includes('眼睑'));
  }
 }
}
const sample=make(require('../assets/combined-brief.json'));
check(sample.stages[0].prompt.includes('远处桥栏'));
check(sample.stages[1].prompt.includes('近趾压住'));
check(sample.stages[2].prompt.includes('披肩处压出短折'));
check(!sample.stages[5].prompt.includes('候选'));
check(!sample.stages.at(-1).prompt.includes('披肩处压出短折'));
check(!make({start:'final',drawing:{rest:'保持安静'}}).stages[0].prompt.includes('保持安静'));
for(const drawing of [null,[],true,{rest:1},{typo:''},{fur:' '},{gesture:'长'.repeat(161)}])
 check.throws(()=>make({drawing}),/drawing/);
check.throws(()=>make({route:'scene',drawing:{expression:'睁眼'}}),/scene/);
job('repair',{style:'B1',start:'final',stop:'final'});
rpc('ps_patch',/Missing base/);
const before=png(1);
save('final.png',before);
save('candidate.png',png(6,129));rpc('ps_patch',/dimensions/);
save('candidate.png',png(6));save('mask.png',png(1));rpc('ps_patch',/opaque RGB/);
const mask=PNG.sync.read(before);
function shades(a,b,c=255){
 for(let i=0;i<mask.data.length;i+=4){
  const w=i===0?b:i===4?c:a;
  mask.data.set([w,w,w,255],i);
 }
 save('mask.png',PNG.sync.write(mask));
}
shades(255,255);rpc('ps_patch',/protected black/);
shades(0,0,0);rpc('ps_patch',/protected black/);
shades(0,128);
save('candidate.png',before);rpc('ps_patch',/No change/);
save('candidate.png',png(6));
const out=rpc('ps_patch');
check.equal(out.status,'proposal');
check.equal(out.outsideChanged,0);check.equal(out.changedPixels,2);
const patched=PNG.sync.read(fs.readFileSync(path.join(dir,out.output))).data;
check.deepEqual(patched.subarray(8),PNG.sync.read(before).data.subarray(8));
check.equal(patched[1],104);check.equal(patched[5],114);
check.deepEqual(fs.readFileSync(path.join(dir,'final.png')),before);
rpc('ps_patch',/EEXIST/);
job('partial',{style:'A2'});
save('rough.png',png(1));save('ink.png',png(2));shades(0,128);
const transparent=PNG.sync.read(png(5));transparent.data[3]=0;
save('candidate.png',PNG.sync.write(transparent));
check.equal(rpc('ps_patch').base,'ink.png');
const alpha=PNG.sync.read(fs.readFileSync(path.join(dir,'patched.png'))).data;
check.equal(alpha[1],98);check.equal(alpha[3],127);
check.equal(rpc('ps_next').next.key,'flat');

console.log(JSON.stringify({status:'ok',cases,lessons:entries.size,patchJobs:2,portable:7,photoshopFixture:path.join(root,'combined')}));
