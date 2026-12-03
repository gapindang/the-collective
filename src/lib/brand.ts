export const brand = {
    name: "THE COLLECTIVE", tagline: "One team. Many ideas.",
    description: "A shared space for independent minds. Explore work in design, code, and everything in between.",
};
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const demoMode = !configured && process.env.NEXT_PUBLIC_DEMO_MODE === "true";
