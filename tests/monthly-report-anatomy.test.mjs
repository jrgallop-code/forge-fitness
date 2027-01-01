import test from "node:test";
import assert from "node:assert/strict";
import { monthlyVolumeAnatomyMarkup } from "../js/progress/monthly-report-anatomy.js";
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

test("PDF export draws the light anatomy and correctly registered translucent masks onto one self-contained PNG", async () => {
    const { monthlyVolumePdfData } = await import("../js/progress/monthly-report-anatomy.js");
    const original = { Image:globalThis.Image, document:globalThis.document, create:URL.createObjectURL, revoke:URL.revokeObjectURL };
    const canvases=[], images=[], svgs=[], released=[];
    globalThis.Image=class {
        set src(value) { this.source=value; this.naturalWidth=value.startsWith("blob:")?1100:1365; this.naturalHeight=2048; images.push(value); queueMicrotask(()=>this.onload()); }
    };
    globalThis.document={createElement(tag) {
        assert.equal(tag,"canvas");
        const draws=[];
        const canvas={draws,getContext:()=>({drawImage:(...args)=>draws.push(args)}),toDataURL:type=>`data:${type};base64,TEST`};
        canvases.push(canvas);return canvas;
    }};
    URL.createObjectURL=blob=>{svgs.push(blob);return "blob:anatomy-"+svgs.length;};
    URL.revokeObjectURL=url=>released.push(url);
    try {
        for(const sex of ["male","female"]) for(const side of ["front","back"]){
            assert.equal(await monthlyVolumePdfData([{name:"Calves",sets:12},{name:"Chest",sets:0}],sex,side),"data:image/png;base64,TEST");
            const canvas=canvases.at(-1);
            assert.equal(canvas.width,1100);
            assert.equal(canvas.height,2048);
            assert.equal(images.at(-2),`assets/detailed-anatomy/${sex}-${side}-light.webp`);
            assert.deepEqual(canvas.draws[0].slice(1),[132.5,0,1100,2048,0,0,1100,2048]);
            assert.deepEqual(canvas.draws[1].slice(1),[0,0,1100,2048]);
            const svg=await svgs.at(-1).text();
            assert.match(svg,/opacity="0.68"/);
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
