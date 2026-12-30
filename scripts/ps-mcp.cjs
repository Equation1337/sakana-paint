'use strict';
// Scoped Photoshop stdio MCP. Never accepts code, shell text or user paths in tool arguments.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),rl=require('node:readline');
const root=fs.realpathSync(process.argv[2]||process.cwd()), join=n=>path.join(root,n);
function check(ok,err){if(!ok)throw Error(err)}
function input(name,max=128*1024*1024){
  let f=join(name),s=fs.lstatSync(f);
  check(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max,'Invalid local input: '+name);
  return fs.readFileSync(f)
}
const read=n=>input(n,32768).toString('utf8').replace(/^\uFEFF/,'');
function put(n,src){fs.writeFileSync(join(n),src,{flag:'wx',encoding:'utf8'})}
function sha(b){return crypto.createHash('sha256').update(b).digest('hex')}
function png(b){
  check(b.length>32&&b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.toString('ascii',12,16)==='IHDR'&&b[24]===8&&[2,6].includes(b[25]),'Expected an 8-bit RGB/RGBA PNG');
  const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
  check(w*h<=24000000&&w<=10000&&h<=10000&&w*h>0,'Canvas exceeds this batch profile');
  return [w,h]
}
const db=require('../assets/styles.json'),plan=require('./plan.cjs');
function makePlan(overrides={}){
  const brief=fs.existsSync(join('brief.json'))?JSON.parse(read('brief.json')):{};
  const files=fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.name);
  return plan.bindReferences(plan(db,Object.keys(overrides).length?{...brief,...overrides}:brief),files)
}
function progress(brief){
  const sizes=[],hashes={},done=[],remaining=[];
  let w,h;
  const [rw,rh]=brief.ratio.split(':').map(Number),trim=brief.registration==='trim-edge';
  for(const stage of brief.stages){
    if(!fs.existsSync(join(stage.file))){remaining.push(stage);continue}
    check(!remaining.length,'Missing earlier stage: '+remaining[0]?.file);
    const bytes=input(stage.file),[x,y]=png(bytes);
    check(Math.abs(x*rh-y*rw)<=Math.max(rh,rw)*(trim?4:1),'Canvas ratio differs from '+brief.ratio+' at '+stage.file);
    if(!w){w=x;h=y} sizes.push([x,y]);w=Math.min(w,x);h=Math.min(h,y);
    const hash=sha(bytes);
    check(!Object.values(hashes).includes(hash),'Duplicate stage: '+stage.file);
    hashes[stage.key]=hash;done.push(stage.file);
  }
  for(const [x,y] of sizes)check(x-w<=(trim?Math.min(3,w*0.005):0)&&y-h<=(trim?Math.min(3,h*0.005):0),'Stage dimensions differ. Re-align before compositing.');
  return {w,h,sizes,hashes,done,remaining};
}
function review(p){return require('./review.cjs')(p,fs.existsSync(join('landmarks.json'))?JSON.parse(read('landmarks.json')):null)}
function values(p){
  return require('./values.cjs')(p,fs.existsSync(join('values.json'))?JSON.parse(read('values.json')):null,
    n=>fs.existsSync(join(n))?input(n):null);
}
function next(){
  const p=makePlan(),{done,remaining}=progress(p),last=p.stages[done.length-1];
  const marks=review(p),tone=values(p);
  check(!marks.results||marks.results.length<=done.length,'Landmarks run ahead of the images');
  const warnings=[...(marks.results||[]).filter(m=>m.warnings.length),...(tone.results||[]).filter(m=>m.warning)];
  const stage=remaining[0]||null;
  return {status:warnings.length?'review':stage?stage.source==='provided'?'provide':'draw':'files-ready',
    done,manual:last?{file:last.file,review:last.review,repair:last.repair,study:last.study}:null,warnings,next:stage};
}
function lights(){
  const p=makePlan(),{hashes}=progress(p);
  check(hashes.flat,'Supply flat.png on the selected route before light studies');
  const studies=[];
  for(const key of ['diffuse','side','rembrandt','rim','bottom','top']){
    if(key==='rembrandt'&&p.route==='scene')continue;
    const from=p.from==='center'&&['side','rembrandt'].includes(key)?'left':p.from;
    const changes={start:'flat',provided:true,stop:'split',pipeline:'full',key,from};
    const study=makePlan(changes).stages[1];
    studies.push({folder:key,changes,study});
  }
  return {base:'flat.png',sha256:hashes.flat,note:'各用新目录和同一张平涂。更换光位时移除冲突的光图和旧光向文字。',studies};
}
function inspect(){
  const brief=makePlan(),{w,h,hashes,sizes,remaining}=progress(brief);
  check(!remaining.length,'Missing stage: '+remaining[0]?.file);
  const parts=fs.existsSync(join('regions.json'))?JSON.parse(read('regions.json')):[];
  check(Array.isArray(parts)&&parts.length<=16,'Invalid region list');
  const glazes=fs.existsSync(join('glazes.json'))?JSON.parse(read('glazes.json')):[];
  check(Array.isArray(glazes)&&glazes.length<=6,'Invalid lighting list');
  const labels=new Set();
  for(const r of parts.concat(glazes)){
    check(r&&typeof r.label==='string'&&/^[\p{L}\p{N} ·_-]{1,42}$/u.test(r.label)&&Array.isArray(r.points)&&r.points.length>=3&&r.points.length<=96,'Bad region');
    let area=0;
    for(const p of r.points)check(Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'Use normalized points');
    r.points.forEach(([x,y],i)=>{const p=r.points[(i+1)%r.points.length];area+=x*p[1]-y*p[0]});
    check(Math.abs(area)*w*h>8&&Math.abs(area)<1.98,'Degenerate region');
    check(!labels.has(r.label),'Repeated label');labels.add(r.label);
    const glaze=glazes.includes(r),keys=glaze?['label','points','mode','color','opacity','feather']:['label','points'];
    if(glaze) check(['multiply','screen'].includes(r.mode)&&typeof r.color==='string'&&/^[A-Fa-f0-9]{6}$/.test(r.color)&&Number.isFinite(r.opacity)&&r.opacity>=1&&r.opacity<=60&&Number.isFinite(r.feather)&&r.feather>=0&&r.feather<=0.12,'Bad lighting settings');
    check(Object.keys(r).every(k=>keys.includes(k)),'Extra keys in region')
  }
  check(brief.stop==='final'||(!parts.length&&!glazes.length),'Regions and glazes require final');
  const stages=brief.stages.map(({key,title})=>({key,title}));
  const under=brief.stop==='final'&&stages.length>1?(stages.some(s=>s.key==='flat')?'flat':stages.at(-2).key):null;
  check(!parts.length||under,'Regions require a prior stage');
  const {start,stop,style,light,key,from,registration,route,pipeline}=brief;
  const profile={start,stop,style,light,key,from,registration,route,pipeline};
  const layers=stages.length+Number(stages.some(s=>s.key==='ink'))+Number(!!under)+parts.length+glazes.length;
  return {w,h,hashes,parts,glazes,profile,sizes,stages,under,layers}
}
function prepare(){
  const j={...inspect(),id:crypto.randomBytes(12).toString('hex')};
  for(let f of ['run.jsx','job.json','ST22.psd','ST22.png','receipt.txt'])check(!fs.existsSync(join(f)),'Use a new job folder. Found '+f);
  const code=fs.readFileSync(path.join(__dirname,'paint.jsx'),'utf8');
  check(code.includes('/*ST22_JOB*/null'),'Template mismatch');
  check(Buffer.byteLength(JSON.stringify(j))<=32000,'Reduce polygon count');
  put('job.json',JSON.stringify(j));put('run.jsx','\ufeff'+code.replace('/*ST22_JOB*/null',()=>JSON.stringify(j)));
  return {status:'pending',script:join('run.jsx'),id:j.id,canvas:[j.w,j.h],parts:j.parts.length,glazes:j.glazes.length,profile:j.profile}
}
function collect(){
  const j=JSON.parse(read('job.json')),now=inspect();
  for(const k of Object.keys(now))check(JSON.stringify(j[k])===JSON.stringify(now[k]),'Job changed: '+k);
  if(!fs.existsSync(join('receipt.txt')))return {status:'pending',script:join('run.jsx')};
  const nr=now.stages.length,nl=now.layers;
  const [s,id,version,w,h,stat]=read('receipt.txt').trim().split('|');check(j.id===id,'Wrong task');
  if(s!=='OK')throw Error('Photoshop '+decodeURIComponent(version)+' line '+h+': '+decodeURIComponent(w));
  check(+w===j.w&&+h===j.h&&stat===[nr,nr,nl].join(','),'Unexpected stage structure '+stat);
  const a=input('ST22.psd',1024*1024*1024), b=input('ST22.png');
  check(a.toString('ascii',0,4)==='8BPS'&&a.readUInt16BE(4)===1&&a.readUInt32BE(14)===+h&&a.readUInt32BE(18)===+w&&a.readUInt16BE(22)===8&&a.readUInt16BE(24)===3,'PSD header mismatch');
  check(png(b).join(',')===[w,h].join(','),'PNG size mismatch');
  return {status:'verified',photoshop:decodeURIComponent(version),canvas:[+w,+h],groups:nr,comps:nr,layers:nl,glazes:now.glazes.length,profile:now.profile,psd:join('ST22.psd'),png:join('ST22.png'),sha256:[sha(a),sha(b)]}
}
const ops={
 ps_styles:()=>db.styles,ps_plan:makePlan,ps_next:next,ps_lights:lights,
 ps_review:()=>review(makePlan()),ps_values:()=>{const p=makePlan();progress(p);return values(p)},
 ps_check:inspect,ps_prepare:prepare,ps_collect:collect,
 ps_portable:()=>require('./portable.cjs')(inspect(),input,join),
 ps_verify:()=>require('./portable.cjs')(inspect(),input,join,true),
 ps_patch:()=>require('./patch.cjs')(progress(makePlan()).done.at(-1),{input,png,put,sha})
};
const desc=[
 'List eight drawing styles.', 'Plan the ordered drawing edits, review checks and input roles.',
 'Read the completed prefix and provide the next edit or review warning.',
 'Plan independent light studies from the same existing flat image.',
 'Compare manually placed landmarks.', 'Compare marked lit/shaded point pairs using local PNGs.',
 'Check stage sizes, format, digests, regions and export structure.',
 'Create the local JSX job for Photoshop.', 'Check Photoshop reopen receipt and both exports.',
 'Build and check an offline PSD and PNG.', 'Recheck the offline outputs against the stage files.',
  'Apply candidate.png inside mask.png on the latest stage. Verify protected pixels and save a new patched.png.'
];
function rpc(m){
  const {id,method,params:p={}}=m; if(id===undefined)return;
  let reply={jsonrpc:'2.0',id};
  function error(code,message){return {...reply,error:{code,message}}}
  if(m.jsonrpc!=='2.0')return error(-32600,'Invalid Request');
  if(method==='initialize')reply.result={protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(p.protocolVersion)?p.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'shengtu22-photoshop',version:'5.0.0'}};
  else if(method==='ping')reply.result={};
  else if(method==='tools/list')reply.result={tools:Object.keys(ops).map((name,i)=>({name,description:desc[i],inputSchema:{type:'object',properties:{},additionalProperties:false}}))};
  else if(method==='tools/call'){
    if(!Object.hasOwn(ops,p.name)||Object.keys(p.arguments||{}).length)return error(-32602,'Unknown tool or nonempty arguments');
    try{reply.result={content:[{type:'text',text:JSON.stringify(ops[p.name]())}]}}
    catch(e){reply.result={isError:true,content:[{type:'text',text:e.message}]}}
  }else return error(-32601,'Unknown method');
  return reply
}
rl.createInterface({input:process.stdin,crlfDelay:Infinity}).on('line',line=>{
  if(!line.trim())return;
  let out;try{out=rpc(JSON.parse(line))}catch{out={jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}}
  if(out)process.stdout.write(JSON.stringify(out)+'\n')
})
