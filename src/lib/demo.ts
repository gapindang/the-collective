import type { Category, Profile, Project, Settings } from "./types";
import { brand } from "./brand";
export const demoCategories: Category[] = [
    ["UI/UX Design", "ui-ux"], ["Web Development", "web-development"], ["Graphic Design", "graphic-design"], ["Motion", "motion"], ["Game Development", "game-development"], ["Educational Media", "educational-media"],
].map(([name, slug], i) => ({ id: `10000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`, name, slug }));
export const demoProfiles: Profile[] = [
    ["Alex Morgan", "alex", "Design & direction", "Turning complex ideas into simple, expressive experiences."],
    ["Jamie Park", "jamie", "Development & experiments", "Building thoughtful things for the web, one experiment at a time."],
    ["Sam Rivera", "sam", "Brand & illustration", "Making identities with a little character and a lot of curiosity."],
    ["Riley Chen", "riley", "Motion & storytelling", "Finding the rhythm between a good idea and a great story."],
].map(([full_name, username, specialization, bio], i) => ({ id: `20000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`, full_name, username, specialization, bio, role: "member", avatar_url: null, social_links: {} }));
const examples = [
    ["Forma — a space to focus", "A calmer digital workspace. An exploration of thoughtful interfaces, purposeful type, and room to think.", "Figma", 0, 0, "forma", "https://www.figma.com/community", "Product design,Interface,Research"],
    ["Offscript® brand identity", "An expressive identity for the independent creative. Bold typography meets a playful, adaptable visual system.", "Behance", 2, 2, "offscript", "https://www.behance.net", "Branding,Typography,Identity"],
    ["Orbit / creative developer", "An experimental developer portfolio exploring fluid interactions, expressive layouts, and small moments of delight.", "GitHub", 1, 1, "orbit", "https://github.com", "Development,React,Interaction"],
    ["A little out of frame", "A motion study in finding a different perspective. Simple forms, unexpected rhythms, and a little imagination.", "YouTube", 3, 3, "motion", "https://www.youtube.com", "Animation,3D,Motion"],
    ["Small worlds, big adventures", "A tiny browser game built around discovery. A study in playful systems and making a lot from very little.", "GitHub", 4, 1, "worlds", "https://github.com/topics/browser-game", "Game,Creative coding,Play"],
    ["Field notes for curious minds", "A visual learning toolkit that makes creative thinking tangible, approachable, and a little more fun.", "Canva", 5, 0, "notes", "https://www.canva.com", "Education,Editorial,Learning"],
] as const;
export const demoProjects: Project[] = examples.map(([title, description, platform, category, creator, slug, project_url, tags], i) => ({
    id: `30000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`, title, slug, description, platform,
    category_id: demoCategories[category].id, category: demoCategories[category], created_by: demoProfiles[creator].id, creator: demoProfiles[creator],
    project_url, thumbnail_url: `/art/${slug}.svg`, status: "published", is_featured: i < 2, view_count: [328, 241, 187, 152, 93, 76][i],
    completed_at: null, published_at: `2026-11-${String(28 - i).padStart(2, "0")}T12:00:00Z`, created_at: `2026-11-${String(28 - i).padStart(2, "0")}T12:00:00Z`, updated_at: "2026-11-28T12:00:00Z", tags: tags.split(","), collaborators: [], images: [],
}));
export const defaultSettings: Settings = { id: 1, site_name: brand.name, tagline: brand.tagline, logo_url: null, about_description: "We’re a collective of designers, developers, and curious thinkers. Different perspectives. Shared ambition. This is where our ideas come together — and go out into the world.", contact_email: "", social_links: {} };
