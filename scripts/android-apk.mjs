// Build an offline, development-signed APK for a personal ARM64 Android device.
import { execFileSync } from "node:child_process";
import { mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const windows = process.platform === "win32";
const args = [
  ":app:assembleRelease",
  "-PreactNativeArchitectures=arm64-v8a",
  "-Pandroid.enableMinifyInReleaseBuilds=false",
  "-Pandroid.enableShrinkResourcesInReleaseBuilds=false",
  "--max-workers=4",
  "--console=plain",
];
if (!process.argv.includes("--copy-only")) {
  const options = {
    cwd: join(root, "android"),
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "production" },
  };
  if (windows)
    execFileSync("cmd.exe", ["/d", "/c", "gradlew.bat", ...args], options);
  else execFileSync("./gradlew", args, options);
}
const output = join(root, "builds", "Dewstep-arm64.apk");
mkdirSync(join(root, "builds"), { recursive: true });
copyFileSync(
  join(
    root,
    "android",
    "app",
    "build",
    "outputs",
    "apk",
    "release",
    "app-release.apk",
  ),
  output,
);
console.log("Personal test build saved to " + output);
