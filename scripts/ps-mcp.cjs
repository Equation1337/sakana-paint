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
function makePlan(){
  const brief=fs.existsSync(join('brief.json'))?JSON.parse(read('brief.json')):{};
  const files=fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.name);
  return plan.bindReferences(plan(db,brief),files)
}
function inspect(){
  const sizes=[],brief=makePlan(),offset=['rough','ink','flat'].indexOf(brief.start);
  let w,h,hashes={};
  for(const stage of ['rough','ink','flat','final'].slice(offset)){
    const bytes=input(stage+'.png'),[x,y]=png(bytes);
    if(!w){w=x;h=y} sizes.push([x,y]);w=Math.min(w,x);h=Math.min(h,y);
    hashes[stage]=sha(bytes)
  }
  const trim=brief.registration==='trim-edge';
  for(const [x,y] of sizes)check(x-w<=(trim?Math.min(3,w*0.005):0)&&y-h<=(trim?Math.min(3,h*0.005):0),'Stage dimensions differ. Re-align before compositing.');
  check(new Set(Object.values(hashes)).size===4-offset,'Duplicated stages. Check the inputs.');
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
  const profile={start:brief.start,style:brief.style,light:brief.light,registration:brief.registration};
  return {w,h,hashes,parts,glazes,profile,sizes,offset}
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
  check(JSON.stringify(now.hashes)===JSON.stringify(j.hashes)&&JSON.stringify(now.parts)===JSON.stringify(j.parts),'Input changed');
  check(JSON.stringify(j.glazes||[])===JSON.stringify(now.glazes)&&(!j.profile||JSON.stringify(j.profile)===JSON.stringify(now.profile)),'Lighting or style changed');
  if(!fs.existsSync(join('receipt.txt')))return {status:'pending',script:join('run.jsx')};
  const nr=4-now.offset, nl=6+now.parts.length+now.glazes.length-[0,1,3][now.offset];
  const [s,id,version,w,h,stat]=read('receipt.txt').trim().split('|');check(j.id===id,'Wrong task');
  if(s!=='OK')throw Error('Photoshop '+decodeURIComponent(version)+' line '+h+': '+decodeURIComponent(w));
  check(+w===j.w&&+h===j.h&&stat===[nr,nr,nl].join(','),'Unexpected stage structure '+stat);
  const a=input('ST22.psd',1024*1024*1024), b=input('ST22.png');
  check(a.toString('ascii',0,4)==='8BPS'&&a.readUInt16BE(4)===1&&a.readUInt32BE(14)===+h&&a.readUInt32BE(18)===+w&&a.readUInt16BE(22)===8&&a.readUInt16BE(24)===3,'PSD header mismatch');
  check(png(b).join(',')===[w,h].join(','),'PNG size mismatch');
  return {status:'verified',photoshop:decodeURIComponent(version),canvas:[+w,+h],groups:nr,comps:nr,layers:nl,glazes:now.glazes.length,profile:now.profile,psd:join('ST22.psd'),png:join('ST22.png'),sha256:[sha(a),sha(b)]}
}
const ops={ps_check:inspect,ps_prepare:prepare,ps_collect:collect,ps_styles:()=>db.styles,ps_plan:makePlan,ps_review:()=>require("./review.cjs")(makePlan(),fs.existsSync(join("landmarks.json"))?JSON.parse(read("landmarks.json")):null),ps_portable:()=>require('./portable.cjs')(inspect(),input,join),ps_verify:()=>require('./portable.cjs')(inspect(),input,join,true)};
const desc=['Validate the supplied aligned local PNG stages and optional region polygons.','Create one fixed Photoshop job. Run its JSX inside Photoshop before collecting.','Verify the Photoshop re-open receipt and both exports.','List the available eight rendering profiles.','Map optional local reference roles, sequential art prompts and visual checks.','Compare manually marked landmarks, independent of the PSD checks.','Write and verify local PSD and PNG with no Photoshop host.','Verify existing portable PSD and PNG against stage files.'];
function rpc(m){
  const {id,method,params:p={}}=m; if(id===undefined)return;
  let reply={jsonrpc:'2.0',id};
  function error(code,message){return {...reply,error:{code,message}}}
  if(m.jsonrpc!=='2.0')return error(-32600,'Invalid Request');
  if(method==='initialize')reply.result={protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(p.protocolVersion)?p.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'shengtu22-photoshop',version:'3.0.0'}};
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
