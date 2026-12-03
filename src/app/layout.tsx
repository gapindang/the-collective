import type { Metadata } from "next";
import { Navbar, Footer } from "@/components/navigation";
import { ToastProvider } from "@/components/interactions";
import { AuthReturnRedirect } from "@/components/auth-return";
import { settings } from "@/lib/data";
import { currentMember } from "@/lib/auth";
import { brand, demoMode, siteUrl } from "@/lib/brand";
import "./globals.css";
export async function generateMetadata(): Promise<Metadata> {
    const site = await settings();
    return { metadataBase: new URL(siteUrl), title: { default: `${site.site_name} — ${site.tagline}`, template: `%s — ${site.site_name}` }, description: site.about_description || brand.description, openGraph: { title: site.site_name, description: site.tagline, type: "website", images: ["/opengraph-image"] }, twitter: { card: "summary_large_image" } };
}
export const dynamic = "force-dynamic";
export default async function RootLayout({ children }: {
    children: React.ReactNode;
}) { const [site, member] = await Promise.all([settings(), currentMember()]); return <html lang="en"><body id="top"><ToastProvider><AuthReturnRedirect/><a href="#main" className="skip-link">Skip to content</a>{demoMode && <div className="demo-banner">SAMPLE EDITION <span>Illustrative projects & people. Connect Supabase to make it yours.</span></div>}<Navbar name={site.site_name} logo={site.logo_url} member={!!member}/><main id="main">{children}</main><Footer name={site.site_name} email={site.contact_email} socials={site.social_links}/></ToastProvider></body></html>; }
