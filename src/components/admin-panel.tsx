"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { Profile, Category, Settings } from "@/lib/types";
import { useToast } from "./interactions";
export function AdminPanel({ members, categories, settings, currentId }: {
    members: Profile[];
    categories: Category[];
    settings: Settings;
    currentId: string;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();
    const toast = useToast();
    async function action(body: object, message: string) {
        setBusy(true);
        setError("");
        try {
            const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
            const d = await r.json();
            if (!r.ok)
                throw new Error(d.error);
            toast(message);
            router.refresh();
            return true;
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "The update failed.");
            return false;
        }
        finally {
            setBusy(false);
        }
    }
    async function saveSettings(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        try {
            const social_links = Object.fromEntries(String(form.get("social_links") || "").split("\n").filter(Boolean).map(line => {
                const at = line.indexOf("=");
                if (at < 1)
                    throw new Error("Social links use Label=https://example.com, one per line.");
                return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
            }));
            await action({ action: "settings", settings: { ...Object.fromEntries(["site_name", "tagline", "logo_url", "about_description", "contact_email"].map(k => [k, form.get(k)])), social_links } }, "Site settings saved.");
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Check social links.");
        }
    }
    return <>{error && <div role="alert" className="form-error">{error}</div>}<div className="admin-grid"><section><h2>The team.</h2><div className="table-wrap"><table><thead><tr><th>MEMBER</th><th>ROLE</th></tr></thead><tbody>{members.map(m => <tr key={m.id}><td><strong>{m.full_name}</strong><small>@{m.username}</small></td><td><select aria-label={`${m.full_name} role`} value={m.role} disabled={busy || m.id === currentId} onChange={e => action({ action: "role", id: m.id, role: e.target.value }, "Member role updated.")}><option value="member">Member</option><option value="admin">Admin</option></select></td></tr>)}</tbody></table></div><h3 style={{ marginTop: 30 }}>Bring another mind.</h3><form onSubmit={async (e) => {
            e.preventDefault();
            const el = e.currentTarget;
            const form = new FormData(el);
            if (await action({ action: "invite", email: form.get("email") }, "Invitation sent. Check the recipient’s inbox."))
                el.reset();
        }}><div className="field"><label htmlFor="invite-email">Team member’s email</label><input id="invite-email" name="email" type="email" maxLength={254} required placeholder="creative@yourteam.com"/></div><button className="button button-light" disabled={busy}>Send invitation</button></form><p className="prose-note" style={{ marginTop: 15 }}>New members join as members. Promote them here after they accept.</p></section><section><h2>Keep things organized.</h2>{categories.map(c => <div className="category-admin-row" key={c.id}><span>{c.name}</span><button aria-label={`Delete ${c.name} category`} disabled={busy} onClick={() => {
                if (window.confirm(`Remove “${c.name}”? Projects in this category will become uncategorized.`))
                    void action({ action: "delete-category", id: c.id }, "Category removed.");
            }}><Trash2 size={16}/></button></div>)}<form style={{ marginTop: 25 }} onSubmit={async (e) => {
            e.preventDefault();
            const el = e.currentTarget;
            const form = new FormData(el);
            if (await action({ action: "category", name: form.get("name") }, "Category added."))
                el.reset();
        }}><div className="field"><label htmlFor="category-name">New category</label><input id="category-name" name="name" minLength={2} maxLength={60} required/></div><button className="button button-light" disabled={busy}>Add category</button></form></section><section style={{ gridColumn: "1 / -1" }}><h2>Make it yours.</h2><form onSubmit={saveSettings}><div className="form-grid">{[["site_name", "Team name", settings.site_name], ["tagline", "Tagline", settings.tagline], ["logo_url", "Logo image URL", settings.logo_url || ""], ["contact_email", "Contact email", settings.contact_email]].map(([name, label, value]) => <div className="field" key={name}><label htmlFor={name}>{label}</label><input id={name} name={name} defaultValue={value} required={name === "site_name" || name === "tagline"} type={name === "logo_url" ? "url" : name === "contact_email" ? "email" : "text"} maxLength={name === "logo_url" ? 2048 : 100}/></div>)}</div><div className="field"><label htmlFor="about_description">Team introduction</label><textarea id="about_description" name="about_description" maxLength={3000} defaultValue={settings.about_description}/></div><div className="field"><label htmlFor="social_links">Team social links</label><textarea id="social_links" name="social_links" defaultValue={Object.entries(settings.social_links).map(([k, v]) => `${k}=${v}`).join("\n")} placeholder="Instagram=https://instagram.com/yourteam"/><small>One per line: Label=https://…</small></div><button className="button" disabled={busy}>{busy ? "Saving…" : "Save team settings"}</button></form></section></div></>;
}
