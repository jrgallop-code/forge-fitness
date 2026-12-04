import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
test("spreadsheet and CSV exports use native file sharing before browser fallback", async () => {
    const js = await readFile(new URL("../js/core/data-spreadsheet-export.js", import.meta.url), "utf8");
    const swift = await readFile(new URL("../ios/App/App/LevelUpFileExportPlugin.swift", import.meta.url), "utf8");
    assert.ok(js.indexOf("await exporter.shareDataFile") < js.indexOf("downloadBlob(blob, filename);"));
    assert.match(js, /result\?\.completed === true/);
    assert.match(swift, /CAPPluginMethod\(name: "shareDataFile"/);
    assert.match(swift, /\["xlsx", "zip"\]/);
    assert.match(swift, /Data\(base64Encoded: encoded\)/);
});
