// Read-only preflight. Keys and passwords are never printed.
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
if (existsSync(".env.local")) loadEnvFile(".env.local");
let failures = 0;
function report(ok, message) {
  console.log(`${ok ? "OK" : "MISSING"} ${message}`);
  if (!ok) failures++;
}
const env = process.env;
const backend = env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const site = env.NEXT_PUBLIC_SITE_URL;
function validOrigin(value, httpsOnly = false) {
  try {
    const url = new URL(value);
    return (httpsOnly ? url.protocol === "https:" : ["http:", "https:"].includes(url.protocol)) && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
  } catch { return false; }
}
report(validOrigin(backend, true), "NEXT_PUBLIC_SUPABASE_URL: HTTPS project origin");
report(Boolean(key && (key.startsWith("sb_publishable_") || key.startsWith("eyJ"))), "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY configured");
report(validOrigin(site), "NEXT_PUBLIC_SITE_URL: site origin");
report(env.NEXT_PUBLIC_DEMO_MODE === "false", "NEXT_PUBLIC_DEMO_MODE=false for live data");
console.log(`${env.SUPABASE_SERVICE_ROLE_KEY ? "OK" : "OPTIONAL"} server service-role key for invitations and view statistics`);
if (validOrigin(backend, true) && key) {
  const headers = { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}) };
  const paths = [
    ["/auth/v1/settings", "Auth API reachable"],
    ["/rest/v1/site_settings?id=eq.1&select=id", "site_settings migration and public read policy"],
    ["/rest/v1/projects?select=id&limit=1", "projects migration and public read policy"],
    ["/rest/v1/categories?select=id&limit=1", "categories migration and public read policy"],
  ];
  for (const [path, label] of paths) {
    try {
      const result = await fetch(backend + path, { headers, signal: AbortSignal.timeout(10000) });
      report(result.ok, `${label} (HTTP ${result.status})`);
      if (result.ok && path === "/auth/v1/settings") {
        const settings = await result.json();
        report(settings.disable_signup === true, "public Auth signup disabled");
      }
      if (result.ok && path.startsWith("/rest/v1/site_settings")) {
        report((await result.json()).length === 1, "initial site_settings record exists");
      }
    } catch { report(false, `${label}: could not reach Supabase`); }
  }
}
console.log(failures ? `Setup needs attention: ${failures} check(s). See docs/SETUP.md.` : "Configuration checks passed. Live login/upload/publishing tests are still required.");
process.exitCode = failures ? 1 : 0;
