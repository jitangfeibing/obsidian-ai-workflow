// Exercise the same PyYAML parser on Windows hosts which disallow child process pipes.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const {spawnSync} = require("node:child_process");

function convert(code, input) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "obsidian-yaml-"));
  const src = path.join(dir, "input");
  const dest = path.join(dir, "output");
  try {
    fs.writeFileSync(src, input);
    const result = spawnSync(process.env.PYTHON || "python", [
      "-X", "utf8", "-c",
      "import json, sys, yaml, pathlib; source, dest = map(pathlib.Path, sys.argv[1:]); " +
      "text = source.read_text(encoding='utf-8'); dest.write_bytes((" + code + ").encode('utf-8'))",
      src, dest
    ], {stdio:"inherit"});
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error("PyYAML failed: " + result.status);
    return fs.readFileSync(dest, "utf8");
  } finally {
    for (const file of [src, dest]) fs.rmSync(file, {force:true});
    fs.rmdirSync(dir);
  }
}
exports.parseYaml = text => JSON.parse(convert("json.dumps(yaml.safe_load(text),default=str)", text));
exports.stringifyYaml = obj => convert("yaml.safe_dump(json.loads(text),allow_unicode=True,sort_keys=False)", JSON.stringify(obj));
