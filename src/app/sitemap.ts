import type { MetadataRoute } from "next";
import { projects } from "@/lib/data";
import { siteUrl } from "@/lib/brand";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> { const work = await projects(); return [...["", "/projects", "/team", "/about"].map(p => ({ url: `${siteUrl}${p}` })), ...work.map(p => ({ url: `${siteUrl}/projects/${p.slug}`, lastModified: p.updated_at }))]; }
