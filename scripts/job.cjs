'use strict';
// One-shot stdio client for hosts with no persistent MCP registration.
const {spawn}=require('node:child_process'),rl=require('node:readline'),path=require('node:path');
const [dir,op]=process.argv.slice(2);
if(!dir||!['ps_review','ps_check','ps_prepare','ps_collect','ps_styles','ps_plan','ps_portable','ps_verify'].includes(op))throw Error('node job.cjs <folder> ps_styles|ps_plan|ps_review|ps_portable|ps_verify|ps_check|ps_prepare|ps_collect');
const server=spawn(process.execPath,[path.join(__dirname,'ps-mcp.cjs'),path.resolve(dir)],{stdio:['pipe','pipe','inherit'],windowsHide:true});
function send(id,method,params){server.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')}
send(1,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'st22-job',version:'3.0'}});
let done=false;
rl.createInterface({input:server.stdout}).on('line',l=>{
  const {result:r,error,id}=JSON.parse(l);
  if(error)throw Error(error.message);
  if(id===1){send(undefined,'notifications/initialized',{});send(2,'tools/list',{})}
  if(id===2){if(!r.tools.some(x=>x.name===op))throw Error('Tool not registered');send(3,'tools/call',{name:op,arguments:{}})}
  if(id===3){done=true;console.log(r.content[0].text);if(r.isError)process.exitCode=1;server.stdin.end()}
});
server.on('close',code=>{if(!done||code)process.exitCode=1});
