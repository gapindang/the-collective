import Link from "next/link";
import { Star, ExternalLink } from "lucide-react";
import type { Project } from "@/lib/types";
import { Avatar, PlatformBadge } from "./ui";
export function ProjectCard({ project, index = 0 }: {
    project: Project;
    index?: number;
}) { return <article className="project-card"><Link href={`/projects/${project.slug}`} className="project-cover" aria-label={`View ${project.title}`}><ProjectArtwork project={project}/>{project.is_featured && <span className="featured-label"><Star size={12} fill="currentColor"/>FEATURED</span>}<span className="cover-action">TAKE A LOOK <ExternalLink size={16}/></span></Link><div className="card-content"><div className="card-meta"><span>{String(index + 1).padStart(2, "0")} / {project.category?.name || "Creative work"}</span><PlatformBadge platform={project.platform}/></div><h3><Link href={`/projects/${project.slug}`}>{project.title}</Link></h3><p>{project.description}</p><div className="card-bottom"><Link href={`/projects?creator=${project.created_by}`} className="creator"><Avatar name={project.creator.full_name} image={project.creator.avatar_url} small/>{project.creator.full_name}</Link><span>{new Date(project.published_at || project.created_at).toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" })}</span></div></div></article>; }
export function ProjectArtwork({ project }: {
    project: Pick<Project, "thumbnail_url" | "title" | "platform">;
}) { return project.thumbnail_url ? <img src={project.thumbnail_url} alt={`${project.title} cover`} loading="lazy" decoding="async" referrerPolicy="no-referrer"/> : <div className="placeholder-art"><span className="comic-type">GOOD<br />IDEAS<br />INSIDE.</span><span>{project.platform} / {project.title}</span></div>; }
