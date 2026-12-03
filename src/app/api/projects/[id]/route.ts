import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { backend, token, AppError } from "@/lib/supabase";
import { checkOrigin, jsonBody, failure } from "@/lib/http";
export async function DELETE(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        checkOrigin(request);
        const member = await requireMember();
        const id = z.uuid().parse((await params).id);
        const access = (await token())!;
        const rows = await backend<{
            id: string;
            created_by: string;
        }[]>(`/rest/v1/projects?id=eq.${id}&select=id,created_by`, {}, access);
        if (!rows[0] || (member.role !== "admin" && rows[0].created_by !== member.id))
            throw new AppError("Project not found or access denied.", 403);
        // Remove storage before its ownership record is deleted. A failed cleanup leaves the project intact.
        const files = await backend<{
            name: string;
        }[]>("/storage/v1/object/list/project-media", { method: "POST", body: JSON.stringify({ prefix: `${rows[0].created_by}/${id}`, limit: 1000 }) }, access);
        if (files.length)
            await backend("/storage/v1/object/project-media", { method: "DELETE", body: JSON.stringify({ prefixes: files.map(f => `${rows[0].created_by}/${id}/${f.name}`) }) }, access);
        await backend(`/rest/v1/projects?id=eq.${id}`, { method: "DELETE" }, access);
        return NextResponse.json({ ok: true });
    }
    catch (e) {
        return failure(e);
    }
}
export async function PATCH(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        checkOrigin(request);
        await requireMember(true);
        const id = z.uuid().parse((await params).id);
        const body = z.object({ is_featured: z.boolean().optional(), status: z.enum(["published", "archived", "draft"]).optional() }).strict().parse(await jsonBody(request));
        const rows = await backend<{
            id: string;
        }[]>(`/rest/v1/projects?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) }, await token());
        if (!rows.length)
            throw new AppError("Project not found.", 404);
        return NextResponse.json({ ok: true });
    }
    catch (e) {
        return failure(e);
    }
}
