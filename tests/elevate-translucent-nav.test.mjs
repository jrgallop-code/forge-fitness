import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("native capsule tint is loaded after Elevate styles and cached",()=>{
 const index=read("index.html"),sw=read("service-worker.js"),css=read("css/elevate-translucent-nav.css");
 const link="css/elevate-translucent-nav.css?v=1";
 assert.ok(index.indexOf(link)>index.indexOf("css/elevate-dark-ui.css"));
 assert.ok(index.indexOf(link)>index.indexOf("css/elevate-light-rest-dock.css"));
 assert.ok(sw.includes(link));
 assert.match(css,/rgba\(16,18,22,\.84\)/);
 assert.match(css,/rgba\(255,255,255,\.87\)/);
 assert.match(css,/prefers-reduced-transparency:reduce/);
 assert.doesNotMatch(css,/\b(?:position|width|height|transform|opacity|pointer-events|touch-action|z-index|padding|margin|display)\s*:/);
 assert.doesNotMatch(css,/backdrop-filter\s*:\s*(?!none)[a-z]/);
});
