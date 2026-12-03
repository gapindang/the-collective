import { isIP } from "node:net";
// Deliberately conservative: globally routable unicast addresses only.
export function isPublicAddress(address: string): boolean {
    const version = isIP(address);
    if (version === 4) {
        const [a, b, c] = address.split(".").map(Number);
        return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99) || (b === 2 && c === 0))) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113));
    }
    if (version === 6) {
        const first = Number.parseInt(address.split(":")[0], 16);
        const second = Number.parseInt(address.split(":")[1] || "0", 16);
        return first >= 0x2000 && first <= 0x3fff && first !== 0x2002 && !(first === 0x2001 && (second <= 0x1ff || second === 0xdb8)) && !(first === 0x3fff && second <= 0xfff);
    }
    return false;
}
export function safeRemoteUrl(value: string): URL {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || (url.port && !["80", "443"].includes(url.port)) || url.hostname.endsWith(".") || url.hostname.includes("%") || /(^|\.)(localhost|local|internal|home|test|invalid)$/i.test(url.hostname))
        throw new Error("Use a public HTTP(S) URL on a standard port.");
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && !isPublicAddress(host))
        throw new Error("Private and reserved network addresses are not allowed.");
    return url;
}
