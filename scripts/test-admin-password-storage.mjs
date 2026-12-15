import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

for (const file of ["admin.html", "admin-blog.html"]) {
  const html = await readFile(new URL("../" + file, import.meta.url), "utf8");
  assert.doesNotMatch(html, /sessionStorage|localStorage/, file + " must not persist the admin password in browser storage.");
  assert.match(html, /tok=\$\("pw"\)\.value/, file + " must still send the password for authentication.");
}
console.log("Admin password storage checks passed.");
