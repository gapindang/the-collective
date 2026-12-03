import { test } from "node:test";
import assert from "node:assert/strict";
import { isPublicAddress, safeRemoteUrl } from "../src/lib/network-policy.ts";
import { safeFetch, extractMetadata } from "../src/lib/safe-fetch.ts";
import { httpUrl, detectPlatform, projectSchema, slugify } from "../src/lib/validation.ts";
import { backendHeaders } from "../src/lib/backend-headers.ts";
test("Supabase publishable keys are never sent as JWTs", () => {
    const headers = backendHeaders("sb_publishable_test");
    assert.equal(headers.get("apikey"), "sb_publishable_test");
    assert.equal(headers.has("authorization"), false);
});
test("Supabase member tokens and legacy anonymous JWT keys use Authorization", () => {
    const headers = backendHeaders("sb_publishable_test", "member.jwt", { Prefer: "return=representation" });
    assert.equal(headers.get("authorization"), "Bearer member.jwt");
    assert.equal(headers.get("apikey"), "sb_publishable_test");
    assert.equal(headers.get("prefer"), "return=representation");
    assert.equal(backendHeaders("eyJlegacy.jwt").get("authorization"), "Bearer eyJlegacy.jwt");
});
test("SSRF: private, loopback, link-local, multicast, reserved and mapped addresses are blocked", () => {
    for (const ip of ["0.0.0.0", "10.0.0.1", "127.0.0.1", "127.99.1.1", "169.254.169.254", "172.16.1.1", "172.31.255.255", "192.168.1.1", "100.64.0.1", "100.127.255.255", "192.0.2.10", "198.51.100.1", "203.0.113.5", "198.18.0.1", "224.0.0.1", "255.255.255.255", "::", "::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "fe80::1", "fc00::1", "fd12::1", "ff02::1", "2001:db8::1", "2001:0::1", "2002:0808:0808::1", "3fff::1", "not-an-ip"])
        assert.equal(isPublicAddress(ip), false, ip);
});
test("SSRF: public unicast addresses are accepted", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "172.32.0.1", "2001:4860:4860::8888", "2606:4700:4700::1111"])
        assert.equal(isPublicAddress(ip), true, ip);
});
test("SSRF: URL normalization cannot disguise loopback or credentials", () => {
    for (const url of ["http://127.1", "http://2130706433", "http://0x7f000001", "http://[::1]", "http://[::ffff:127.0.0.1]", "file:///etc/passwd", "ftp://example.com", "https://user:pass@example.com", "http://localhost", "http://metadata.internal", "http://example.com:8080", "http://example.com."])
        assert.throws(() => safeRemoteUrl(url), url);
});
test("SSRF: blocked addresses are rejected before any HTTP request", async () => { await assert.rejects(() => safeFetch("http://169.254.169.254/latest/meta-data")); await assert.rejects(() => safeFetch("http://127.0.0.1:3000")); });
test("Metadata: handles attribute order, single quotes, relative images, and entity decoding", () => { const data = extractMetadata(`<title>Fallback</title><meta content='A &amp; B' property='og:title'><meta name="description" content="A useful description"><meta content='/cover.jpg' property='og:image'>`, "https://example.com/work"); assert.equal(data.title, "A & B"); assert.equal(data.description, "A useful description"); assert.equal(data.image, "https://example.com/cover.jpg"); });
test("Metadata: rejects unsafe images and strips markup from displayed text", () => { const data = extractMetadata(`<meta property="og:image" content="http://127.1/private"><meta property="og:title" content="&lt;script&gt;bad&lt;/script&gt;hello">`, "https://example.com"); assert.equal(data.image, ""); assert.equal(data.title, "badhello"); });
test("Metadata: missing values allow manual entry", () => { const data = extractMetadata("<html><title>Plain page</title></html>", "https://example.com"); assert.equal(data.title, "Plain page"); assert.equal(data.description, ""); assert.equal(data.image, ""); });
test("Platform detection checks domain boundaries", () => { assert.equal(detectPlatform("https://www.figma.com/design/a"), "Figma"); assert.equal(detectPlatform("https://notfigma.com"), "Website"); assert.equal(detectPlatform("https://figma.com.evil.com"), "Website"); assert.equal(detectPlatform("https://my-app.vercel.app"), "Vercel"); assert.equal(detectPlatform("https://drive.google.com/file/d/a"), "Google Drive"); });
test("External URLs reject non-HTTP protocols and embedded credentials", () => {
    for (const url of ["javascript:alert(1)", "data:image/svg+xml,hi", "https://user:pass@example.com", "not a link"])
        assert.equal(httpUrl.safeParse(url).success, false);
    assert.equal(httpUrl.safeParse("https://example.com/a").success, true);
});
test("Project validation enforces lengths, counts and publication status", () => { const valid = { title: "A shared canvas", description: "A thoughtful collaborative creative project.", project_url: "https://example.com", thumbnail_url: "", category_id: null, tags: ["Design"], collaborators: [], gallery: [], completed_at: "", status: "draft" }; assert.equal(projectSchema.safeParse(valid).success, true); assert.equal(projectSchema.safeParse({ ...valid, status: "hidden" }).success, false); assert.equal(projectSchema.safeParse({ ...valid, tags: Array(11).fill("Tag") }).success, false); assert.equal(projectSchema.safeParse({ ...valid, description: "tiny" }).success, false); assert.equal(projectSchema.safeParse({ ...valid, completed_at: "2026-99-99" }).success, false); assert.equal(projectSchema.safeParse({ ...valid, gallery: [{ image_url: "https://example.com/a.png", alt_text: "" }] }).success, false); });
test("Slugs normalize unicode and punctuation", () => { assert.equal(slugify("Formá — a Shared Canvas!"), "forma-a-shared-canvas"); assert.equal(slugify("!!!"), "project"); });
