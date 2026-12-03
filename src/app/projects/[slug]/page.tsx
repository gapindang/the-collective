import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { projectBySlug, projects } from "@/lib/data";
import { demoMode } from "@/lib/brand";
import { Avatar, PlatformBadge } from "@/components/ui";
import { ProjectArtwork, ProjectCard } from "@/components/project-card";
import { ShareButtons } from "@/components/interactions";
import { ViewCounter } from "@/components/view-counter";
export async function generateMetadata({ params }: {
    params: Promise<{
        slug: string;
    }>;
}): Promise<Metadata> {
    const p = await projectBySlug((await params).slug);
    if (!p)
        return { title: "Project not found" };
    return { title: p.title, description: p.description.slice(0, 160), alternates: { canonical: `/projects/${p.slug}` }, openGraph: { title: p.title, description: p.description.slice(0, 160), images: p.thumbnail_url ? [p.thumbnail_url] : ["/opengraph-image"] } };
}
export default async function ProjectDetail({ params }: {
    params: Promise<{
        slug: string;
    }>;
}) {
    const project = await projectBySlug((await params).slug);
    if (!project)
        notFound();
    const all = await projects();
    const index = all.findIndex(p => p.id === project.id);
    const related = all.filter(p => p.id !== project.id).sort((a, b) => Number(b.category_id === project.category_id) - Number(a.category_id === project.category_id)).slice(0, 3);
    const date = (value: string) => new Date(value).toLocaleDateString("en", { dateStyle: "long", timeZone: "UTC" });
    return <div className="container page-content">{!demoMode && <ViewCounter id={project.id}/>}<div className="breadcrumb"><Link href="/projects">The work</Link><span>/</span><span>{project.category?.name || "Creative work"}</span></div><div className="detail-heading"><div><span className="eyebrow">{project.is_featured ? "SELECTED WORK / FEATURED PROJECT" : "FROM THE COLLECTIVE"}</span><h1>{project.title}</h1><div className="tag-list">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div></div><div className="detail-aside"><a href={project.project_url} className="button" target="_blank" rel="noopener noreferrer">{demoMode ? "Visit example platform" : "Visit original project"}<ExternalLink size={17}/></a><ShareButtons title={project.title}/></div></div><div className="detail-cover"><ProjectArtwork project={project}/></div><div className="detail-content"><div><h2>Behind the idea.</h2>{demoMode && <div className="setup-notice">This is an illustrative sample project. The external link opens its example platform.</div>}<div className="detail-description">{project.description}</div>{project.images.length > 0 && <div className="detail-gallery">{project.images.map(img => <img key={img.id} src={img.image_url} alt={img.alt_text} loading="lazy" referrerPolicy="no-referrer"/>)}</div>}</div><aside className="detail-facts"><div><span className="eyebrow">CREATED BY</span><Link className="creator" href={`/projects?creator=${project.created_by}`}><Avatar name={project.creator.full_name} image={project.creator.avatar_url} small/>{project.creator.full_name}</Link></div>{project.collaborators.map(c => <div key={c.user.id}><span className="eyebrow">{c.contribution_role || "COLLABORATOR"}</span><Link className="creator" href={`/projects?creator=${c.user.id}`}><Avatar name={c.user.full_name} image={c.user.avatar_url} small/>{c.user.full_name}</Link></div>)}<div><span className="eyebrow">CATEGORY</span>{project.category?.name || "Uncategorized"}</div><div><span className="eyebrow">PLATFORM</span><PlatformBadge platform={project.platform}/></div><div><span className="eyebrow">PUBLISHED</span>{date(project.published_at || project.created_at)}</div><div><span className="eyebrow">LAST UPDATED</span>{date(project.updated_at)}</div>{project.completed_at && <div><span className="eyebrow">COMPLETED</span>{date(project.completed_at)}</div>}</aside></div><nav className="detail-nav" aria-label="Adjacent projects">{all[index - 1] ? <Link href={`/projects/${all[index - 1].slug}`}><span>PREVIOUS PROJECT</span>{all[index - 1].title}</Link> : <span />}{all[index + 1] && <Link href={`/projects/${all[index + 1].slug}`}><span>NEXT PROJECT</span>{all[index + 1].title}</Link>}</nav>{related.length > 0 && <section className="related"><h2>More from the <span className="serif-word">collective.</span></h2><div className="project-grid">{related.map((p, i) => <ProjectCard key={p.id} project={p} index={i}/>)}</div></section>}</div>;
}
