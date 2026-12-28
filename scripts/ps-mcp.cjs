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
function inspect(){
  let w,h,hashes={};
  for(const stage of ['rough','ink','flat','final']){
    const bytes=input(stage+'.png'),[x,y]=png(bytes);
    if(!w){w=x;h=y}check(x===w&&y===h,'Stage dimensions differ: '+stage);
    hashes[stage]=sha(bytes)
  }
  check(new Set(Object.values(hashes)).size===4,'Duplicated stages. Check the inputs.');
  const parts=fs.existsSync(join('regions.json'))?JSON.parse(read('regions.json')):[];
  check(Array.isArray(parts)&&parts.length<=16,'Invalid region list');
  for(const r of parts){
    check(r&&typeof r.label==='string'&&/^[\p{L}\p{N} ·_-]{1,42}$/u.test(r.label)&&Array.isArray(r.points)&&r.points.length>=3&&r.points.length<=96,'Bad region');
    let area=0;
    for(const p of r.points)check(Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'Use normalized points');
    r.points.forEach(([x,y],i)=>{const p=r.points[(i+1)%r.points.length];area+=x*p[1]-y*p[0]});
    check(Math.abs(area)*w*h>8&&Math.abs(area)<1.98,'Degenerate region');
    check(Object.keys(r).every(k=>['label','points'].includes(k)),'Extra keys in region')
  }
  return {w,h,hashes,parts}
}
function prepare(){
  const j={...inspect(),id:crypto.randomBytes(12).toString('hex')};
  for(let f of ['run.jsx','job.json','ST22.psd','ST22.png','receipt.txt'])check(!fs.existsSync(join(f)),'Use a new job folder. Found '+f);
  const code=fs.readFileSync(path.join(__dirname,'paint.jsx'),'utf8');
  check(code.includes('/*ST22_JOB*/null'),'Template mismatch');
  put('job.json',JSON.stringify(j));put('run.jsx','\ufeff'+code.replace('/*ST22_JOB*/null',()=>JSON.stringify(j)));
  return {status:'pending',script:join('run.jsx'),id:j.id,canvas:[j.w,j.h],parts:j.parts.length}
}
function collect(){
  const j=JSON.parse(read('job.json')),now=inspect();
  check(JSON.stringify(now.hashes)===JSON.stringify(j.hashes)&&JSON.stringify(now.parts)===JSON.stringify(j.parts),'Input changed');
  if(!fs.existsSync(join('receipt.txt')))return {status:'pending',script:join('run.jsx')};
  const [s,id,version,w,h,stat]=read('receipt.txt').trim().split('|');check(j.id===id,'Wrong task');
  if(s!=='OK')throw Error('Photoshop '+decodeURIComponent(version)+' line '+h+': '+decodeURIComponent(w));
  check(+w===j.w&&+h===j.h&&stat==='4,4,'+(6+j.parts.length),'Unexpected stage structure '+stat);
  const a=input('ST22.psd',1024*1024*1024), b=input('ST22.png');
  check(a.toString('ascii',0,4)==='8BPS'&&a.readUInt16BE(4)===1&&a.readUInt32BE(14)===+h&&a.readUInt32BE(18)===+w&&a.readUInt16BE(22)===8&&a.readUInt16BE(24)===3,'PSD header mismatch');
  check(png(b).join(',')===[w,h].join(','),'PNG size mismatch');
  return {status:'verified',photoshop:decodeURIComponent(version),canvas:[+w,+h],groups:4,comps:4,layers:6+j.parts.length,psd:join('ST22.psd'),png:join('ST22.png'),sha256:[sha(a),sha(b)]}
}
const ops={ps_check:inspect,ps_prepare:prepare,ps_collect:collect};
const desc=['Validate the four aligned local PNG stages and optional region polygons.','Create one fixed Photoshop job. Run its JSX inside Photoshop before collecting.','Verify the Photoshop re-open receipt and both exports.'];
function rpc(m){
  const {id,method,params:p={}}=m; if(id===undefined)return;
  let reply={jsonrpc:'2.0',id};
  function error(code,message){return {...reply,error:{code,message}}}
  if(m.jsonrpc!=='2.0')return error(-32600,'Invalid Request');
  if(method==='initialize')reply.result={protocolVersion:['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(p.protocolVersion)?p.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'shengtu22-photoshop',version:'1.0.0'}};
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