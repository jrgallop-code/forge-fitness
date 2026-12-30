import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {firefox,webkit} from "playwright";

const assets={
 "/art.js": ["text/javascript",new URL("../js/workouts/workout-share-art.js",import.meta.url)],
 "/logo.png": ["image/png",new URL("../assets/home-icons/elevate-gradient.png",import.meta.url)]
};
const server=createServer(async(req,res)=>{
 try{
  if(req.url==="/"){res.writeHead(200,{"Content-Type":"text/html"});res.end("<!doctype html><title>Share art test</title>");return;}
  const asset=assets[req.url];
  if(!asset){res.writeHead(404);res.end();return;}
  res.writeHead(200,{"Content-Type":asset[0]});res.end(await readFile(asset[1]));
 }catch{res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
try{
 for(const engine of [firefox,webkit]){
  const browser=await engine.launch({headless:true});
  try{
   const page=await browser.newPage();
   await page.goto(`http://127.0.0.1:${server.address().port}/`);
   const results=await page.evaluate(async()=>{
    const {drawWorkoutShareArt,drawShareExport,shareFormat,workoutCalendar}=await import("/art.js");
    const logo=new Image();logo.src="/logo.png";await logo.decode();
    const data={calendar:workoutCalendar({id:"test",date:"2026-12-30"}),profileName:""};
    const palettes=[{bg:"#ffffff",text:"#16181c",muted:"#5e6673",line:"#dce1e8",accent:"#175bb5",onAccent:"#fff"},{bg:"#0b0b0d",text:"#f5f5f7",muted:"#a5a7b0",line:"#303038",accent:"#79b3ff",onAccent:"#0b1422"}];
    const output=[];
    for(const palette of palettes){
     const preview=document.createElement("canvas");preview.width=preview.height=1080;
     const ctx=preview.getContext("2d");drawWorkoutShareArt(ctx,{kind:"calendar"},data,palette,{logo});
     const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
     const corners=[[64,981],[123,981],[64,1040],[123,1040]].map(([x,y])=>pixel(x,y));
     const centre=pixel(94,1011);
     const formats=[];
     for(const format of ["feed","story","square"]){
      const {width,height}=shareFormat(format);
      const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
      const dest=canvas.getContext("2d");drawShareExport(dest,preview,format,palette);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      // Decode the generated PNG to verify the actual output, not the canvas properties.
      const url=URL.createObjectURL(blob);const img=new Image();img.src=url;await img.decode();
      formats.push({format,width:img.naturalWidth,height:img.naturalHeight,bytes:blob.size,background:Array.from(dest.getImageData(0,0,1,1).data)});
      URL.revokeObjectURL(url);
     }
     output.push({corners,centre,formats,bg:Array.from(ctx.getImageData(0,0,1,1).data)});
    }
    return output;
   });
   for(const result of results){
    for(const corner of result.corners)assert.deepEqual(corner,result.bg,"logo corners must match the card background");
    assert.notDeepEqual(result.centre,result.bg,"logo interior must remain visible");
    assert.deepEqual(result.formats.map(f=>[f.width,f.height]),[[1080,1350],[1080,1920],[1080,1080]]);
    for(const format of result.formats){assert.ok(format.bytes>10000);assert.deepEqual(format.background,result.bg);}
   }
   console.log("Verified real PNG dimensions and transparent logo corners in both themes:",engine.name());
  }finally{await browser.close();}
 }
}finally{await new Promise(resolve=>server.close(resolve));}
