// Starts one of R3NE's two agent servers, "r3ne" or "r3ne-timeline".
//
// R3NE.app carries them (since 0.10.2), so updating the app updates them too.
// This runs the newest copy: the one in the app in the Applications folder, or
// the one that came with the plugin when the app is older or is not there.
// R3NE_APP=/path/to/R3Ne.app uses that app's copy.
import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

function versionOf(file) {
  try {
    const fd = openSync(file, "r");
    const head = Buffer.alloc(400);
    readSync(fd, head, 0, 400, 0);
    closeSync(fd);
    const found = head.toString("utf8").match(/^\/\/ r3ne-agent-tools ([\d.]+)/m);
    return found ? found[1].split(".").map(Number) : null;
  } catch {
    return null;
  }
}

function newer(a, b) {
  for (let i = 0; i < 4; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

export async function launch(name) {
  const inApp = (app) => join(app, "Contents/Resources/AgentTools", `${name}.mjs`);
  const files = process.env.R3NE_APP
    ? [inApp(process.env.R3NE_APP)]
    : ["/Applications", join(homedir(), "Applications")].flatMap((d) => [inApp(join(d, "R3Ne.app")), inApp(join(d, "R3NE.app"))]);

  let best = { file: join(here, "dist", `${name}.mjs`) };
  best.version = versionOf(best.file);
  for (const file of files) {
    const version = versionOf(file);
    if (version && (!best.version || process.env.R3NE_APP || newer(version, best.version))) best = { file, version };
  }

  // For `health`: says when the plugin (its skills) is behind the app.
  try {
    process.env.R3NE_PLUGIN_VERSION = JSON.parse(readFileSync(join(here, "../.claude-plugin/plugin.json"), "utf8")).version;
  } catch {}
  await import(pathToFileURL(best.file).href);
}
