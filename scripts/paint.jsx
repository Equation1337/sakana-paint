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
        temp=app.open(f);size(temp);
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
    function stat(d){
        function count(g){var n=0;for(var k=0;k<g.layers.length;k++){var l=g.layers[k];if(l.typename=="LayerSet")n+=count(l);else n++;}return n;}
        return [d.layerSets.length,d.layerComps.length,count(d)].join(",");
    }
    try{
        if(app.documents.length)prev=app.activeDocument;
        if(local("receipt.txt").exists||local("ST22.psd").exists||local("ST22.png").exists)throw Error("Use a new folder. No overwrites.");
        app.preferences.rulerUnits=Units.PIXELS;
        app.displayDialogs=DialogModes.NO;
        openStage("rough");
        doc=temp.duplicate("ST22",false);temp.close(SaveOptions.DONOTSAVECHANGES);temp=null;
        app.activeDocument=doc;
        var pencil=doc.activeLayer;
        if(pencil.isBackgroundLayer)pencil.isBackgroundLayer=false;
        pencil.name="01 结构与动态";
        var groups=[group("01  草稿",pencil)];
        var line=layer("ink","02  清线 · 正片叠底");
        var g2=group("02  线稿",line);groups.push(g2);
        var paper=g2.artLayers.add();paper.name="纸白 · 可替换为试色层";active(paper);
        var white=new SolidColor();white.rgb.hexValue="FFFFFF";
        doc.selection.selectAll();doc.selection.fill(white,ColorBlendMode.NORMAL,100,false);
        doc.selection.deselect();paper.move(line,ElementPlacement.PLACEAFTER);line.blendMode=BlendMode.MULTIPLY;
        var flat=layer("flat","03  固有色原稿");groups.push(group("03  平涂",flat));
        var top=layer("final","04  主色、染线与背景");var g4=group("04  完稿",top);groups.push(g4);
        phase="underpaint";
        var backup=flat.duplicate();backup.move(top,ElementPlacement.PLACEAFTER);backup.name="底色 · 关闭局部精修时显示";backup.visible=true;
        for(var t=0;t<job.parts.length;t++){phase="region "+t;split(top,job.parts[t]);}
        phase="layer comps";
        for(var c=0;c<4;c++){
            for(var q=0;q<4;q++) groups[q].visible=(q===c);
            doc.layerComps.add(groups[c].name,"ST22",true,true,true);
        }
        active(top);var before=stat(doc);
        phase="save layered PSD";
        var opt=new PhotoshopSaveOptions(); opt.layers=true;opt.embedColorProfile=true;
        doc.saveAs(local("ST22.psd"),opt,false,Extension.LOWERCASE);
        phase="reopen";
        doc.close(SaveOptions.DONOTSAVECHANGES);doc=null;
        check=app.open(local("ST22.psd"));size(check);
        if(stat(check)!==before||check.layerSets.length!==4||check.layerComps.length!==4)throw Error("Re-open structure mismatch");
        phase="verify stage visibility";
        for(var u=0;u<4;u++){
            var comp=check.layerComps.getByName(groupsName(u));
            comp.apply();
            for(var v=0;v<4;v++)if(check.layerSets.getByName(groupsName(v)).visible!==(v===u))throw Error("Comp visibility "+u+"/"+v);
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
    function groupsName(k){return ["01  草稿","02  线稿","03  平涂","04  完稿"][k];}
})();