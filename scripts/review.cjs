'use strict';
// Compare human observations of the same visible landmarks. No image detector.
module.exports=function review(brief,marks){
  if(!marks)return {status:'unmarked',note:'未提供定位点。需逐张人工检查。',checks:brief.stages.map(s=>[s.file,s.review])};
  const obj=m=>m&&typeof m==='object'&&!Array.isArray(m);
  const keys=brief.stages.map(s=>s.file.split('.')[0]);
  if(!obj(marks)||Object.keys(marks).some(x=>!keys.includes(x)))throw Error('Unexpected stage in landmarks');
  const count=Object.keys(marks).length;
  if(!count||keys.slice(0,count).some(k=>!obj(marks[k])))throw Error('Supply consecutive stages from '+keys[0]);
  const names=Object.keys(marks[keys[0]]);
  if(names.length<2||names.length>32||names.some(n=>!/^[-\p{L}\p{N} ·_]{1,36}$/u.test(n)))throw Error('Use 2 to 32 named visible landmarks');
  const [x,y]=brief.ratio.split(':').map(Number);
  const dist=(a,b)=>Math.hypot((a[0]-b[0])*x,(a[1]-b[1])*y)/Math.min(x,y);
  const results=[];
  for(let i=0;i<count;i++){
    const key=keys[i],m=marks[key];
    if(Object.keys(m).length!==names.length)throw Error('Use the same landmarks at '+key);
    const warnings=[];
    let max=0;
    for(const name of names){
      const p=m[name];
      if(!Object.hasOwn(m,name)||!Array.isArray(p)||p.length!==2||p.some(z=>!Number.isFinite(z)||z<0||z>1))throw Error('Invalid or missing point '+key+' '+name);
      if(!i)continue;
      const step=dist(p,marks[keys[i-1]][name]),total=dist(p,marks[keys[0]][name]);
      max=Math.max(max,step,total);
      if(Math.max(step,total)>0.020000001)warnings.push({name,step:+step.toFixed(4),total:+total.toFixed(4)});
    }
    results.push({key,maximum:+max.toFixed(4),warnings,inspect:brief.stages[i].review});
  }
  return {status:results.some(r=>r.warnings.length)?'review':'within-guide',compared:count-1,
    next:keys[count]||null,unit:'短边比例，按委托画幅估算，仅作定位提醒。',results};
};
