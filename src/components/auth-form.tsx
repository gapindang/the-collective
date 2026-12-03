"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { configured } from "@/lib/brand";
export function AuthForm({ reset = false, expired = false }: {
    reset?: boolean;
    expired?: boolean;
}) {
    const [forgot, setForgot] = useState(false);
    const [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(expired ? "This invitation or recovery link has expired. Request a new one." : "");
    const [message, setMessage] = useState("");
    const [recovering, setRecovering] = useState(reset);
    const router = useRouter();
    useEffect(() => {
        if (!reset)
            return;
        const params = new URLSearchParams(window.location.hash.slice(1));
        const access = params.get("access_token"), refresh = params.get("refresh_token");
        if (access && refresh) {
            window.history.replaceState(null, "", window.location.pathname);
            fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "recover", access_token: access, refresh_token: refresh }) }).then(async (r) => {
                const data = await r.json();
                if (!r.ok)
                    setError(data.error);
                setRecovering(false);
            }).catch(() => { setError("Unable to verify your recovery link."); setRecovering(false); });
        }
        else {
            setTimeout(() => setRecovering(false), 0);
        }
    }, [reset]);
    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setBusy(true);
        setError("");
        setMessage("");
        const form = new FormData(event.currentTarget);
        const password = String(form.get("password") || "");
        if (reset && password !== form.get("confirm")) {
            setError("The passwords don’t match.");
            setBusy(false);
            return;
        }
        try {
            const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: reset ? "password" : forgot ? "forgot" : "login", email: form.get("email"), password }) });
            const data = await response.json();
            if (!response.ok)
                throw new Error(data.error);
            if (forgot)
                setMessage("If your account exists, a recovery link is on its way. Check your inbox.");
            else {
                router.push("/dashboard");
                router.refresh();
            }
        }
        catch (e) {
            setError(e instanceof Error ? e.message : "Unable to connect. Please try again.");
        }
        finally {
            setBusy(false);
        }
    }
    return <div className="auth-form"><span className="eyebrow">{reset ? "A FRESH START" : forgot ? "LET’S GET YOU BACK IN" : "MEMBERS ONLY / GOOD IDEAS WELCOME"}</span><h2>{reset ? "New password." : forgot ? "Forgot your password?" : "Back to making things."}</h2><p>{reset ? "Choose a strong password with at least 12 characters." : forgot ? "Enter your team email and we’ll send a recovery link." : "Sign in to your shared creative space."}</p>{!configured && <div className="setup-notice">Team accounts need Supabase setup. Follow <code>docs/SETUP.md</code> and add the variables from <code>.env.example</code>.</div>}<form onSubmit={submit}>{!reset && <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" placeholder="you@yourteam.com" maxLength={254} required/></div>}{!forgot && <div className="field"><label htmlFor="password">{reset ? "New password" : "Password"}</label><div className="input-wrap"><input id="password" name="password" type={show ? "text" : "password"} autoComplete={reset ? "new-password" : "current-password"} minLength={reset ? 12 : 1} maxLength={128} required/><button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div></div>}{reset && <div className="field"><label htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></div>}{error && <div className="form-error" role="alert">{error}</div>}{message && <div className="form-success" role="status">{message}</div>}<button className="button full-width" disabled={busy || !configured || recovering}>{busy ? "One moment…" : reset ? "Save password" : forgot ? "Send recovery link" : "Enter the collective"}</button></form>{!reset && <div className="auth-bottom"><span>Invitation-only access.</span><button onClick={() => { setForgot(!forgot); setError(""); setMessage(""); }}>{forgot ? "Back to sign in" : "Forgot password?"}</button></div>}</div>;
}
