"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Trash2, Star, ExternalLink, Search } from "lucide-react";
import type { Project } from "@/lib/types";
import { ConfirmDialog, useToast } from "./interactions";
import { EmptyState } from "./ui";
export function DashboardProjects({ projects, admin }: {
    projects: Project[];
    admin: boolean;
}) {
    const router = useRouter();
    const toast = useToast();
    const [remove, setRemove] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("");
    const filtered = projects.filter(p => (!status || p.status === status) && `${p.title} ${p.creator.full_name}`.toLowerCase().includes(query.toLowerCase()));
    async function update(id: string, body: object) {
        setBusy(true);
        try {
            const r = await fetch(`/api/projects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
            const d = await r.json();
            if (!r.ok)
                throw new Error(d.error);
            toast("Project updated.");
            router.refresh();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : "Unable to update.");
        }
        finally {
            setBusy(false);
        }
    }
    async function destroy() {
        setBusy(true);
        try {
            const r = await fetch(`/api/projects/${remove}`, { method: "DELETE" });
            const d = await r.json();
            if (!r.ok)
                throw new Error(d.error);
            toast("Project deleted.");
            setRemove(null);
            router.refresh();
        }
        catch (e) {
            toast(e instanceof Error ? e.message : "Unable to delete.");
        }
        finally {
            setBusy(false);
        }
    }
    return <><div className="gallery-toolbar"><label className="search-box"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your projects…" aria-label="Search managed projects"/></label><select value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter by status"><option value="">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option><option value="archived">Archived</option></select></div>{filtered.length ? <div className="table-wrap"><table><thead><tr><th>PROJECT</th><th>STATUS</th><th>VIEWS</th><th>ACTIONS</th></tr></thead><tbody>{filtered.map(p => <tr key={p.id}><td><strong>{p.title}</strong><small>{p.creator.full_name} / {p.platform}</small></td><td>{admin ? <select aria-label={`Status of ${p.title}`} value={p.status} disabled={busy} onChange={e => update(p.id, { status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select> : <span className={`status status-${p.status}`}>{p.status}</span>}</td><td>{p.view_count.toLocaleString()}</td><td><div className="table-actions"><Link href={`/dashboard/edit/${p.id}`} aria-label={`Edit ${p.title}`}><Pencil size={15}/></Link>{p.status === "published" && <Link href={`/projects/${p.slug}`} aria-label={`View ${p.title}`}><ExternalLink size={15}/></Link>}{admin && <button disabled={busy} onClick={() => update(p.id, { is_featured: !p.is_featured })} aria-label={`${p.is_featured ? "Unfeature" : "Feature"} ${p.title}`} aria-pressed={p.is_featured}><Star size={15} fill={p.is_featured ? "currentColor" : "none"}/></button>}<button disabled={busy} aria-label={`Delete ${p.title}`} onClick={() => setRemove(p.id)}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <EmptyState title="Your next chapter starts here." text="Add a project or change your search to fill this panel."/>}{remove && <ConfirmDialog title="Delete this project?" onConfirm={destroy} onCancel={() => {
                if (!busy)
                    setRemove(null);
            }} busy={busy}/>}</>;
}
