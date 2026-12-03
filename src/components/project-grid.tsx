"use client";
import { useState } from "react";
import { Search, Grid2X2, Columns3, SlidersHorizontal, X } from "lucide-react";
import { ProjectCard } from "./project-card";
import { EmptyState } from "./ui";
import type { Project, Category, Profile } from "@/lib/types";
export function ProjectGrid({ projects, categories, members, initialCreator = "" }: {
    projects: Project[];
    categories: Category[];
    members: Profile[];
    initialCreator?: string;
}) {
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [platform, setPlatform] = useState("");
    const [creator, setCreator] = useState(initialCreator);
    const [sort, setSort] = useState("newest");
    const [view, setView] = useState("grid");
    const [limit, setLimit] = useState(9);
    const [filters, setFilters] = useState(false);
    const result = projects.filter(p => (!category || p.category_id === category) && (!platform || p.platform === platform) && (!creator || p.created_by === creator || p.collaborators.some(c => c.user.id === creator)) && [p.title, p.description, p.category?.name, p.creator.full_name, ...p.tags, ...p.collaborators.map(c => c.user.full_name)].join(" ").toLowerCase().includes(query.toLowerCase())).sort((a, b) => sort === "popular" ? b.view_count - a.view_count : sort === "alphabetical" ? a.title.localeCompare(b.title) : (sort === "oldest" ? 1 : -1) * (Date.parse(a.published_at || a.created_at) - Date.parse(b.published_at || b.created_at)));
    const reset = () => { setQuery(""); setCategory(""); setPlatform(""); setCreator(""); setLimit(9); };
    return <><div className="gallery-toolbar"><label className="search-box"><Search size={19}/><input placeholder="Find your next inspiration…" aria-label="Search projects" value={query} onChange={e => { setQuery(e.target.value); setLimit(9); }}/>{query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={16}/></button>}</label><button className={`filter-toggle button button-light ${filters ? "selected" : ""}`} onClick={() => setFilters(!filters)} aria-expanded={filters}><SlidersHorizontal size={16}/>Filters</button><label className="sort-box"><span className="sr-only">Sort projects</span><select value={sort} onChange={e => setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="alphabetical">A–Z</option><option value="popular">Most viewed</option></select></label><div className="view-toggle"><button className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} aria-label="Grid view" aria-pressed={view === "grid"}><Grid2X2 size={18}/></button><button className={view === "masonry" ? "active" : ""} onClick={() => setView("masonry")} aria-label="Masonry view" aria-pressed={view === "masonry"}><Columns3 size={18}/></button></div></div><div className="category-tabs" role="group" aria-label="Filter by category"><button className={!category ? "active" : ""} onClick={() => { setCategory(""); setLimit(9); }}>All projects <span>{projects.length}</span></button>{categories.map(c => <button key={c.id} className={category === c.id ? "active" : ""} onClick={() => { setCategory(c.id); setLimit(9); }}>{c.name}</button>)}</div>{filters && <div className="expanded-filters"><label>Platform<select value={platform} onChange={e => { setPlatform(e.target.value); setLimit(9); }}><option value="">All platforms</option>{[...new Set(projects.map(p => p.platform))].sort().map(p => <option key={p}>{p}</option>)}</select></label><label>Creator<select value={creator} onChange={e => { setCreator(e.target.value); setLimit(9); }}><option value="">Everyone</option>{members.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select></label><button className="text-button" onClick={reset}>Clear filters</button></div>}<div className="results-meta"><span>{result.length} PROJECT{result.length !== 1 && "S"} / MANY PERSPECTIVES</span>{(query || category || platform || creator) && <button className="text-button" onClick={reset}>Reset filters <X size={13}/></button>}</div>{result.length ? <div className={view === "grid" ? "project-grid" : "project-grid masonry"}>{result.slice(0, limit).map((project, i) => <ProjectCard key={project.id} project={project} index={i}/>)}</div> : <EmptyState><button className="button button-light" onClick={reset}>Clear filters</button></EmptyState>}{limit < result.length && <div className="load-more"><button className="button button-light" onClick={() => setLimit(limit + 9)}>More good stuff <span>+{Math.min(9, result.length - limit)}</span></button></div>}</>;
}
