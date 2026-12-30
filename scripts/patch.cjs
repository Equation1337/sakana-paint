'use strict';
// Only reads local job files. Output is a proposal, never the active base.
module.exports=function patch(file,{input,png,put,sha}){
 if(!file)throw Error('Missing base stage');
 const {PNG}=require('pngjs');
 const bytes=input(file),size=png(bytes),base=PNG.sync.read(bytes);
 function read(name){
  const b=input(name);
  if(png(b).join()!==size.join())throw Error('Patch dimensions differ: '+name);
  return PNG.sync.read(b).data;
 }
 const candidate=read('candidate.png'),mask=read('mask.png');
 const original=base.data, data=Buffer.from(original);
 let kept=0,edited=0,changed=0;
 for(let i=0;i<data.length;i+=4){
  const weight=mask[i];
  if(mask[i+3]!==255||weight!==mask[i+1]||weight!==mask[i+2])throw Error('Use opaque RGB mask with equal channels');
  if(weight===0){kept++;continue}
  edited++;
  if(weight===255)data.writeUInt32BE(candidate.readUInt32BE(i),i);
  else{
   // Interpolate alpha-weighted sRGB channel values, including transparent edges.
   const left=original[i+3]*(255-weight),right=candidate[i+3]*weight,total=left+right;
   if(total)for(let j=0;j<3;j++)data[i+j]=Math.round((original[i+j]*left+candidate[i+j]*right)/total);
   data[i+3]=Math.round(total/255);
  }
  if(data.readUInt32BE(i)!==original.readUInt32BE(i))changed++;
 }
 if(!kept||!edited)throw Error('Mask must include both protected black and editable pixels');
 if(!changed)throw Error('No change in the selected region');
 const output=PNG.sync.write({width:size[0],height:size[1],data});
 const result=PNG.sync.read(output).data;
 if(!result.equals(data))throw Error('Patch round-trip failed');
 for(let i=0;i<result.length;i+=4)
  if(mask[i]===0&&result.readUInt32BE(i)!==original.readUInt32BE(i))throw Error('Protected pixels changed');
 put('patched.png',output);
 return {status:'proposal',base:file,output:'patched.png',canvas:size,protectedPixels:kept,editablePixels:edited,
  changedPixels:changed,outsideChanged:0,baseSha256:sha(bytes),sha256:sha(output),
  next:'目检蒙版边缘。接受后另开任务，把 patched.png 复制为 '+file+' 并复用合格前缀，后续从该版继续。'};
};
