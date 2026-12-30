// Level Up workout share art. The square preview is the source for every PNG format.
export const SHARE_IMAGE_SIZE=1080;
export const SHARE_FORMATS=Object.freeze({
    feed:Object.freeze({label:"Feed",width:1080,height:1350,inset:36}),
    story:Object.freeze({label:"Story",width:1080,height:1920,inset:36}),
    square:Object.freeze({label:"Square",width:1080,height:1080,inset:0})
});
export function shareFormat(format){return Object.hasOwn(SHARE_FORMATS,format)?SHARE_FORMATS[format]:SHARE_FORMATS.feed;}
const M=64,RIGHT=1016,FOOT=956;
const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
function workoutDate(session){
    const raw=session?.date;
    // Workout date is the user's local training day, including when completed after midnight.
    if(typeof raw==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(raw)){
        const [y,m,d]=raw.split("-").map(Number),date=new Date(y,m-1,d,12);
        if(dayKey(date)===raw)return date;
    }
    const dt=new Date(session?.completedAt||session?.date||NaN);
    return Number.isFinite(dt.getTime())?dt:null;
}
export function workoutCalendar(session,history=[],now=new Date()){
    const anchor=workoutDate(session)||now;
    const year=anchor.getFullYear(),month=anchor.getMonth(),today=dayKey(anchor);
    const dates=new Map(),ids=new Set();
    for(const item of [session,...history]){
        if(!item||item!==session&&!item.completedAt)continue;
        if(item.id!=null){if(ids.has(item.id))continue;ids.add(item.id);}
        const date=workoutDate(item);
        if(!date||date.getFullYear()!==year||date.getMonth()!==month)continue;
        const key=dayKey(date);dates.set(key,(dates.get(key)||0)+1);
    }
    const start=new Date(year,month,1).getDay(),length=new Date(year,month+1,0).getDate();
    const cells=Array.from({length:42},(_,i)=>{
        const day=i-start+1;
        if(day<1||day>length)return null;
        const key=dayKey(new Date(year,month,day,12));
        return {day,count:dates.get(key)||0,current:key===today};
    });
    return {monthLabel:anchor.toLocaleDateString(undefined,{month:"long",year:"numeric"}),total:[...dates.values()].reduce((a,b)=>a+b,0),cells};
}
// Preserve all logged detail rather than vertically stretching long sessions.
export function packExercisePages(rows){
    const pages=[];let page=[],used=0;
    const push=()=>{if(page.length)pages.push(page);page=[];used=0;};
    for(const row of rows){
        const lines=[...(row.prLabels?.length?[{text:row.prLabels.join(" · "),tone:"accent"}]:[]),...(row.lines||[]).map(text=>({text,tone:"muted"})),...(row.prDetails||[]).map(text=>({text,tone:"accent"}))];
        const chunks=lines.length?Array.from({length:Math.ceil(lines.length/10)},(_,i)=>lines.slice(i*10,i*10+10)):[[]];
        for(let i=0;i<chunks.length;i++){
            const block={name:row.name,sets:row.sets,lines:chunks[i],continued:i>0,height:90+chunks[i].length*48};
            if(used+block.height>690&&page.length)push();
            page.push(block);used+=block.height;
        }
    }
    push();return pages.length?pages:[[]];
}
export function containedRect(sourceWidth,sourceHeight,x,y,w,h){
    if(![sourceWidth,sourceHeight,w,h].every(v=>Number.isFinite(v)&&v>0))return null;
    const scale=Math.min(w/sourceWidth,h/sourceHeight),width=sourceWidth*scale,height=sourceHeight*scale;
    return {x:x+(w-width)/2,y:y+(h-height)/2,width,height};
}
export function drawContained(ctx,image,x,y,w,h){
    if(!image)return false;
    const rect=containedRect(image.naturalWidth||image.width,image.naturalHeight||image.height,x,y,w,h);
    if(!rect)return false;
    ctx.drawImage(image,rect.x,rect.y,rect.width,rect.height);return true;
}
// The original RGB app icon includes dark corners and a narrow exterior edge.
// Clip inside the blue gradient rather than drawing its opaque background.
export function drawBrandMark(ctx,image,x,y,size){
    if(!image)return false;
    const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
    if(!w||!h)return false;
    const side=Math.min(w,h),crop=side*.025,source=side-2*crop;
    ctx.save();ctx.beginPath();ctx.roundRect(x,y,size,size,size*.29);ctx.clip();
    ctx.drawImage(image,(w-source)/2,(h-source)/2,source,source,x,y,size,size);
    ctx.restore();return true;
}
// Embed the whole card without stretching. Feed content also fits within a
// centered square crop (and therefore within portrait feed crops).
export function drawShareExport(ctx,preview,format,palette){
    const {width,height,inset}=shareFormat(format);
    ctx.clearRect(0,0,width,height);ctx.fillStyle=palette.bg;ctx.fillRect(0,0,width,height);
    return drawContained(ctx,preview,inset,inset,width-2*inset,height-2*inset);
}
const color=(p,tone)=>p[tone]||p.text;
function text(ctx,value,x,y,size,weight,fill,align="left",width=RIGHT-M){
    let s=String(value??"");weight=Math.round(weight/100)*100;ctx.save();ctx.font=`${weight} ${size}px Arial,sans-serif`;
    while(size>30&&ctx.measureText(s).width>width){size--;ctx.font=`${weight} ${size}px Arial,sans-serif`;}
    if(ctx.measureText(s).width>width){const chars=Array.from(s);while(chars.length&&ctx.measureText(chars.join("")+"…").width>width)chars.pop();s=chars.join("")+"…";}
    ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillStyle=fill;ctx.fillText(s,x,y);ctx.restore();
}
function line(ctx,p,x1,y1,x2,y2,width=3){ctx.save();ctx.strokeStyle=p.line;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();}
function rounded(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function header(ctx,p,title,subtitle){text(ctx,title,M,84,58,850,p.text,"left",RIGHT-M);text(ctx,subtitle,M,153,34,550,p.muted,"left",RIGHT-M);line(ctx,p,M,202,RIGHT,202,3);}
function footer(ctx,p,profile,logo){line(ctx,p,M,FOOT,RIGHT,FOOT,3);drawBrandMark(ctx,logo,M,981,60);text(ctx,"LEVEL UP",logo?M+78:M,1011,38,850,p.text,"left",300);text(ctx,profile?"@"+profile.replace(/^@/,""):"leveluphypertrophy.com",RIGHT,1011,31,600,p.muted,"right",535);}
function metric(ctx,p,value,label,x,y,width){text(ctx,value,x,y,62,820,p.text,"left",width);text(ctx,label,x,y+72,34,550,p.muted,"left",width);}
export function drawWorkoutShareArt(ctx,card,data,p,assets={}){
    ctx.clearRect(0,0,SHARE_IMAGE_SIZE,SHARE_IMAGE_SIZE);
    ctx.fillStyle=p.bg;ctx.fillRect(0,0,SHARE_IMAGE_SIZE,SHARE_IMAGE_SIZE);
    // Signature electric-blue line, not a decorative border or competing-app logo.
    rounded(ctx,M,38,84,8,4,p.accent);
    const subtitle=data.dayName;
    if(card.kind==="calendar"){
        const c=data.calendar;
        header(ctx,p,`${c.total} ${c.total===1?"workout":"workouts"}`,c.monthLabel);
        const cw=136,cy=302,dy=91;
        ["S","M","T","W","T","F","S"].forEach((d,i)=>text(ctx,d,M+cw*(i+.5),254,34,650,p.muted,"center",cw-10));
        c.cells.forEach((cell,i)=>{
            if(!cell)return;
            const x=M+cw*(i%7+.5),y=cy+dy*Math.floor(i/7);
            if(cell.count){rounded(ctx,x-34,y-34,68,68,18,p.accent);text(ctx,cell.day,x,y,37,800,p.onAccent||"#ffffff","center",64);}
            else{text(ctx,cell.day,x,y,36,600,p.text,"center",cw);}
            if(cell.current){ctx.strokeStyle=cell.count?p.text:p.accent;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(x-40,y-40,80,80,22);ctx.stroke();}
        });
        text(ctx,"Highlighted dates · completed workouts",M,885,32,550,p.muted,"left",RIGHT-M);
    } else if(card.kind==="celebration"){
        header(ctx,p,"Workout complete",`Session ${data.workoutNumber} · ${subtitle}`);
        if(assets.hero){drawContained(ctx,assets.hero,550,255,462,470);}
        text(ctx,"Keep",M,334,108,900,p.text,"left",assets.hero?475:RIGHT-M);
        text(ctx,"climbing.",M,462,108,900,p.accent,"left",assets.hero?475:RIGHT-M);
        text(ctx,`${data.stats.workingSets} working sets · ${data.stats.totalReps} reps`,M,789,43,700,p.text,"left",RIGHT-M);
        text(ctx,data.duration,M,856,36,600,p.muted,"left",RIGHT-M);
    } else if(card.kind==="totals"){
        header(ctx,p,"Session summary",subtitle);
        text(ctx,data.volume,M,338,107,850,p.text,"left",RIGHT-M);
        text(ctx,"Total volume",M,429,38,600,p.muted);
        line(ctx,p,M,493,RIGHT,493);
        metric(ctx,p,String(data.stats.workingSets),"Working sets",M,585,426);
        metric(ctx,p,String(data.stats.totalReps),"Reps",558,585,450);
        line(ctx,p,M,704,RIGHT,704);
        metric(ctx,p,String(data.stats.exerciseCount),"Exercises",M,785,426);
        metric(ctx,p,data.duration,"Duration",558,785,450);
    } else if(card.kind==="muscles"){
        header(ctx,p,"Muscle focus",subtitle);
        const hasAnatomy=Boolean(assets.front||assets.back);
        if(hasAnatomy){
            drawContained(ctx,assets.front,524,230,238,510);
            drawContained(ctx,assets.back,776,230,238,510);
        }
        text(ctx,`${data.trained.length} muscle groups`,M,276,47,800,p.text,"left",hasAnatomy?445:RIGHT-M);
        data.muscleRows.slice(0,7).forEach((item,i)=>text(ctx,`${item.muscle} · ${item.sets}`,M,356+i*70,38,600,i===0?p.accent:p.text,"left",hasAnatomy?450:RIGHT-M));
        text(ctx,`${data.stats.workingSets} working sets`,M,868,35,650,p.muted,"left",RIGHT-M);
        if(hasAnatomy){rounded(ctx,534,840,20,20,5,p.accent);text(ctx,"Primary · 1.0",567,850,30,650,p.muted);ctx.globalAlpha=.38;rounded(ctx,778,840,20,20,5,p.accent);ctx.globalAlpha=1;text(ctx,"Secondary · 0.5",810,850,30,650,p.muted,"left",206);}
    } else if(card.kind==="achievements"){
        header(ctx,p,"Session wins",subtitle);
        text(ctx,`${data.prCount} personal ${data.prCount===1?"record":"records"}`,M,290,64,850,p.accent,"left",RIGHT-M);
        data.wins.slice(0,5).forEach((win,i)=>{
            const y=392+i*104;
            text(ctx,win.type,M,y,31,750,p.accent,"left",600);
            text(ctx,win.title,M,y+45,36,750,p.text,"left",610);
            text(ctx,win.value,RIGHT,y+37,34,750,p.text,"right",295);
            if(i<4)line(ctx,p,M,y+88,RIGHT,y+88,2);
        });
    } else if(card.kind==="top-sets"){
        header(ctx,p,"Top performances",subtitle);
        data.topSets.slice(0,3).forEach((item,i)=>{
            const y=304+i*213;
            text(ctx,String(i+1).padStart(2,"0"),M,y,42,850,p.accent,"left",75);
            text(ctx,item.name,M+100,y,46,800,p.text,"left",RIGHT-M-108);
            text(ctx,item.load,M+100,y+72,37,600,p.muted,"left",550);
            text(ctx,item.e1rm,RIGHT,y+72,34,750,p.accent,"right",340);
            if(i<2)line(ctx,p,M,y+154,RIGHT,y+154);
        });
        if(!data.topSets.length)text(ctx,"No weighted top sets recorded.",M,540,43,650,p.muted,"left",RIGHT-M);
    } else if(card.kind==="exercises"){
        header(ctx,p,`Exercises${card.total>1?` · ${card.page+1}/${card.total}`:""}`,subtitle);
        let y=251;
        for(const row of card.rows){
            text(ctx,row.name+(row.continued?" · continued":""),M,y,42,780,p.text,"left",744);
            text(ctx,`${row.sets} ${row.sets===1?"set":"sets"}`,RIGHT,y,34,700,p.accent,"right",186);
            row.lines.forEach((item,i)=>text(ctx,item.text,M,y+57+i*48,34,600,color(p,item.tone),"left",RIGHT-M));
            y+=row.height;line(ctx,p,M,y-22,RIGHT,y-22,2);
        }
        if(!card.rows.length)text(ctx,"No completed working sets recorded.",M,510,41,650,p.muted,"left",RIGHT-M);
    }
    footer(ctx,p,data.profileName,assets.logo);
}
export function shareCardModels(rows){
    const pages=packExercisePages(rows);
    return [{kind:"celebration",label:"Celebration"},{kind:"calendar",label:"Monthly calendar"},{kind:"muscles",label:"Muscle focus"},{kind:"totals",label:"Session summary"},{kind:"achievements",label:"Session wins"},{kind:"top-sets",label:"Top performances"},...pages.map((rows,page)=>({kind:"exercises",label:`Exercises ${page+1}`,rows,page,total:pages.length}))];
}
