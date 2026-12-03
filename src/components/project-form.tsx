"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Sparkles } from "lucide-react";
import type { Profile, Category, Project } from "@/lib/types";
import { projectSchema, detectPlatform } from "@/lib/validation";
import { ThumbnailUploader } from "./thumbnail-uploader";
import { ProjectCard } from "./project-card";
import { PlatformBadge } from "./ui";
import { useToast } from "./interactions";
export function ProjectForm({ project, categories, members, member }: {
    project?: Project;
    categories: Category[];
    members: Profile[];
    member: Profile;
}) {
    const router = useRouter();
    const toast = useToast();
    const [id] = useState(() => project?.id || crypto.randomUUID());
    const [title, setTitle] = useState(project?.title || "");
    const [description, setDescription] = useState(project?.description || "");
    const [url, setUrl] = useState(project?.project_url || "");
    const [thumbnail, setThumbnail] = useState(project?.thumbnail_url || "");
    const [category, setCategory] = useState(project?.category_id || "");
    const [tags, setTags] = useState(project?.tags.join(", ") || "");
    const [completed, setCompleted] = useState(project?.completed_at || "");
    const [collaborators, setCollaborators] = useState<{
        user_id: string;
        contribution_role: string;
    }[]>(project?.collaborators.map(c => ({ user_id: c.user.id, contribution_role: c.contribution_role })) || []);
    const [gallery, setGallery] = useState<{
        image_url: string;
        alt_text: string;
    }[]>(project?.images.map(i => ({ image_url: i.image_url, alt_text: i.alt_text })) || []);
    const [busy, setBusy] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [error, setError] = useState("");
    const [metaMessage, setMetaMessage] = useState("");
    async function metadata() {
        setFetching(true);
        setMetaMessage("");
        try {
            const r = await fetch("/api/metadata", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
            const d = await r.json();
            if (!r.ok)
                throw new Error(d.error);
            if (d.title)
                setTitle(d.title);
            if (d.description)
                setDescription(d.description);
            if (d.image)
                setThumbnail(d.image);
            setMetaMessage("NICE! Preview found. Check the details before publishing.");
        }
        catch (e) {
            setMetaMessage(`${e instanceof Error ? e.message : "Preview unavailable."} You can still enter everything below.`);
        }
        finally {
            setFetching(false);
        }
    }
    async function save(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const status = submitter?.value || "draft";
        const result = projectSchema.safeParse({ title, description, project_url: url, thumbnail_url: thumbnail, category_id: category || null, tags: [...new Set(tags.split(",").map(t => t.trim()).filter(Boolean))], collaborators, gallery, completed_at: completed, status });
        if (!result.success) {
            setError(result.error.issues.map(i => `${i.path.join(" ")}: ${i.message}`).join(" · "));
            return;
        }
        setBusy(true);
        try {
            const r = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...result.data }) });
            const d = await r.json();
            if (!r.ok)
                throw new Error(d.error);
            toast(status === "published" ? "NICE WORK! Your project is live." : status === "archived" ? "Project archived." : "Draft saved. Good ideas take time.");
            router.push("/dashboard");
            router.refresh();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Couldn’t save. Try again.");
        }
        finally {
            setBusy(false);
        }
    }
    const preview: Project = { id, title: title || "Your next good idea", description: description || "A little context goes a long way. Tell us what you made and why it matters.", slug: project?.slug || "preview", project_url: url, thumbnail_url: thumbnail, platform: detectPlatform(url), category_id: category || null, category: categories.find(c => c.id === category) || null, created_by: project?.created_by || member.id, creator: project?.creator || member, status: "draft", is_featured: project?.is_featured || false, view_count: project?.view_count || 0, created_at: project?.created_at || new Date().toISOString(), updated_at: new Date().toISOString(), published_at: project?.published_at || null, completed_at: completed || null, tags: [], collaborators: [], images: [] };
    return <><div className="dashboard-heading"><div><span className="eyebrow">FROM YOUR MIND / TO OUR SHARED CANVAS</span><h1>{project ? "A little fine-tuning." : "Add a good thing."}</h1></div></div><div className="project-form-layout"><form onSubmit={save}><section className="form-section"><h2><span className="step">01</span>Start with a link.</h2><div className="url-input-row"><div className="field"><label htmlFor="project-url">Original project URL</label><input id="project-url" type="url" required maxLength={2048} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://figma.com/your-great-idea"/></div><button className="button button-light" type="button" disabled={fetching || !url} onClick={metadata}><Sparkles size={15}/>{fetching ? "Looking…" : "Get details"}</button></div><PlatformBadge platform={detectPlatform(url)}/>{metaMessage && <p className="setup-notice" role="status">{metaMessage}</p>}</section><section className="form-section"><h2><span className="step">02</span>Tell the story.</h2><div className="field"><label htmlFor="title">Project title</label><input id="title" value={title} onChange={e => setTitle(e.target.value)} minLength={3} maxLength={120} required placeholder="Give your idea a name."/></div><div className="field"><label htmlFor="description">Description</label><textarea id="description" value={description} onChange={e => setDescription(e.target.value)} minLength={20} maxLength={10000} required placeholder="What did you create? What’s the idea behind it?"/><small>At least 20 characters. Plain text, with room for the whole story.</small></div><div className="form-grid"><div className="field"><label htmlFor="category">Category</label><select id="category" value={category} onChange={e => setCategory(e.target.value)}><option value="">Uncategorized</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div className="field"><label htmlFor="completed">Completion date <span className="prose-note">(optional)</span></label><input id="completed" type="date" value={completed} onChange={e => setCompleted(e.target.value)}/></div></div><div className="field"><label htmlFor="tags">Tags</label><input id="tags" value={tags} onChange={e => setTags(e.target.value)} placeholder="Branding, Typography, Research"/><small>Separate with commas. Up to 10 tags.</small></div><div className="field"><span className="field-label">Made together? Add collaborators.</span><div className="checkbox-list">{members.filter(m => m.id !== preview.created_by).map(m => <label key={m.id}><input type="checkbox" checked={collaborators.some(c => c.user_id === m.id)} onChange={e => setCollaborators(e.target.checked ? [...collaborators, { user_id: m.id, contribution_role: "Collaborator" }] : collaborators.filter(c => c.user_id !== m.id))}/>{m.full_name}</label>)}</div></div>{collaborators.map(c => <div className="field" key={c.user_id}><label htmlFor={`role-${c.user_id}`}>{members.find(m => m.id === c.user_id)?.full_name}’s contribution</label><input id={`role-${c.user_id}`} value={c.contribution_role} maxLength={80} onChange={e => setCollaborators(collaborators.map(item => item.user_id === c.user_id ? { ...item, contribution_role: e.target.value } : item))}/></div>)}</section><section className="form-section"><h2><span className="step">03</span>Give it a cover.</h2><ThumbnailUploader projectId={id} value={thumbnail} onChange={setThumbnail}/><div className="field" style={{ marginTop: 20 }}><label htmlFor="thumbnail">Or use an image URL</label><input type="url" id="thumbnail" value={thumbnail} onChange={e => setThumbnail(e.target.value)} placeholder="https://…/cover.jpg" maxLength={2048}/><small>Metadata images appear here automatically. Covers display at 16:9 with a centered crop.</small></div>{thumbnail && <button type="button" className="text-button" onClick={() => setThumbnail("")}>Remove cover</button>}</section><section className="form-section"><h2><span className="step">04</span>A closer look. <span className="prose-note">(optional)</span></h2><p className="prose-note">Add up to 8 gallery images. Give each a useful description for screen readers.</p>{gallery.map((image, i) => <div className="gallery-row" key={i}><div className="field"><label htmlFor={`image-${i}`}>Gallery image {i + 1} URL</label><input id={`image-${i}`} type="url" required value={image.image_url} maxLength={2048} onChange={e => setGallery(gallery.map((v, j) => j === i ? { ...v, image_url: e.target.value } : v))}/></div><ThumbnailUploader projectId={id} value={image.image_url} onChange={url => setGallery(gallery.map((v, j) => j === i ? { ...v, image_url: url } : v))}/><div className="field" style={{ marginTop: 15 }}><label htmlFor={`alt-${i}`}>What does this image show?</label><input id={`alt-${i}`} required value={image.alt_text} maxLength={200} onChange={e => setGallery(gallery.map((v, j) => j === i ? { ...v, alt_text: e.target.value } : v))}/></div><button type="button" className="text-button" onClick={() => setGallery(gallery.filter((_, j) => i !== j))}><X size={14}/>Remove image</button></div>)}{gallery.length < 8 && <button type="button" className="text-button" onClick={() => setGallery([...gallery, { image_url: "", alt_text: "" }])}><Plus size={15}/>Add gallery image</button>}</section>{error && <div className="form-error" role="alert">{error}</div>}<div className="form-submit"><button className="button button-light" value="draft" disabled={busy}>{busy ? "Saving…" : "Save draft"}</button><button className="button" value="published" disabled={busy}>{busy ? "Saving…" : "Publish project"}</button>{project && <button className="text-button" value="archived" disabled={busy}>Archive</button>}<Link className="text-button" href="/dashboard">Cancel</Link></div></form><aside><span className="eyebrow">A SNEAK PEEK / LIVE CARD PREVIEW</span><ProjectCard project={preview}/><p className="prose-note" style={{ marginTop: 20 }}>Your draft stays private until you publish. Uploaded images inherit the project’s visibility.</p></aside></div></>;
}
