"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Plus, User, Settings, LogOut } from "lucide-react";
import type { Profile } from "@/lib/types";
import { Avatar } from "./ui";
import { useToast } from "./interactions";
export function DashboardSidebar({ member }: {
    member: Profile;
}) {
    const path = usePathname();
    const router = useRouter();
    const toast = useToast();
    async function logout() {
        try {
            const r = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
            if (!r.ok)
                throw new Error();
            router.push("/login");
            router.refresh();
        }
        catch {
            toast("Could not sign out. Please try again.");
        }
    }
    return <aside className="dashboard-sidebar"><span className="eyebrow">THE INSIDE PANEL</span><nav aria-label="Dashboard">{[{ href: "/dashboard", label: "Overview", Icon: LayoutDashboard }, { href: "/dashboard/new", label: "Add project", Icon: Plus }, { href: "/dashboard/profile", label: "My profile", Icon: User }, ...(member.role === "admin" ? [{ href: "/dashboard/admin", label: "Team & settings", Icon: Settings }] : [])].map(({ href, label, Icon }) => <Link key={href} className={path === href ? "active" : ""} href={href}><Icon size={17}/>{label}</Link>)}<button onClick={logout}><LogOut size={17}/>Sign out</button></nav><div className="sidebar-profile"><Avatar name={member.full_name} image={member.avatar_url} small/><div>{member.full_name}<small>{member.role}</small></div></div></aside>;
}
