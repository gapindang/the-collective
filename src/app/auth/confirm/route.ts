import { NextResponse } from "next/server";
import { z } from "zod";
import { backend, sessionCookies } from "@/lib/supabase";
import { cookies } from "next/headers";
export async function GET(request: Request) {
    const url = new URL(request.url);
    try {
        const token_hash = z.string().min(10).max(2000).parse(url.searchParams.get("token_hash"));
        const type = z.enum(["invite", "recovery"]).parse(url.searchParams.get("type"));
        const data = await backend<{
            access_token: string;
            refresh_token: string;
            expires_in: number;
        }>("/auth/v1/verify", { method: "POST", body: JSON.stringify({ token_hash, type }) });
        await sessionCookies(data.access_token, data.refresh_token, Math.max(30, data.expires_in - 60));
        (await cookies()).set("collective-recovery", "1", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
        return NextResponse.redirect(new URL("/reset-password", url));
    }
    catch {
        return NextResponse.redirect(new URL("/login?error=expired", url));
    }
}
