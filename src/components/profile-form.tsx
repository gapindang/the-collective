"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@/lib/types";
import { useToast } from "./interactions";
export function ProfileForm({ profile }: {
    profile: Profile;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const toast = useToast();
    const router = useRouter();
    async function save(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setBusy(true);
        setError("");
        const form = new FormData(e.currentTarget);
        try {
            const social_links = Object.fromEntries(String(form.get("socials") || "").split("\n").filter(Boolean).map(line => {
                const at = line.indexOf("=");
                if (at < 1)
                    throw new Error("Use one social link per line: Label=https://example.com");
                return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
            }));
            const body = { full_name: form.get("full_name"), username: form.get("username"), specialization: form.get("specialization"), bio: form.get("bio"), avatar_url: form.get("avatar_url"), social_links };
            const r = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
            const d = await r.json();
            if (!r.ok)
                throw new Error(d.error);
            toast("NICE! Profile updated.");
            router.refresh();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Unable to save profile.");
        }
        finally {
            setBusy(false);
        }
    }
    return <form className="form-section" onSubmit={save}><div className="form-grid">{[["full_name", "Full name", profile.full_name], ["username", "Username", profile.username], ["specialization", "Specialization", profile.specialization], ["avatar_url", "Profile image URL", profile.avatar_url || ""]].map(([name, label, value]) => <div className="field" key={name}><label htmlFor={name}>{label}</label><input id={name} name={name} defaultValue={value} required={name === "full_name" || name === "username"} maxLength={name === "avatar_url" ? 2048 : 100} type={name === "avatar_url" ? "url" : "text"}/></div>)}</div><div className="field"><label htmlFor="bio">A little about you</label><textarea id="bio" name="bio" maxLength={1000} defaultValue={profile.bio}/></div><div className="field"><label htmlFor="socials">Social links</label><textarea id="socials" name="socials" defaultValue={Object.entries(profile.social_links).map(([name, url]) => `${name}=${url}`).join("\n")} placeholder="GitHub=https://github.com/username"/><small>One per line: Label=https://…</small></div>{error && <div role="alert" className="form-error">{error}</div>}<button className="button" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></form>;
}
