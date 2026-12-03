import "server-only";
import { cache } from "react";
import { configured, demoMode } from "./brand";
import { demoProjects, demoProfiles, demoCategories, defaultSettings } from "./demo";
import { backend, token } from "./supabase";
import type { Category, Profile, Project, Settings } from "./types";
export const projectSelect = "*,creator:profiles!projects_created_by_fkey(*),category:categories(*),project_tags(tag:tags(name)),project_collaborators(contribution_role,user:profiles(*)),project_images(*)";
type RawProject = Omit<Project, "tags" | "collaborators" | "images"> & {
    project_tags: {
        tag: {
            name: string;
        };
    }[];
    project_collaborators: Project["collaborators"];
    project_images: Project["images"];
};
function normalize(p: RawProject): Project { return { ...p, tags: p.project_tags?.map(t => t.tag.name) || [], collaborators: p.project_collaborators || [], images: p.project_images?.sort((a, b) => a.sort_order - b.sort_order) || [] }; }
export async function projects(manage = false): Promise<Project[]> {
    if (!configured)
        return demoMode && !manage ? demoProjects : [];
    const rows = await backend<RawProject[]>(`/rest/v1/projects?select=${encodeURIComponent(projectSelect)}${manage ? "" : "&status=eq.published"}&order=created_at.desc&limit=1000`, {}, manage ? await token() : undefined);
    return rows.map(normalize);
}
export async function projectBySlug(slug: string) {
    if (!configured)
        return demoMode ? demoProjects.find(p => p.slug === slug) : undefined;
    const rows = await backend<RawProject[]>(`/rest/v1/projects?slug=eq.${encodeURIComponent(slug)}&status=eq.published&select=${encodeURIComponent(projectSelect)}&limit=1`);
    return rows[0] ? normalize(rows[0]) : undefined;
}
export async function profiles(): Promise<Profile[]> { return configured ? backend("/rest/v1/profiles?select=*&order=full_name.asc") : demoMode ? demoProfiles : []; }
export async function categories(): Promise<Category[]> { return configured ? backend("/rest/v1/categories?select=*&order=name.asc") : demoMode ? demoCategories : []; }
export const settings = cache(async (): Promise<Settings> => {
    if (!configured)
        return defaultSettings;
    const data = await backend<Settings[]>("/rest/v1/site_settings?id=eq.1&select=*");
    return data[0] || defaultSettings;
});
