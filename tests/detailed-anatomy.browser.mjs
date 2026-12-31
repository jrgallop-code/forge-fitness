import assert from "node:assert/strict";
import fs from "node:fs";
import { firefox, webkit } from "playwright";
import { detailedBodyMarkup, detailedExportSvg, detailedImagePath } from "../js/core/detailed-anatomy.js";
const engine = process.env.ANATOMY_ENGINE === "webkit" ? webkit : firefox;
const browser = await engine.launch({headless:true});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const css=fs.readFileSync("css/detailed-anatomy.css","utf8");
  for(const sex of ["male","female"]){
    const bodies=["front","back"].map(side=>detailedBodyMarkup(sex,side,"seven-day-volume-anatomy",side,
      (muscle)=>`data-seven-day-muscle="${muscle}" fill="${muscle==="Chest"?"#5598ec":"#83cf70"}" fill-opacity="1"`)).join("");
    await page.route("https://anatomy.test/**",async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==="/")return route.fulfill({contentType:"text/html",body:`<!doctype html><html data-theme-mode="dark"><style>${css}body{margin:0;background:#0d0d0f}main{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px}svg{width:100%;height:auto}</style><body><main>${bodies}</main></body></html>`});
      return route.fulfill({contentType:"image/webp",body:fs.readFileSync(url.pathname.slice(1))});
    });
    await page.goto("https://anatomy.test/");
    for(const theme of ["dark","light"]){
      const check=await page.evaluate(async theme=>{
        document.documentElement.dataset.themeMode=theme;
        document.body.style.background=theme==="light"?"white":"#0d0d0f";
        const images=[...document.querySelectorAll("svg image")].filter(n=>getComputedStyle(n).display!=="none");
        const loaded=await Promise.all(images.map(async n=>{const i=new Image();i.src=n.getAttribute("href");await i.decode();return [i.naturalWidth,i.naturalHeight]}));
        return {visible:images.map(n=>n.getAttribute("href")),loaded,opacity:getComputedStyle(document.querySelector(".detailed-anatomy-overlays")).opacity,bodySizes:[...document.querySelectorAll("svg")].map(n=>[n.getBoundingClientRect().width,n.getBoundingClientRect().height]),width:document.documentElement.scrollWidth};
      },theme);
      assert.equal(check.visible.length,2);
      assert.ok(check.visible.every(p=>p.endsWith(theme+".webp")));
      assert.deepEqual(check.loaded,[[1365,2048],[1365,2048]]);
      assert.equal(Number(check.opacity),.68);
      assert.ok(check.width<=390);
      assert.ok(check.bodySizes.every(([w,h])=>w>100&&h>250));
      const imageFile=detailedImagePath(sex,"front",theme);
      const embedded="data:image/webp;base64,"+fs.readFileSync(imageFile).toString("base64");
      const svg=detailedExportSvg(sex,"front",embedded,()=>null);
      // Native sharing needs a self-contained image that actually reaches the canvas.
      const visiblePixels=await page.evaluate(async svg=>{
        const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
        try{
          const img=new Image();img.src=url;await img.decode();
          const canvas=document.createElement("canvas");canvas.width=110;canvas.height=205;
          const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0,110,205);
          const rgba=ctx.getImageData(0,0,110,205).data;let occupied=0;
          for(let i=3;i<rgba.length;i+=4)if(rgba[i]>128)occupied++;
          return occupied;
        }finally{URL.revokeObjectURL(url);}
      },svg);
      assert.ok(visiblePixels>2000,`${sex} ${theme} exported artwork did not render`);
      console.log("PASS",sex,theme,"two themed body images, 68% overlays, no overflow, export rasterizes");
    }
    await page.unrouteAll({behavior:"wait"});
  }
}finally{await browser.close();}
