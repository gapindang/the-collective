import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { backend, backendUrl, token, AppError } from "@/lib/supabase";
import { checkOrigin, failure, boundedFormData } from "@/lib/http";
import { siteUrl } from "@/lib/brand";
export const runtime = "nodejs";
export async function POST(request: Request) {
    try {
        checkOrigin(request);
        const member = await requireMember();
        const access = (await token())!;
        await backend("/rest/v1/rpc/consume_member_limit", { method: "POST", body: JSON.stringify({ action_name: "upload" }) }, access);
        const body = await boundedFormData(request, 5300000);
        const file = body.get("file");
        const project = z.uuid().parse(body.get("project_id"));
        if (!(file instanceof File) || file.size > 5 * 1024 * 1024 || file.size === 0 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
            throw new AppError("Choose a JPEG, PNG, or WebP image up to 5 MB.");
        const rows = await backend<{
            created_by: string;
        }[]>(`/rest/v1/projects?id=eq.${project}&select=created_by`, {}, access);
        const owner = rows[0]?.created_by || member.id;
        if (owner !== member.id && member.role !== "admin")
            throw new AppError("Access denied.", 403);
        const buffer = Buffer.from(await file.arrayBuffer());
        const image = sharp(buffer, { limitInputPixels: 24000000, animated: false });
        const meta = await image.metadata();
        if (!["jpeg", "png", "webp"].includes(meta.format || ""))
            throw new AppError("Unsupported image data.");
        const optimized = await image.rotate().resize(1600, 1000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
        const path = `${owner}/${project}/${randomUUID()}.webp`;
        const response = await fetch(`${backendUrl()}/storage/v1/object/project-media/${path}`, { method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, Authorization: `Bearer ${access}`, "Content-Type": "image/webp", "x-upsert": "false" }, body: new Uint8Array(optimized), signal: AbortSignal.timeout(15000) });
        if (!response.ok)
            throw new AppError("The upload failed. Check the private storage bucket policies.");
        return NextResponse.json({ url: `${siteUrl}/api/media?path=${encodeURIComponent(path)}` });
    }
    catch (e) {
        return failure(e);
    }
}
