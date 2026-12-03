import { NextResponse } from "next/server";
import { backend, token } from "@/lib/supabase";
import { failure } from "@/lib/http";
export async function GET(request: Request) {
    try {
        const path = new URL(request.url).searchParams.get("path") || "";
        if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/.test(path))
            return new NextResponse(null, { status: 400 });
        const signed = await backend<{
            signedURL: string;
        }>(`/storage/v1/object/sign/project-media/${path}`, { method: "POST", body: JSON.stringify({ expiresIn: 60 }) }, await token());
        const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1${signed.signedURL.startsWith("/") ? "" : "/"}${signed.signedURL}`;
        return NextResponse.redirect(url, { status: 307, headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" } });
    }
    catch (e) {
        return failure(e);
    }
}
