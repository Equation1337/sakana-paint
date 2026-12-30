#target photoshop
// ST22. This file is instantiated by the stdio tool. No remote resources.
(function(){
    var home = new File($.fileName).parent;
    var job = /*ST22_JOB*/null;
    if (!job) throw Error("Use the job copy created by ps_prepare.");
    var units=app.preferences.rulerUnits, dialogs=app.displayDialogs, prev=null;
    var doc=null, temp=null, check=null, phase="preflight";
    function local(n){return new File(home.fsName+"/"+n);}
    function msg(s){return encodeURIComponent(String(s));}
    function report(s){
        var f=local("receipt.txt");
        if(f.exists) return;
        f.encoding="UTF8";
        if(!f.open("w")) throw Error("Cannot create receipt");
        f.write(s);f.close();
    }
    function opened(f){
        for(var i=0;i<app.documents.length;i++){
            try{ if(app.documents[i].fullName.fsName.toLowerCase()===f.fsName.toLowerCase())return true; }catch(e){}
        }
        return false;
    }
    function closeOwn(d){ if(d)try{d.close(SaveOptions.DONOTSAVECHANGES);}catch(e){} }
    function size(d){if(d.width.as("px")!==job.w||d.height.as("px")!==job.h)throw Error("Stage size mismatch");}
    function openStage(n){
        phase="read "+n;
        var f=local(n+".png");
        if(!f.exists||opened(f)) throw Error("Missing or already open source "+n);
        temp=app.open(f);
        if(job.profile.registration==='trim-edge'&&(temp.width.as('px')!==job.w||temp.height.as('px')!==job.h)){
            var dx=temp.width.as('px')-job.w,dy=temp.height.as('px')-job.h;
            if(dx<0||dy<0||dx>3||dy>3)throw Error('Unsafe trim');
            temp.resizeCanvas(UnitValue(job.w,'px'),UnitValue(job.h,'px'),AnchorPosition.TOPLEFT);
        }
        size(temp);
        if(temp.mode!==DocumentMode.RGB)temp.changeMode(ChangeMode.RGB);
        if(temp.bitsPerChannel!==BitsPerChannelType.EIGHT)throw Error("Use 8-bit PNG");
    }
    function layer(n,title){
        openStage(n);
        var l=temp.activeLayer.duplicate(doc,ElementPlacement.PLACEATBEGINNING);
        temp.close(SaveOptions.DONOTSAVECHANGES);temp=null;
        app.activeDocument=doc;
        if(l.isBackgroundLayer)l.isBackgroundLayer=false;
        l.name=title; l.visible=true;
        return l;
    }
    function group(title,l){
        var g=doc.layerSets.add(); g.name=title;
        l.move(g, ElementPlacement.INSIDE);
        return g;
    }
    function active(l){app.activeDocument=doc;doc.activeLayer=l;}
    function split(l,r){
        var pts=[],p;
        for(var j=0;j<r.points.length;j++){
            p=r.points[j];pts.push([Math.round(job.w*p[0]),Math.round(job.h*p[1])]);
        }
        active(l);
        var newpart=l.duplicate();newpart.name=r.label;
        active(newpart);doc.selection.select(pts,SelectionType.REPLACE,0,false);
        doc.selection.invert();doc.selection.clear();doc.selection.invert();
        active(l);doc.selection.clear();doc.selection.deselect();
    }
    function wash(g,s){
        var l=g.artLayers.add(),pts=[],col=new SolidColor();
        l.name=s.label;active(l);col.rgb.hexValue=s.color;
        for(var i=0;i<s.points.length;i++)pts.push([Math.round(s.points[i][0]*job.w),Math.round(s.points[i][1]*job.h)]);
        doc.selection.select(pts,SelectionType.REPLACE,0,true);
        if(s.feather>0)doc.selection.feather(Math.min(250,Math.max(1,Math.round(s.feather*Math.min(job.w,job.h)))));
        doc.selection.fill(col,ColorBlendMode.NORMAL,100,false);doc.selection.deselect();
        l.blendMode=s.mode==='screen'?BlendMode.SCREEN:BlendMode.MULTIPLY;l.opacity=s.opacity;l.visible=true;
    }
    function stat(d){
        function count(g){var n=0;for(var k=0;k<g.layers.length;k++){var l=g.layers[k];if(l.typename=="LayerSet")n+=count(l);else n++;}return n;}
        return [d.layerSets.length,d.layerComps.length,count(d)].join(",");
    }
    try{
        if(app.documents.length)prev=app.activeDocument;
        if(local("receipt.txt").exists||local("ST22.psd").exists||local("ST22.png").exists)throw Error("Use a new folder. No overwrites.");
        app.preferences.rulerUnits=Units.PIXELS;
        app.displayDialogs=DialogModes.NO;
        openStage(job.stages[0].key);
        doc=temp.duplicate("ST22",false);temp.close(SaveOptions.DONOTSAVECHANGES);temp=null;
        app.activeDocument=doc;
        var groups=[],under=null,top=null;
        for(var i=0;i<job.stages.length;i++){
            var stage=job.stages[i];
            top=i===0?doc.activeLayer:layer(stage.key,stage.title);
            if(top.isBackgroundLayer)top.isBackgroundLayer=false;
            top.name=stage.title;
            var g=group(stage.title,top);groups.push(g);
            if(stage.key===job.under)under=top;
            if(stage.key==="ink"){
                var paper=g.artLayers.add();paper.name="纸白";active(paper);
                var white=new SolidColor();white.rgb.hexValue="FFFFFF";
                doc.selection.selectAll();doc.selection.fill(white,ColorBlendMode.NORMAL,100,false);
                doc.selection.deselect();paper.move(top,ElementPlacement.PLACEAFTER);
                top.blendMode=BlendMode.MULTIPLY;
            }
            if(stage.key==="final"){
                if(under){
                    phase="underpaint";
                    var backup=under.duplicate();backup.move(top,ElementPlacement.PLACEAFTER);
                    backup.name="底稿 · "+job.under;backup.visible=true;
                }
                for(var t=0;t<job.parts.length;t++){phase="region "+t;split(top,job.parts[t]);}
                phase="light accents";
                for(var a=0;a<job.glazes.length;a++)wash(g,job.glazes[a]);
            }
        }
        phase="layer comps";
        for(var c=0;c<groups.length;c++){
            for(var q=0;q<groups.length;q++) groups[q].visible=(q===c);
            doc.layerComps.add(groups[c].name,'ST22 '+job.profile.style+' / '+job.profile.light+' / '+job.profile.key+' / '+job.profile.from,true,true,true);
        }
        active(top);var before=stat(doc);
        phase="save layered PSD";
        var opt=new PhotoshopSaveOptions(); opt.layers=true;opt.embedColorProfile=true;
        doc.saveAs(local("ST22.psd"),opt,false,Extension.LOWERCASE);
        phase="reopen";
        doc.close(SaveOptions.DONOTSAVECHANGES);doc=null;
        check=app.open(local("ST22.psd"));size(check);
        if(stat(check)!==before||check.layerSets.length!==groups.length||check.layerComps.length!==groups.length)throw Error("Re-open structure mismatch");
        phase="verify stage visibility";
        for(var u=0;u<groups.length;u++){
            var comp=check.layerComps.getByName(groupsName(u));
            comp.apply();
            for(var v=0;v<groups.length;v++)if(check.layerSets.getByName(groupsName(v)).visible!==(v===u))throw Error("Comp visibility "+u+"/"+v);
        }
        phase="export PNG";
        var png=new PNGSaveOptions();png.interlaced=false;
        check.saveAs(local("ST22.png"),png,true,Extension.LOWERCASE);
        closeOwn(check);check=null;
        report(["OK",job.id,msg(app.version),job.w,job.h,before].join("|"));
    }catch(e){
        report(["ERROR",job.id,msg(phase),msg(e.message),e.line].join("|"));
    }finally{
        closeOwn(temp);closeOwn(doc);closeOwn(check);
        try{if(prev)app.activeDocument=prev;}catch(e){}
        app.displayDialogs=dialogs;app.preferences.rulerUnits=units;
    }
    function groupsName(k){return job.stages[k].title;}
})();