"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, MotionConfig } from "motion/react";
import { Check, Copy, Share2, X } from "lucide-react";
const ToastContext = createContext<(message: string) => void>(() => { });
export const useToast = () => useContext(ToastContext);
export function ToastProvider({ children }: {
    children: ReactNode;
}) { const [message, setMessage] = useState(""); const toast = useCallback((text: string) => { setMessage(text); }, []); return <MotionConfig reducedMotion="user"><ToastContext value={toast}>{children}<AnimatePresence>{message && <motion.div className="toast" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Check size={20}/><span>{message}</span><button aria-label="Dismiss notification" onClick={() => setMessage("")}><X size={18}/></button></motion.div>}</AnimatePresence></ToastContext></MotionConfig>; }
export function Reveal({ children, className = "" }: {
    children: ReactNode;
    className?: string;
}) { const reduce = useReducedMotion(); return <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "40px" }} transition={{ duration: .35 }}>{children}</motion.div>; }
export function ShareButtons({ title }: {
    title: string;
}) {
    const toast = useToast();
    async function copy() {
        try {
            await navigator.clipboard.writeText(window.location.href);
            toast("NICE! Project link copied.");
        }
        catch {
            toast("Copy the project address from your browser.");
        }
    }
    async function share() {
        try {
            if (navigator.share)
                await navigator.share({ title, url: window.location.href });
            else
                await copy();
        }
        catch { }
    }
    return <div className="share-buttons"><button className="button button-light" onClick={copy}><Copy size={17}/>Copy link</button><button className="icon-button" aria-label="Share project" onClick={share}><Share2 size={20}/></button></div>;
}
export function ConfirmDialog({ title, onConfirm, onCancel, busy }: {
    title: string;
    onConfirm: () => void;
    onCancel: () => void;
    busy: boolean;
}) {
    return <dialog open className="confirm-dialog" ref={el => {
            if (el && !el.hasAttribute("data-modal")) {
                el.close();
                el.showModal();
                el.setAttribute("data-modal", "");
            }
        }} onCancel={event => { event.preventDefault(); if (!busy)
        onCancel(); }}><h2>{title}</h2><p>This permanently removes the project and its gallery records.</p><div className="actions"><button className="button button-light" autoFocus onClick={onCancel} disabled={busy}>Keep project</button><button className="button" onClick={onConfirm} disabled={busy}>{busy ? "Deleting…" : "Delete project"}</button></div></dialog>;
}
