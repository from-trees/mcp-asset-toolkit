import { chmod, mkdir, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const transfer = [
  "packages/binary-transfer/base64.js",
  "packages/binary-transfer/sha256.js",
  "packages/binary-transfer/upload.js",
  "packages/cabinitron/adapter.js",
];
const skills = {
  "mcp-binary-transfer": transfer,
  "cabinitron-asset-authoring": [
    "packages/asset-generation/glb.js",
    "packages/asset-generation/png.js",
    ...transfer,
  ],
};
const epoch = new Date("2000-01-01T00:00:00Z");
for (const [name, modules] of Object.entries(skills)) {
  const root = resolve("dist", name);
  const bundle = (await Promise.all(modules.map(async path => {
    const source = await readFile(path, "utf8");
    return `\n// ${path}\n${source.replace(/^import .*;$/gm, "").replace(/^export /gm, "")}`;
  }))).join("");
  const files = {
    "SKILL.md": await readFile(`skills/${name}/SKILL.md`),
    "agents/openai.yaml": await readFile(`skills/${name}/agents/openai.yaml`),
    "references/portable.js": bundle,
  };

  await rm(root, { recursive: true, force: true });
  for (const [file, content] of Object.entries(files)) {
    const target = resolve(root, name, file);
    await mkdir(resolve(target, ".."), { recursive: true });
    await writeFile(target, content);
    await chmod(target, 0o644);
    await utimes(target, epoch, epoch);
  }
  const env = { ...process.env, TZ: "UTC" };
  delete env.ZIPOPT;
  execFileSync("zip", ["-qX0", "skill.zip", ...Object.keys(files).map(file => `${name}/${file}`)], {
    cwd: root,
    env,
  });
}
