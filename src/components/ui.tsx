import Link from "next/link";
import type { ReactNode } from "react";
import { Code2, PanelsTopLeft, Globe, Play, Palette } from "lucide-react";
export function ComicButton({ children, href, light = false, className = "" }: {
    children: ReactNode;
    href: string;
    light?: boolean;
    className?: string;
}) { return <Link className={`button ${light ? "button-light" : ""} ${className}`} href={href}>{children}</Link>; }
export function ComicPanel({ children, className = "" }: {
    children: ReactNode;
    className?: string;
}) { return <section className={`comic-panel ${className}`}>{children}</section>; }
export function SpeechBubble({ children, className = "" }: {
    children: ReactNode;
    className?: string;
}) { return <span className={`speech-bubble ${className}`}>{children}</span>; }
export function HalftonePattern({ className = "" }: {
    className?: string;
}) { return <div aria-hidden="true" className={`halftone ${className}`}/>; }
export function PlatformBadge({ platform }: {
    platform: string;
}) { const Icon = platform === "Figma" ? PanelsTopLeft : platform === "GitHub" ? Code2 : platform === "YouTube" ? Play : ["Behance", "Canva", "Dribbble"].includes(platform) ? Palette : platform === "Vercel" ? Code2 : Globe; return <span className="platform"><Icon size={14} strokeWidth={1.8}/>{platform}</span>; }
export function Avatar({ name, image, small = false }: {
    name: string;
    image?: string | null;
    small?: boolean;
}) { return <span className={`avatar ${small ? "avatar-small" : ""}`} aria-hidden="true">{image ? <img src={image} alt="" referrerPolicy="no-referrer"/> : name.split(" ").map(n => n[0]).slice(0, 2).join("")}</span>; }
export function EmptyState({ title = "No projects in this panel.", text = "Try another search or clear your filters.", children }: {
    title?: string;
    text?: string;
    children?: ReactNode;
}) { return <div className="empty-state"><span className="comic-type">HMM…</span><h3>{title}</h3><p>{text}</p>{children}</div>; }
export function LoadingSkeleton() { return <div className="project-grid" aria-label="Loading projects">{[1, 2, 3].map(i => <div className="skeleton" key={i}><div /><p /><p /></div>)}</div>; }
