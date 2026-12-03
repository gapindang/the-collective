import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { backend, token, AppError } from "@/lib/supabase";
import { checkOrigin, jsonBody, failure } from "@/lib/http";
import { projectSchema, detectPlatform, slugify } from "@/lib/validation";
import { validateOwnedMedia } from "@/lib/media";
export async function POST(request: Request) {
    try {
        checkOrigin(request);
        const member = await requireMember();
        const raw = await jsonBody(request);
        const id = z.uuid().parse(raw.id);
        const p = projectSchema.parse(raw);
        const access = (await token())!;
        const existing = await backend<{
            created_by: string;
        }[]>(`/rest/v1/projects?id=eq.${id}&select=created_by`, {}, access);
        const owner = existing[0]?.created_by || member.id;
        if (owner !== member.id && member.role !== "admin")
            throw new AppError("You can edit only your own projects.", 403);
        await validateOwnedMedia(p.thumbnail_url, owner, id, access);
        for (const image of p.gallery)
            await validateOwnedMedia(image.image_url, owner, id, access);
        const result = await backend<{
            id: string;
            slug: string;
        }>("/rest/v1/rpc/save_project", { method: "POST", body: JSON.stringify({ p_id: id, p_project: { title: p.title, slug: slugify(p.title), description: p.description, project_url: p.project_url, thumbnail_url: p.thumbnail_url || null, platform: detectPlatform(p.project_url), category_id: p.category_id, status: p.status, completed_at: p.completed_at || null }, p_tags: p.tags, p_collaborators: p.collaborators, p_images: p.gallery }) }, access);
        return NextResponse.json(result);
    }
    catch (error) {
        return failure(error);
    }
}
