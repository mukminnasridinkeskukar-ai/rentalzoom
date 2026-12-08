#!/usr/bin/env node
/* Tambahkan `api` ke import @/lib/api pada route yang memakai wrapper api() */
const fs = require("fs");
const path = require("path");
const ROOT = "/home/z/my-project/zoom-rental/src/app/api";

function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else if (f === "route.js") fix(p);
  }
}

function fix(p) {
  let src = fs.readFileSync(p, "utf8");
  const usesApi = /=\s*api\s*\(/.test(src);
  const importRe = /import\s*\{([^}]*)\}\s*from\s*"@\/lib\/api"\s*;/;
  const m = src.match(importRe);
  if (usesApi && m) {
    const names = m[1].split(",").map((s) => s.trim()).filter(Boolean);
    if (!names.includes("api")) {
      names.unshift("api");
      src = src.replace(importRe, `import { ${names.join(", ")} } from "@/lib/api";`);
      fs.writeFileSync(p, src);
      console.log("FIXED", p);
    }
  }
}

walk(ROOT);
console.log("done");
