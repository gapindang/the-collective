import { NextRequest, NextResponse } from "next/server";
export async function proxy(request: NextRequest) {
    const protectedPage = request.nextUrl.pathname === "/dashboard" || request.nextUrl.pathname.startsWith("/dashboard/");
    const refresh = request.cookies.get("collective-refresh")?.value;
    if (protectedPage && ((!request.cookies.has("collective-access") && !refresh) || !process.env.NEXT_PUBLIC_SUPABASE_URL))
        return NextResponse.redirect(new URL("/login", request.url));
    if (request.cookies.has("collective-access") || !refresh || !process.env.NEXT_PUBLIC_SUPABASE_URL)
        return NextResponse.next();
    try {
        const result = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: refresh }), signal: AbortSignal.timeout(10000) });
        if (!result.ok) {
            const next = protectedPage ? NextResponse.redirect(new URL("/login", request.url)) : NextResponse.next();
            if (result.status < 500) {
                next.cookies.delete("collective-refresh");
                next.cookies.delete("collective-access");
            }
            return next;
        }
        const data = await result.json();
        request.cookies.set("collective-access", data.access_token);
        request.cookies.set("collective-refresh", data.refresh_token);
        const next = NextResponse.next({ request });
        const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
        next.cookies.set("collective-access", data.access_token, { ...options, maxAge: Math.max(30, data.expires_in - 60) });
        next.cookies.set("collective-refresh", data.refresh_token, { ...options, maxAge: 2592000 });
        return next;
    }
    catch {
        return NextResponse.next();
    }
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|art/).*)"] };
