import { lookup } from "node:dns/promises";
import { request as httpsRequest } from "node:https";
import { request as httpRequest } from "node:http";
import type { LookupFunction } from "node:net";
import { isPublicAddress, safeRemoteUrl } from "./network-policy.ts";
export async function safeFetch(value: string, accept = "text/html", maxBytes = 2000000): Promise<{
    body: Buffer;
    url: string;
    type: string;
}> {
    let url = safeRemoteUrl(value);
    for (let hop = 0; hop < 4; hop++) {
        const hostname = url.hostname.replace(/^\[|\]$/g, "");
        const addresses = await Promise.race([lookup(hostname, { all: true, verbatim: true }), new Promise<never>((_, reject) => { const timer = setTimeout(() => reject(new Error("DNS lookup timed out.")), 4000); timer.unref(); })]);
        if (!addresses.length || addresses.some(a => !isPublicAddress(a.address)))
            throw new Error("This URL resolves to a private or reserved network.");
        const pinned = addresses[0];
        const result = await new Promise<{
            status: number;
            location?: string;
            body: Buffer;
            type: string;
        }>((resolve, reject) => {
            const timer = setTimeout(() => { req.destroy(new Error("The remote website took too long to respond.")); }, 5000);
            const req = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, { method: "GET", headers: { "User-Agent": "TheCollective-Metadata/1.0", Accept: accept, "Accept-Encoding": "identity" }, lookup: ((_host: string, options: {
                    all?: boolean;
                }, callback: (...args: unknown[]) => void) => {
                    if (options.all)
                        callback(null, [pinned]);
                    else
                        callback(null, pinned.address, pinned.family);
                }) as LookupFunction }, res => {
                const status = res.statusCode || 500;
                const type = String(res.headers["content-type"] || "");
                if ([301, 302, 303, 307, 308].includes(status)) {
                    res.destroy();
                    clearTimeout(timer);
                    resolve({ status, location: res.headers.location, body: Buffer.alloc(0), type });
                    return;
                }
                if (status < 200 || status >= 300) {
                    res.destroy();
                    clearTimeout(timer);
                    reject(new Error("The website did not allow a public preview. Enter the details manually."));
                    return;
                }
                if ((res.headers["content-encoding"] && res.headers["content-encoding"] !== "identity") || Number(res.headers["content-length"]) > maxBytes) {
                    res.destroy();
                    clearTimeout(timer);
                    reject(new Error("The remote response is too large or compressed."));
                    return;
                }
                let size = 0;
                const chunks: Buffer[] = [];
                res.on("data", (chunk: Buffer) => {
                    size += chunk.length;
                    if (size > maxBytes)
                        req.destroy(new Error("The remote response is too large."));
                    else
                        chunks.push(chunk);
                });
                res.on("end", () => { clearTimeout(timer); resolve({ status, body: Buffer.concat(chunks), type }); });
                res.on("error", error => { clearTimeout(timer); reject(error); });
            });
            req.on("error", error => { clearTimeout(timer); reject(error); });
            req.end();
        });
        if (result.location) {
            const next = safeRemoteUrl(new URL(result.location, url).href);
            if (url.protocol === "https:" && next.protocol !== "https:")
                throw new Error("Insecure redirect refused.");
            url = next;
            continue;
        }
        if (result.status >= 300)
            throw new Error("The website redirected without a destination.");
        return { body: result.body, url: url.href, type: result.type };
    }
    throw new Error("The website redirected too many times. Enter the details manually.");
}
function decode(value: string) { return value.replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Math.min(0x10ffff, Number(code)))).replace(/<[^>]*>/g, "").trim(); }
export function extractMetadata(html: string, url: string) {
    const meta: Record<string, string> = {};
    for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
        const attributes: Record<string, string> = {};
        for (const attr of match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))
            attributes[attr[1].toLowerCase()] = decode(attr[2] ?? attr[3] ?? attr[4] ?? "");
        const key = attributes.property || attributes.name;
        if (key && attributes.content)
            meta[key.toLowerCase()] = attributes.content;
    }
    const resolve = (value?: string) => {
        if (!value)
            return "";
        try {
            return safeRemoteUrl(new URL(value, url).href).href;
        }
        catch {
            return "";
        }
    };
    return { title: (meta["og:title"] || meta["twitter:title"] || decode(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "")).slice(0, 120), description: (meta["og:description"] || meta["twitter:description"] || meta.description || "").slice(0, 10000), image: resolve(meta["og:image"] || meta["twitter:image"]), site_name: (meta["og:site_name"] || new URL(url).hostname).slice(0, 100), favicon: resolve(html.match(/<link\b[^>]*rel=["'][^"']*icon[^"']*["'][^>]*href=["']([^"']+)/i)?.[1] || "/favicon.ico") };
}
