'use strict';
// Optional, user-selected pairs on like materials. No inferred semantic masks.
module.exports=function values(p,pairs,load){
 if(!pairs)return {status:'unmarked',note:'需在同一材质的受光面和背光面上标点。'};
 if(!Array.isArray(pairs)||!pairs.length||pairs.length>24)throw Error('Use 1-24 value pairs');
 const at=p.stages.findIndex(s=>['split','volume','hair','detail','final'].includes(s.key));
 if(at<0)throw Error('No lit stage in this job');
 const stages=p.stages.slice(at),names=new Set(),results=[];
 const point=v=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
 for(const r of pairs){
  if(!r||typeof r.label!=='string'||!r.label.trim()||r.label.length>60||names.has(r.label)||
   !point(r.lit)||!point(r.shade)||Object.keys(r).some(k=>!['label','lit','shade','min'].includes(k))||
   (r.min!==undefined&&(!Number.isFinite(r.min)||r.min<0||r.min>255)))throw Error('Invalid value pair');
  names.add(r.label);
 }
 const {PNG}=require('pngjs');
 for(const s of stages){
  const file=load(s.file);
  if(!file)break;
  const im=PNG.sync.read(file),rad=Math.min(5,Math.max(1,Math.round(.002*Math.min(im.width,im.height))));
  function median([u,v]){
   const a=[],x=Math.round(u*(im.width-1)),y=Math.round(v*(im.height-1));
   for(let j=Math.max(0,y-rad);j<=Math.min(y+rad,im.height-1);j++)
    for(let i=Math.max(0,x-rad);i<=Math.min(x+rad,im.width-1);i++){
     const k=4*(j*im.width+i),d=im.data;
     if(d[k+3]!==255)throw Error('Move value probe off transparent area');
     a.push(.2126*d[k]+.7152*d[k+1]+.0722*d[k+2]);
    }
   a.sort((x,y)=>x-y);return +a[Math.floor(a.length/2)].toFixed(2);
  }
  for(const r of pairs){
   const lit=median(r.lit),shade=median(r.shade),delta=+(lit-shade).toFixed(2);
   const warning=delta<=0?'检查光向、标点或遮挡':delta<(r.min??0)?'低于委托要求的亮暗差':null;
   results.push({stage:s.key,label:r.label,lit,shade,delta,warning});
  }
 }
 return {status:results.length?results.some(x=>x.warning)?'review':'within-guide':'pending',unit:'8 位 RGB 加权亮度近邻中位数，仅提示复核。',results};
};
