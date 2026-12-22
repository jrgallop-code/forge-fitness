import { cp, mkdir, rm, stat, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "www");
const files = ["index.html", "privacy.html", "manifest.webmanifest", "service-worker.js"];
const directories = ["assets", "css", "js"];

// Apple requires a 1024px opaque app icon. The source is the approved RGB PNG.
// Use a centered 1068px crop to increase the existing symbol by ~5% without
// altering its proportions, keeping the outer weights inside the icon safe area.
if (process.platform === "darwin") {
    const source = path.join(root, "assets/home-icons/elevate-gradient.png");
    const dest = path.join(root, "ios/App/App/Assets.xcassets/AppIconElevateGradient.appiconset/AppIconElevateGradient-1024.png");
    await mkdir(path.dirname(dest), { recursive: true });
    execFileSync("/usr/bin/sips", ["-s", "format", "png", "-c", "1068", "1068", source, "--out", dest], { stdio: "inherit" });
    execFileSync("/usr/bin/sips", ["-z", "1024", "1024", dest], { stdio: "inherit" });
    // Keep the primary icon and the Live Activity mark on the approved brand too.
    await cp(dest, path.join(root, "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png"));
    const widgetLogo = path.join(root, "ios/App/LevelUpTimerWidget/Assets.xcassets/TimerLogoLevelUp.imageset/level-up.png");
    execFileSync("/usr/bin/sips", ["-s", "format", "png", "-z", "256", "256", source, "--out", widgetLogo], { stdio: "inherit" });
}
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const relativePath of [...files, ...directories]) {
    const source = path.join(root, relativePath);
    const sourceStat = await stat(source).catch(() => null);
    if (!sourceStat) throw new Error(`Native build source is missing: ${relativePath}`);
    await cp(source, path.join(output, relativePath), {
        recursive: sourceStat.isDirectory()
    });
}

// Validate the files actually copied into the native bundle, not just the source.
const { EXERCISE_THUMBNAILS } = await import('../js/workouts/exercise-thumbnail-manifest.js');
for (const file of new Set(Object.values(EXERCISE_THUMBNAILS).flatMap(Object.values))) {
    const bundled = await readFile(path.join(output, file));
    if (bundled.toString('ascii', 0, 4) !== 'RIFF' || bundled.toString('ascii', 8, 12) !== 'WEBP') {
        throw new Error(`Invalid packaged exercise thumbnail: ${file}`);
    }
}
console.log(`Prepared Capacitor web assets in ${path.relative(root, output)}/; verified ${Object.keys(EXERCISE_THUMBNAILS).length} exercise thumbnail mappings`);
