export type Role = "member" | "admin";
export type Profile = {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
    role: Role;
    specialization: string;
    bio: string;
    social_links: Record<string, string>;
    created_at?: string;
};
export type Category = {
    id: string;
    name: string;
    slug: string;
    description?: string;
};
export type Project = {
    id: string;
    title: string;
    slug: string;
    description: string;
    project_url: string;
    thumbnail_url: string | null;
    platform: string;
    category_id: string | null;
    created_by: string;
    status: "draft" | "published" | "archived";
    is_featured: boolean;
    view_count: number;
    completed_at: string | null;
    published_at: string | null;
    created_at: string;
    updated_at: string;
    creator: Profile;
    category: Category | null;
    tags: string[];
    collaborators: {
        user: Profile;
        contribution_role: string;
    }[];
    images: {
        id: string;
        image_url: string;
        alt_text: string;
        sort_order: number;
    }[];
};
export type Settings = {
    id: number;
    site_name: string;
    tagline: string;
    logo_url: string | null;
    about_description: string;
    contact_email: string;
    social_links: Record<string, string>;
};
