import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const recap=read("js/workouts/workout-complete-recap.js"),art=read("js/workouts/workout-share-art.js");
test("recap retains existing arm artwork, anatomy and current Level Up mark in preview/export",()=>{
 assert.match(recap,/assets\/workout-complete-arm\.webp\?v=2/);
 assert.match(recap,/assets\/home-icons\/elevate-gradient\.png/);
 assert.match(art,/drawContained\(ctx,assets\.hero/);
 assert.match(recap,/makeAnatomyImage\("front",data\.muscleStats,p\.accent,theme\)/);
 assert.match(recap,/makeAnatomyImage\("back",data\.muscleStats,p\.accent,theme\)/);
 assert.match(recap,/detailedImagePath\(sex,side,resolveAppearanceTheme\(theme\)/);
 assert.match(art,/drawContained\(ctx,assets\.front/);
 assert.match(art,/drawContained\(ctx,assets\.back/);
 assert.match(art,/drawBrandMark\(ctx,logo/);
 assert.match(recap,/getExerciseImpacts/);assert.match(recap,/credit>=1/);assert.match(recap,/role==="primary"\?1:\.38/);
});
test("swipeable recap retains share, Photos export, background control and current card selection",()=>{
 for(const control of ["data-recap-carousel","data-recap-background",'data-recap-share="instagram"','data-recap-share="share"','data-recap-share="download"'])assert.ok(recap.includes(control));
 assert.match(recap,/LevelUpInstagramShare/);assert.match(recap,/navigator\.share/);assert.match(recap,/canvas\.toBlob/);
 assert.match(recap,/openInstagramStories/);
 assert.match(art,/kind:"calendar"/);assert.match(art,/data\.wins\.slice\(0,5\)/);
});

