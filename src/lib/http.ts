import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./supabase";
export function checkOrigin(request: Request) {
    const origin = request.headers.get("origin");
    const url = new URL(request.url);
    // Next.js can use an internal hostname in request.url. The browser's Host
    // and the proxy-provided scheme retain the public request origin.
    const host = request.headers.get("host") || url.host;
    const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() || url.protocol.slice(0, -1);
    if (!origin || !["http", "https"].includes(protocol) || origin !== `${protocol}://${host}`)
        throw new AppError("Request origin not allowed.", 403);
}
export async function jsonBody(request: Request, max = 50000) {
    if (Number(request.headers.get("content-length")) > max)
        throw new AppError("Request too large.", 413);
    const reader = request.body?.getReader();
    if (!reader)
        throw new AppError("Missing request body.");
    let text = "";
    let size = 0;
    const decoder = new TextDecoder();
    while (true) {
        const { done, value } = await reader.read();
        if (done)
            break;
        size += value.byteLength;
        if (size > max) {
            await reader.cancel();
            throw new AppError("Request too large.", 413);
        }
        text += decoder.decode(value, { stream: true });
    }
    try {
        return JSON.parse(text + decoder.decode());
    }
    catch {
        throw new AppError("Invalid JSON.");
    }
}
export function failure(error: unknown) {
    if (error instanceof ZodError)
        return NextResponse.json({ error: error.issues[0]?.message || "Check the form." }, { status: 400 });
    if (error instanceof AppError)
        return NextResponse.json({ error: error.message }, { status: error.status });
    console.error(error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
const buckets = new Map<string, {
    count: number;
    until: number;
}>();
export async function boundedFormData(request: Request, max: number) {
    if (Number(request.headers.get("content-length")) > max)
        throw new AppError("Images must be 5 MB or smaller.", 413);
    const reader = request.body?.getReader();
    if (!reader)
        throw new AppError("Missing upload.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done)
            break;
        size += value.byteLength;
        if (size > max) {
            await reader.cancel();
            throw new AppError("Images must be 5 MB or smaller.", 413);
        }
        chunks.push(value);
    }
    return new Response(Buffer.concat(chunks), { headers: { "Content-Type": request.headers.get("content-type") || "" } }).formData();
}
export function rateLimit(key: string, limit: number, windowMs = 60000) {
    const now = Date.now();
    if (buckets.size > 5000)
        for (const [k, v] of buckets)
            if (v.until < now)
                buckets.delete(k);
    const bucket = buckets.get(key);
    if (!bucket || bucket.until < now) {
        buckets.set(key, { count: 1, until: now + windowMs });
        return;
    }
    if (++bucket.count > limit)
        throw new AppError("Too many requests. Please wait and try again.", 429);
}
