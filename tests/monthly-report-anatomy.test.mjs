import test from "node:test";
import assert from "node:assert/strict";
import { monthlyVolumeAnatomyMarkup, encodePdfJpeg, PDF_ANATOMY_HEIGHT, PDF_ANATOMY_WIDTH, PDF_ANATOMY_MAX_CHARS, PDF_LOGO_MAX_CHARS } from "../js/progress/monthly-report-anatomy.js";
import { detailedMasks } from "../js/core/detailed-anatomy.js";

for (const sex of ["male", "female"]) {
    for (const side of ["front", "back"]) {
        test(`monthly report displays the detailed ${sex} ${side} body with only credited muscles highlighted`, () => {
            const rows = [{name:"Calves",sets:14},{name:"Chest",sets:0},{name:"Back",sets:0}];
            const markup = monthlyVolumeAnatomyMarkup(rows, sex, side);
            assert.match(markup, /levelup-detailed-anatomy/);
            assert.match(markup, /opacity="0.68"/);
            assert.ok(markup.includes(`${sex}-${side}-light.webp`));
            assert.ok(markup.includes(`${sex}-${side}-dark.webp`));
            const expected = detailedMasks(sex, side).filter(mask => mask.muscle === "Calves").map(mask => mask.id);
            assert.ok(expected.length > 0);
            assert.deepEqual([...markup.matchAll(/data-detailed-mask="([^"]+)"/g)].map(m=>m[1]),expected);
        });
    }
}

test("PDF export draws the light anatomy and correctly registered translucent masks onto a compact, white-backed JPEG", async () => {
    const { monthlyVolumePdfData } = await import("../js/progress/monthly-report-anatomy.js");
    const original = { Image:globalThis.Image, document:globalThis.document, create:URL.createObjectURL, revoke:URL.revokeObjectURL };
    const canvases=[], images=[], svgs=[], released=[];
    globalThis.Image=class {
        set src(value) { this.source=value; this.naturalWidth=value.startsWith("blob:")?PDF_ANATOMY_WIDTH:1365; this.naturalHeight=value.startsWith("blob:")?PDF_ANATOMY_HEIGHT:2048; images.push(value); queueMicrotask(()=>this.onload()); }
    };
    globalThis.document={createElement(tag) {
        assert.equal(tag,"canvas");
        const draws=[], fills=[], encodes=[];
        const context={drawImage:(...args)=>draws.push(args),fillRect:(...args)=>fills.push([context.fillStyle,...args])};
        const canvas={draws,fills,encodes,getContext:()=>context,toDataURL:(type,quality)=>{encodes.push([type,quality]);return `data:${type};base64,TEST`;}};
        canvases.push(canvas);return canvas;
    }};
    URL.createObjectURL=blob=>{svgs.push(blob);return "blob:anatomy-"+svgs.length;};
    URL.revokeObjectURL=url=>released.push(url);
    try {
        for(const sex of ["male","female"]) for(const side of ["front","back"]){
            assert.equal(await monthlyVolumePdfData([{name:"Calves",sets:12},{name:"Chest",sets:0}],sex,side),"data:image/jpeg;base64,TEST");
            const canvas=canvases.at(-1);
            assert.equal(canvas.width,483);
            assert.equal(canvas.height,900);
            assert.deepEqual(canvas.fills,[["#fff",0,0,483,900]]);
            assert.deepEqual(canvas.encodes,[["image/jpeg",0.88]]);
            assert.equal(images.at(-2),`assets/detailed-anatomy/${sex}-${side}-light.webp`);
            assert.deepEqual(canvas.draws[0].slice(1),[132.5,0,1100,2048,0,0,483,900]);
            assert.deepEqual(canvas.draws[1].slice(1),[0,0,483,900]);
            const svg=await svgs.at(-1).text();
            assert.match(svg,/opacity="0.68"/);
            assert.match(svg,/width="483" height="900"/);
            assert.match(svg,/fill="#175bb5"/);
            assert.doesNotMatch(svg,/<image|<use/);
            assert.deepEqual([...svg.matchAll(/data-detailed-mask="([^"]+)"/g)].map(m=>m[1]),detailedMasks(sex,side).filter(mask=>mask.muscle==="Calves").map(mask=>mask.id));
            assert.equal(released.at(-1),images.at(-1));
        }
    } finally {
        globalThis.Image=original.Image;
        globalThis.document=original.document;
        URL.createObjectURL=original.create;
        URL.revokeObjectURL=original.revoke;
    }
});

test("PDF artwork budgets include base64 overhead and leave headroom for all 40 permitted pages", () => {
    const nativeLimit = 2_500_000;
    assert.ok((PDF_ANATOMY_MAX_CHARS * 2) + (PDF_LOGO_MAX_CHARS * 40) < nativeLimit - 1_000_000);
    const attempts=[];
    const canvas={width:483,height:900,toDataURL(type,quality) {
        attempts.push([type,quality]);
        return "data:image/jpeg;base64," + "A".repeat(quality > 0.76 ? PDF_ANATOMY_MAX_CHARS : 1000);
    }};
    const result=encodePdfJpeg(canvas,PDF_ANATOMY_MAX_CHARS);
    assert.ok(result.length <= PDF_ANATOMY_MAX_CHARS);
    assert.deepEqual(attempts,[["image/jpeg",0.88],["image/jpeg",0.76]]);
});

test("oversized JPEGs reduce resolution only when quality compression is insufficient", () => {
    const original=globalThis.document;
    const canvases=[];
    globalThis.document={createElement() {
        const canvas={getContext:()=>({fillRect(){},drawImage(){}}),toDataURL(type,quality) {
            return `data:${type};base64,` + "A".repeat(canvas.width > 400 ? 200_000 : 4000);
        }};
        canvases.push(canvas);
        return canvas;
    }};
    try {
        const originalCanvas={width:483,height:900,toDataURL:()=> "data:image/jpeg;base64,"+"A".repeat(200_000)};
        assert.ok(encodePdfJpeg(originalCanvas,PDF_ANATOMY_MAX_CHARS).length<=PDF_ANATOMY_MAX_CHARS);
        assert.equal(canvases[0].width,386);
        assert.equal(canvases[0].height,720);
        assert.equal(originalCanvas.height,900);
    } finally {globalThis.document=original;}
});
