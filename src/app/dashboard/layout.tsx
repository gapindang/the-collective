import { pageMember } from "@/lib/auth";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
export const metadata = { title: "Dashboard", robots: { index: false, follow: false } };
export default async function DashboardLayout({ children }: {
    children: React.ReactNode;
}) { const member = await pageMember(); return <div className="container dashboard-layout"><DashboardSidebar member={member}/><div>{children}</div></div>; }
