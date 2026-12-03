"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Asterisk } from "lucide-react";
export function Navbar({ name, logo, member }: {
    name: string;
    logo?: string | null;
    member: boolean;
}) {
    const path = usePathname();
    const [open, setOpen] = useState(false);
    return <header className="site-header"><div className="nav-wrap"><Link href="/" className="wordmark" aria-label={`${name} home`}>{logo ? <img src={logo} alt="" className="brand-logo"/> : <Asterisk className="brand-symbol" size={35} strokeWidth={3}/>}<span>{name.split(" ").slice(0, -1).join(" ")}<br />{name.split(" ").at(-1)}<b className="brand-period">.</b></span></Link><button type="button" className="mobile-menu icon-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close navigation" : "Open navigation"}>{open ? <X /> : <Menu />}</button><nav className={open ? "nav-links open" : "nav-links"} aria-label="Main navigation">{[["/", "Home"], ["/projects", "Projects"], ["/team", "The team"], ["/about", "About"]].map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={path === href ? "page" : undefined}>{label}</Link>)}<Link className="nav-login" href={member ? "/dashboard" : "/login"} onClick={() => setOpen(false)}>{member ? "Dashboard" : "Team login"}<span aria-hidden="true">↗</span></Link></nav></div></header>;
}
export function Footer({ name, email, socials }: {
    name: string;
    email: string;
    socials: Record<string, string>;
}) { return <footer className="site-footer"><div className="container footer-top"><Link href="/" className="footer-brand">{name}<span>®</span></Link><p>Different minds.<br />One very good thing.</p><span className="end-stamp comic-type">THE END!<small>…FOR NOW.</small></span></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} {name}. Made together.</span><div>{email && <a href={`mailto:${email}`}>Say hello</a>}{Object.entries(socials).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}<a href="#top">Back to top ↑</a></div></div></footer>; }
