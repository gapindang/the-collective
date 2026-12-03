import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { checkOrigin, failure, jsonBody, rateLimit } from "@/lib/http";
import { backend, backendUrl, sessionCookies, clearSession, token, AppError } from "@/lib/supabase";
import { currentMember } from "@/lib/auth";
import { siteUrl } from "@/lib/brand";
export async function POST(request: Request) {
    try {
        checkOrigin(request);
        const body = await jsonBody(request, 8000);
        const action = z.enum(["login", "logout", "forgot", "recover", "password"]).parse(body.action);
        rateLimit(`auth:${request.headers.get("x-forwarded-for")?.split(",")[0] || "local"}`, 15, 60000);
        if (action === "logout") {
            const access = await token();
            if (access) {
                try {
                    await backend("/auth/v1/logout", { method: "POST" }, access);
                }
                catch { }
            }
            await clearSession();
            return NextResponse.json({ ok: true });
        }
        if (action === "forgot") {
            const email = z.email().parse(body.email);
            await backend(`/auth/v1/recover?redirect_to=${encodeURIComponent(`${siteUrl}/auth/confirm?next=/reset-password`)}`, { method: "POST", body: JSON.stringify({ email }) });
            return NextResponse.json({ ok: true });
        }
        if (action === "recover") {
            const access = z.string().min(20).max(12000).parse(body.access_token);
            const refresh = z.string().min(5).max(2000).parse(body.refresh_token);
            await backend("/auth/v1/user", {}, access);
            await sessionCookies(access, refresh);
            const jar = await cookies();
            jar.set("collective-recovery", "1", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
            return NextResponse.json({ ok: true });
        }
        if (action === "password") {
            const access = await token();
            if (!access || !(await cookies()).has("collective-recovery"))
                throw new AppError("Open the password recovery link from your email first.", 401);
            await backend("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: z.string().min(12).max(128).parse(body.password) }) }, access);
            (await cookies()).delete("collective-recovery");
            return NextResponse.json({ ok: true });
        }
        const email = z.email().parse(body.email);
        const password = z.string().min(1).max(128).parse(body.password);
        const result = await fetch(`${backendUrl()}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(15000) });
        if (!result.ok)
            throw new AppError("Email or password is incorrect, or your invitation is not active.", 401);
        const session = await result.json();
        await sessionCookies(session.access_token, session.refresh_token, Math.max(30, session.expires_in - 60));
        const member = await currentMember();
        if (!member) {
            await clearSession();
            throw new AppError("This account has not been authorized to join the collective.", 403);
        }
        return NextResponse.json({ ok: true });
    }
    catch (error) {
        return failure(error);
    }
}
