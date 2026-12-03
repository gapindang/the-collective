import "server-only";
import { cookies } from "next/headers";
import { configured } from "./brand";
import { backendHeaders } from "./backend-headers";
export class AppError extends Error {
    constructor(message: string, public status = 400) { super(message); }
}
export function backendUrl() {
    if (!configured)
        throw new AppError("Connect Supabase to enable team accounts and publishing.", 503);
    return process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
}
export async function backend<T = unknown>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
    const response = await fetch(`${backendUrl()}${path}`, { ...init, cache: "no-store", headers: backendHeaders(key, token, init.headers), signal: init.signal || AbortSignal.timeout(15000) });
    const body = await response.text();
    if (!response.ok) {
        if (response.status === 401)
            throw new AppError("Your session has expired. Please sign in again.", 401);
        if (response.status === 403)
            throw new AppError("You do not have access to this resource.", 403);
        try {
            const details = JSON.parse(body);
            if (typeof details.message === "string" && details.message.startsWith("Rate limit reached"))
                throw new AppError("Too many requests. Please wait one minute and try again.", 429);
        }
        catch (error) {
            if (error instanceof AppError)
                throw error;
        }
        console.error("Supabase request failed:", path.split("?")[0], response.status);
        throw new AppError(response.status === 409 ? "This name is already in use." : "The request could not be saved. Check your permissions and try again.", response.status >= 500 ? 502 : 400);
    }
    return body ? JSON.parse(body) as T : undefined as T;
}
export async function token() { return (await cookies()).get("collective-access")?.value; }
export async function sessionCookies(access: string, refresh: string, expires = 3600) {
    const jar = await cookies();
    const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
    jar.set("collective-access", access, { ...options, maxAge: expires });
    jar.set("collective-refresh", refresh, { ...options, maxAge: 60 * 60 * 24 * 30 });
}
export async function clearSession() { const jar = await cookies(); jar.delete("collective-access"); jar.delete("collective-refresh"); }
