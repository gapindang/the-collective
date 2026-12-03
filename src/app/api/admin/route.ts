import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { backend, backendUrl, token, AppError } from "@/lib/supabase";
import { checkOrigin, jsonBody, failure } from "@/lib/http";
import { httpUrl, imageUrl, slugify } from "@/lib/validation";
import { siteUrl } from "@/lib/brand";
export async function POST(request: Request) {
    try {
        checkOrigin(request);
        const admin = await requireMember(true);
        const body = await jsonBody(request);
        const access = (await token())!;
        if (body.action === "invite") {
            const email = z.email().max(254).parse(body.email).toLowerCase();
            const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
            if (!key)
                throw new AppError("Add the server-only service role key to enable invitations.", 503);
            await backend("/rest/v1/rpc/consume_member_limit", { method: "POST", body: JSON.stringify({ action_name: "invite" }) }, access);
            await backend("/rest/v1/team_invitations?on_conflict=email", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ email, invited_by: admin.id }) }, access);
            const response = await fetch(`${backendUrl()}/auth/v1/invite?redirect_to=${encodeURIComponent(`${siteUrl}/reset-password`)}`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ email }), signal: AbortSignal.timeout(15000) });
            if (!response.ok)
                throw new AppError("Invitation could not be sent. The account may already exist; check Supabase Auth and email configuration.");
            return NextResponse.json({ ok: true });
        }
        if (body.action === "role") {
            const id = z.uuid().parse(body.id), role = z.enum(["member", "admin"]).parse(body.role);
            await backend("/rest/v1/rpc/set_member_role", { method: "POST", body: JSON.stringify({ p_id: id, p_role: role }) }, access);
            return NextResponse.json({ ok: true });
        }
        if (body.action === "category") {
            const name = z.string().trim().min(2).max(60).parse(body.name);
            await backend("/rest/v1/categories", { method: "POST", body: JSON.stringify({ name, slug: slugify(name), description: "" }) }, access);
            return NextResponse.json({ ok: true });
        }
        if (body.action === "delete-category") {
            const id = z.uuid().parse(body.id);
            await backend(`/rest/v1/categories?id=eq.${id}`, { method: "DELETE" }, access);
            return NextResponse.json({ ok: true });
        }
        if (body.action === "settings") {
            const data = z.object({ site_name: z.string().trim().min(2).max(60), tagline: z.string().trim().min(2).max(100), about_description: z.string().trim().max(3000), contact_email: z.union([z.email(), z.literal("")]), logo_url: imageUrl, social_links: z.record(z.string().max(30), httpUrl).refine(v => Object.keys(v).length <= 8) }).parse(body.settings);
            await backend("/rest/v1/site_settings?id=eq.1", { method: "PATCH", body: JSON.stringify({ ...data, logo_url: data.logo_url || null }) }, access);
            return NextResponse.json({ ok: true });
        }
        throw new AppError("Unknown action.");
    }
    catch (e) {
        return failure(e);
    }
}
