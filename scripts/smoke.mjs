// Run against the local SAMPLE EDITION after npm run build && npm run start.
import assert from "node:assert/strict";
const base = process.env.COLLECTIVE_TEST_URL || "http://127.0.0.1:3000";
for (const path of ["/", "/projects", "/projects/forma", "/team", "/about", "/login", "/reset-password", "/sitemap.xml", "/robots.txt", "/art/forma.svg"]) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  console.log("PASS", path);
}
for (const path of ["/dashboard", "/dashboard/new", "/dashboard/admin", "/dashboard/profile"]) {
  const response = await fetch(base + path, { redirect: "manual" });
  assert.equal(response.status, 307, path);
  assert.equal(new URL(response.headers.get("location"), base).pathname, "/login");
  console.log("PASS protected", path);
}
const missing = await fetch(base + "/projects/missing-project");
assert.equal(missing.status, 404);
const preview = await fetch(base + "/opengraph-image");
assert.equal(preview.status, 200);
assert.match(preview.headers.get("content-type"), /image\/png/);
const forbidden = await fetch(base + "/api/projects", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://untrusted.example" }, body: "{}" });
assert.equal(forbidden.status, 403);
for (const path of ["/api/projects", "/api/metadata", "/api/admin", "/api/uploads"]) {
  const response = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json", Origin: base }, body: "{}" });
  assert.equal(response.status, 401, path);
  console.log("PASS unauthorized", path);
}
const media = await fetch(base + "/api/media?path=../secrets");
assert.equal(media.status, 400);
const html = await (await fetch(base)).text();
assert.match(html, /ONE TEAM/);
assert.match(html, /SAMPLE EDITION/);
console.log("PASS: route, access, CSRF, sample labeling, 404, media and social-image checks.");
