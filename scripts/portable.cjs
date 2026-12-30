'use strict';
// Offline alternative to Adobe execution. Requires ag-psd 34.4.1 and pngjs 7.0.0.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=function portable(j,input,join,verify=false){
 const psd=require('ag-psd'),{PNG}=require('pngjs');
 psd.initializeCanvas(()=>{throw Error('Unexpected canvas')},(width,height)=>({width,height,data:new Uint8ClampedArray(4*width*height)}));
 const {w,h}=j,N=w*h;
 assert(N<=6000000,'Use Photoshop for canvases over 6 MP');
 if(!verify)for(const n of ['Portable.psd','Portable.png'])assert(!fs.existsSync(join(n)),'Use a fresh directory');
 const image=(data,width=w,height=h)=>({width,height,data}), buf=()=>Buffer.alloc(N*4);
 function read(name){
   const src=PNG.sync.read(input(name+'.png')),data=buf();
   assert(src.width>=w&&src.height>=h);
   for(let y=0;y<h;y++)src.data.copy(data,y*w*4,y*src.width*4,(y*src.width+w)*4);
   for(let i=3;i<data.length;i+=4)assert(data[i]===255,'Use opaque stages');
   return data;
 }
 function extent(pts,pad=0){
   const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
   const x=Math.max(0,Math.floor(Math.min(...xs))-pad), y=Math.max(0,Math.floor(Math.min(...ys))-pad);
   return [x,y,Math.min(w,Math.ceil(Math.max(...xs))+pad)-x,Math.min(h,Math.ceil(Math.max(...ys))+pad)-y];
 }
 // Even-odd scan conversion at pixel centers.
 function raster(shape){
   const pts=shape.points.map(([a,b])=>[a*w,b*h]),rad=Math.round(Math.min(w,h)*(shape.feather||0));
   const [x,y,W,H]=extent(pts,rad*3), alpha=new Float32Array(W*H);
   for(let r=0;r<H;r++){
     const py=y+r+0.5,hits=[];
     for(let i=0;i<pts.length;i++){
       const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length];
       if((ay>py)!==(by>py))hits.push(ax+(py-ay)*(bx-ax)/(by-ay));
     }
     hits.sort((a,b)=>a-b);
     for(let k=0;k<hits.length;k+=2){
       const start=Math.max(0,Math.ceil(hits[k]-x-.5)),end=Math.min(W,Math.ceil(hits[k+1]-x-.5));
       alpha.fill(1,r*W+start,r*W+end);
     }
   }
   if(rad){
     const scratch=new Float32Array(W*H);
     function blur(src,dst,lines,len,step,stride){
       for(let l=0;l<lines;l++){
         let off=l*stride,sum=0;
         const value=k=>src[off+step*Math.min(len-1,Math.max(0,k))];
         for(let k=-rad;k<=rad;k++)sum+=value(k);
         for(let k=0;k<len;k++){dst[off+k*step]=sum/(2*rad+1);sum+=value(k+rad+1)-value(k-rad)}
       }
     }
     for(let pass=0;pass<3;pass++){blur(alpha,scratch,H,W,1,W);blur(scratch,alpha,W,H,W,1)}
   }
   return {x,y,W,H,alpha};
 }
 let uid=10;
 const layer=(name,data,opts={})=>({id:uid++,name,imageData:image(data),...opts});
 const raw=Object.fromEntries(j.stages.map(s=>[s.key,read(s.key)]));
 const base=raw[j.profile.stop],merged=Buffer.from(base),pieces=[];
 if(j.under)pieces.push(layer('底稿 · '+j.under,raw[j.under]));
 if(j.profile.stop==='final')pieces.push(layer('完稿 · 未分选部分',base));
 for(const s of [...j.parts,...j.glazes]){
   const {x,y,W,H,alpha}=raster(s),data=Buffer.alloc(W*H*4);
   const light=!!s.mode, color=light?Buffer.from(s.color,'hex'):null;
   let count=0;
   for(let k=0;k<W*H;k++){
     const a=Math.round(alpha[k]*255);
     if(!a)continue;
     const pos=4*((Math.floor(k/W)+y)*w+(k%W)+x);
     if(light){
       const amount=(a/255)*(Math.round(s.opacity*2.55)/255);
       for(let c=0;c<3;c++){
         const v=merged[pos+c],z=color[c];
         const target=s.mode==='screen'?255-(255-v)*(255-z)/255:v*z/255;
         merged[pos+c]=Math.round(v+(target-v)*amount);
         data[4*k+c]=z;
       }
       data[4*k+3]=a;
     }else{
       if(!base[pos+3])continue; // Earlier cutouts own shared pixels, as in the JSX path.
       base.copy(data,4*k,pos,pos+4);base.fill(0,pos,pos+4);
     }
     count++;
   }
   assert(count>0,'Empty polygon');
   pieces.push({id:uid++,name:s.label,top:y,left:x,imageData:image(data,W,H),...(light?{opacity:Math.round(s.opacity*2.55)/255,blendMode:s.mode}:{})});
 }
 const sets=j.stages.map(s=>s.key==='final'?pieces:s.key==='ink'?
   [layer('纸白',buf().fill(255)),layer('清线',raw.ink,{blendMode:'multiply'})]:[layer(s.title,raw[s.key])]);
 assert.equal(sets.flat().length,j.layers);
 const list=j.stages.map((s,i)=>({id:22001+i,name:s.title,capturedInfo:1,comment:'ST22 '+j.profile.style+' / '+j.profile.light+' / '+j.profile.key+' / '+j.profile.from}));
 const children=sets.map((layers,i)=>({id:uid++,name:list[i].name,opened:i===sets.length-1,hidden:i!==sets.length-1,blendMode:'pass through',children:layers,comps:{settings:list.map((e,k)=>({compList:[e.id],enabled:k===i}))}}));
 const file=verify?input('Portable.psd',512*1024*1024):psd.writePsdBuffer({width:w,height:h,children,imageData:image(merged),imageResources:{layerComps:{list,lastApplied:list.at(-1).id}}},{generateThumbnail:false});
 const out=verify?input('Portable.png'):PNG.sync.write(image(merged),{colorType:2});
 const decoded=psd.readPsd(file,{useImageData:true,skipThumbnail:true});
 assert.equal(decoded.width,w);assert.equal(decoded.height,h);assert.equal(decoded.children.length,list.length);assert.equal(decoded.imageResources.layerComps.list.length,list.length);
 decoded.children.forEach((g,i)=>{
   assert.equal(decoded.imageResources.layerComps.list[i].name,list[i].name);
   assert.equal(decoded.imageResources.layerComps.list[i].comment,list[i].comment);
   assert.equal(!!g.hidden,i!==sets.length-1);assert.equal(g.name,list[i].name);assert.equal(g.children.length,sets[i].length);
   for(const [k,l] of g.children.entries()){
     const orig=sets[i][k];assert.equal(l.name,orig.name);assert.equal(l.left,orig.left||0);assert.equal(l.top,orig.top||0);
     assert.equal(l.blendMode,orig.blendMode||'normal');assert(Math.abs(l.opacity-(orig.opacity??1))<0.005);assert(!l.hidden);
     assert.equal(l.imageData.width,orig.imageData.width);assert.equal(l.imageData.height,orig.imageData.height);
     assert(Buffer.from(l.imageData.data).equals(orig.imageData.data),'Layer mismatch '+l.name);
   }
   for(let k=0;k<list.length;k++)assert.equal(g.comps.settings.find(s=>s.compList.includes(list[k].id)).enabled,k===i);
 });
 assert(Buffer.from(decoded.imageData.data).equals(PNG.sync.read(out).data),'Composite mismatch');
 assert(Buffer.from(decoded.imageData.data).equals(merged),'Composite differs from inputs');
 if(!verify){fs.writeFileSync(join('Portable.psd'),file,{flag:'wx'});fs.writeFileSync(join('Portable.png'),out,{flag:'wx'});}
 return {status:'portable-verified',photoshop:false,canvas:[w,h],groups:list.length,comps:list.length,layers:sets.flat().length,glazes:j.glazes.length,psd:join('Portable.psd'),png:join('Portable.png')};
};
