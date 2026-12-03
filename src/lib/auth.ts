import "server-only";
import { redirect } from "next/navigation";
import { backend, token, AppError } from "./supabase";
import { configured } from "./brand";
import type { Profile } from "./types";
export async function currentMember(): Promise<Profile | null> {
    if (!configured)
        return null;
    const access = await token();
    if (!access)
        return null;
    let user: {
        id: string;
    };
    try {
        user = await backend("/auth/v1/user", {}, access);
    }
    catch (error) {
        if (error instanceof AppError && [401, 403].includes(error.status))
            return null;
        throw error;
    }
    const profiles = await backend<Profile[]>(`/rest/v1/profiles?id=eq.${user.id}&select=*`, {}, access);
    return profiles[0] || null;
}
export async function requireMember(admin = false) {
    const member = await currentMember();
    if (!member)
        throw new AppError("Sign in with an invited team account.", 401);
    if (admin && member.role !== "admin")
        throw new AppError("Administrator access required.", 403);
    return member;
}
export async function pageMember(admin = false) {
    const member = await currentMember();
    if (!member)
        redirect("/login");
    if (admin && member.role !== "admin")
        redirect("/dashboard");
    return member;
}
