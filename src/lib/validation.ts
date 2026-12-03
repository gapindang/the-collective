import { z } from "zod";
export const httpUrl = z.string().trim().max(2048).url().refine(value => {
    try {
        const u = new URL(value);
        return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password;
    }
    catch {
        return false;
    }
}, "Use a valid HTTP or HTTPS URL without credentials.");
export const imageUrl = z.union([httpUrl, z.literal("")]);
export const projectSchema = z.object({
    title: z.string().trim().min(3).max(120), description: z.string().trim().min(20).max(10000),
    project_url: httpUrl, thumbnail_url: imageUrl.default(""),
    category_id: z.uuid().nullable(), tags: z.array(z.string().trim().min(1).max(30)).max(10),
    collaborators: z.array(z.object({ user_id: z.uuid(), contribution_role: z.string().trim().max(80) })).max(20),
    gallery: z.array(z.object({ image_url: httpUrl, alt_text: z.string().trim().min(1).max(200) })).max(8),
    completed_at: z.union([z.iso.date(), z.literal("")]).default(""), status: z.enum(["draft", "published", "archived"]),
});
export const profileSchema = z.object({ full_name: z.string().trim().min(2).max(80), username: z.string().regex(/^[a-z0-9_-]{3,40}$/), specialization: z.string().trim().max(100), bio: z.string().trim().max(1000), avatar_url: imageUrl, social_links: z.record(z.string().max(30), httpUrl).refine(v => Object.keys(v).length <= 8) });
export function slugify(text: string) { return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90) || "project"; }
export function detectPlatform(value: string) {
    try {
        const host = new URL(value).hostname.toLowerCase();
        const platforms: Record<string, string> = { "figma.com": "Figma", "canva.com": "Canva", "github.com": "GitHub", "behance.net": "Behance", "dribbble.com": "Dribbble", "youtube.com": "YouTube", "youtu.be": "YouTube", "drive.google.com": "Google Drive", "notion.so": "Notion", "notion.site": "Notion", "vercel.app": "Vercel" };
        return Object.entries(platforms).find(([domain]) => host === domain || host.endsWith(`.${domain}`))?.[1] || "Website";
    }
    catch {
        return "Website";
    }
}
