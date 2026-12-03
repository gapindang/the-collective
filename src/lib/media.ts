import "server-only";
import { backend } from "./supabase";
import { siteUrl } from "./brand";
export function mediaPath(value: string) {
    try {
        const url = new URL(value, siteUrl);
        if (url.origin !== new URL(siteUrl).origin || url.pathname !== "/api/media")
            return null;
        const path = url.searchParams.get("path");
        return path && /^[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/.test(path) ? path : null;
    }
    catch {
        return null;
    }
}
export async function validateOwnedMedia(value: string, owner: string, project: string, access: string) {
    const path = mediaPath(value);
    if (!path)
        return;
    if (!path.startsWith(`${owner}/${project}/`))
        throw new Error("Choose an image uploaded to this project.");
    const files = await backend<{
        name: string;
    }[]>("/storage/v1/object/list/project-media", { method: "POST", body: JSON.stringify({ prefix: `${owner}/${project}`, limit: 100 }) }, access);
    if (!files.some(f => f.name === path.split("/").at(-1)))
        throw new Error("Uploaded image not found.");
}
