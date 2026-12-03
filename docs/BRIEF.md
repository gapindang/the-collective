# THE COLLECTIVE — Collaborative Team Portfolio

> One team. Many ideas.

A full-stack collaborative portfolio and creative showcase for teams, not individuals. This document serves as the development brief and implementation prompt for a coding agent. Build the actual working application, not merely a visual prototype.

## 1. Project Overview

Create a centralized public gallery where authorized team members can submit, organize, manage and publish creative projects from external URLs, with thumbnails and project information. Support Figma, Canva, GitHub, Behance, Dribbble, YouTube, Google Drive, Notion, Vercel, external websites and other valid HTTP(S) URLs.

The temporary brand name is **THE COLLECTIVE**; centralize branding so it can easily be changed. Alternative name: **PANEL.** — Different Minds, One Canvas.

## 2. Design Reference and Visual Direction

Primary reference: [Comic Style UI Kit](https://dribbble.com/shots/13906532-Comic-Style-Ui-Kit).

Create an original black-and-white comic book aesthetic combining neo-brutalism, manga-inspired panels, modern editorial layouts, vintage print textures and minimalist creative portfolio design. Do not directly copy reference artwork. Avoid generic SaaS aesthetics, excessive rounded corners, glassmorphism, colorful gradients and corporate templates.

### Color palette

| Token | Hex |
|---|---|
| Primary black | `#111111` |
| Pure black | `#000000` |
| White | `#FFFFFF` |
| Paper white | `#F8F7F2` |
| Light gray | `#E5E5E5` |
| Medium gray | `#A3A3A3` |
| Dark gray | `#404040` |

Keep the interface monochromatic while preserving original thumbnail colors. Optional grayscale-to-color hover effects must not permanently modify images.

### Typography and components

- Bangers or another expressive comic font for decorative headings.
- Space Grotesk for main headings and navigation.
- Inter or Manrope for body text.
- Space Mono for numbering, dates, categories and metadata.
- Thick 2–4px black outlines, sharp rectangular panels and solid offset shadows without blur.
- Speech bubbles, halftone patterns, cross-hatching, hand-drawn arrows, action lines, stamp labels, chapter numbering and subtle paper grain.
- Implement lightweight decorative elements with CSS and SVG. Maintain readability and avoid visual clutter.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js App Router | Full-stack framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive layouts |
| Motion for React | Animation |
| Lucide React | Icons |
| Supabase PostgreSQL | Persistent shared database |
| Supabase Auth | Authentication |
| Supabase Storage | Image storage |
| Zod | Validation |
| React Hook Form | Forms |
| Route Handlers / Server Actions | Backend functionality |
| Vercel | Deployment |

Use stable compatible package versions. Do not require paid APIs for core functionality.

## 4. User Roles and Permissions

| Capability | Visitor | Team member | Administrator |
|---|---|---|---|
| Browse, search, filter, share published projects | Yes | Yes | Yes |
| Open original URLs and view team profiles | Yes | Yes | Yes |
| Create, upload thumbnails, save drafts, publish | No | Yes | Yes |
| Edit and delete projects | No | Own projects | All projects |
| View project statistics | No | Own projects | All projects |
| Manage members, invitations, categories and settings | No | No | Yes |
| Feature, archive or moderate projects | No | No | Yes |

Disable public registration by default; only invited or authorized team members may publish.

## 5. Website Pages

### Homepage

- Responsive navbar: Home, Projects, Team, About, Login/Dashboard.
- Editable team logo and brand name.
- Comic hero: **ONE TEAM. MANY IDEAS.**
- Subtitle: A collective of creators, designers, and developers.
- Team introduction and Explore Projects CTA.
- Featured and latest projects, team statistics, member preview and comic footer.
- Asymmetric panels, oversized typography and subtle animation; avoid an excessively tall hero.

### Explore Projects

- Search titles, descriptions, categories, tags and creators.
- Filter by category, platform and creator.
- Sort by newest, oldest, alphabetical and most viewed.
- Grid and masonry views, pagination or load more.
- Loading skeletons and empty states.
- Desktop: 3–4 columns; tablet: 2; mobile: 1, as space permits.
- Featured projects may occupy larger comic panels.

### Project Cards

Show thumbnail, project number, title, short description, platform icon/name, category, creator/contributors, publication date, optional featured label, external link and detail button. Use thick outlines and offset shadows. On hover, subtly lift the card, animate its shadow, reveal an action label and gently scale the image. Optional grayscale-to-color transition.

### Project Detail

Use unique slugs. Include large cover, title, description, category, tags, source platform, creator, collaborators, optional gallery images, publication/update dates, Visit Original Project, Copy Project Link, Share, related projects, previous/next navigation. Only embed supported trusted platforms; otherwise show thumbnail and original link.

### Team

Comic character introduction cards with profile image, name, specialization, biography, social links, published project count and View Projects button. Keep the overall identity team-centric.

### About

Team introduction, vision, mission, expertise, creative process, contact information and social links presented in editorial comic panels.

### Login

Email, password, show/hide password, forgot password, validation, loading and error states using Supabase Auth.

### Dashboard

Show total projects, published projects, drafts, views, recently added projects, My Projects, Add New Project, project management and profile settings. Administrators also receive team, category and site management features. Preserve the comic identity throughout.

## 6. Core Workflow — Add Project

### Step 1: Paste URL

Validate the external URL and detect its platform by hostname. Display the detected name and icon.

### Step 2: Fetch metadata

Use a secure server-side endpoint to retrieve public Open Graph title, description, image, website name, favicon and Twitter Card metadata where available. Do not bypass authentication or private project permissions.

Implement HTTP(S) validation, SSRF protection (including DNS resolution, private/reserved IP blocking and redirect revalidation), request timeouts, response size limits, rate limiting and graceful error handling. Apply equivalent protection to any server-side image fetch. If metadata is unavailable, allow manual entry.

### Step 3: Project information

Provide title, description, original URL, platform, category, tags, creator, collaborators, completion date, thumbnail, optional gallery images and status fields.

### Step 4: Thumbnail management

Offer three options:

1. Automatically use retrieved Open Graph image.
2. Upload an image manually.
3. Enter an external image URL.

Support drag-and-drop, preview, replacement, cropping, JPEG/PNG/WebP validation, client-side compression and a 5 MB pre-compression limit. Store optimized uploads in Supabase Storage. Default to a 16:9 preview without stretching or distorting images. Use a comic-style platform placeholder when necessary. Do not depend on paid screenshot services.

### Step 5: Preview and publish

Show a live preview of the public project card. Provide Save Draft, Publish Project and Cancel. Update the public gallery after publishing. Persist all data across browsers, devices, reloads and deployments.

## 7. Database Schema

Create SQL migrations for the following tables:

| Table | Fields |
|---|---|
| `profiles` | id, full_name, username, avatar_url, role, specialization, bio, social_links, created_at, updated_at |
| `projects` | id, title, slug, description, project_url, thumbnail_url, platform, category_id, created_by, status, is_featured, view_count, completed_at, published_at, created_at, updated_at |
| `categories` | id, name, slug, description, created_at |
| `tags` | id, name, slug |
| `project_tags` | project_id, tag_id |
| `project_collaborators` | project_id, user_id, contribution_role |
| `project_images` | id, project_id, image_url, alt_text, sort_order, created_at |
| `site_settings` | id, site_name, tagline, logo_url, about_description, contact_email, social_links, updated_at |

Use UUID primary keys where appropriate, composite keys for junction tables, foreign keys, indexes, uniqueness constraints and appropriate cascading rules.

### Security policies

- Enable Supabase Row Level Security.
- Public access must be restricted to published projects and public profile information, including related records and images.
- Members may modify only their own projects; administrators may manage all projects.
- Prevent members from changing their own role or administrator-only fields.
- Protect storage uploads and deletions using ownership-based policies; do not expose draft images publicly.
- Never expose service-role credentials to the browser.
- Enforce authorization server-side as well as through RLS.

## 8. Interactive Features

Implement comic button press animations, page transitions, staggered card entrances, hover effects, speech bubbles, animated filters, smooth scrolling, toast feedback, drag-and-drop, modal animations, mobile navigation, copy-link feedback, back-to-top and keyboard-accessible controls.

Use comic expressions such as WOW!, BOOM!, NEW!, NICE WORK!, LET'S CREATE! and THE END! selectively. Respect `prefers-reduced-motion`.

## 9. Responsive Design

| Device | Width |
|---|---|
| Mobile | 320–639px |
| Tablet | 640–1023px |
| Desktop | 1024–1439px |
| Large desktop | 1440px+ |

Use mobile-first layouts, responsive typography with `clamp()`, adaptive grids, touch-friendly controls, accessible navigation, properly scaled thumbnails, responsive forms and dashboard tables. Stack complex comic panels vertically on mobile. Prevent horizontal overflow.

## 10. SEO and Accessibility

Implement dynamic metadata, Open Graph tags, social sharing thumbnails, semantic HTML, descriptive alt text, sitemap, robots.txt, canonical URLs and unique project metadata. Do not index private dashboards or drafts. Maintain visible focus indicators, adequate contrast and accessible keyboard navigation.

## 11. Performance and Security

- Lazy-load and optimize images; configure allowed remote image sources safely.
- Use lightweight animations, efficient database queries, pagination and server rendering where appropriate.
- Implement secure authentication, server-side authorization, input validation, sanitization and external URL validation.
- Protect dashboard routes; use safe external link attributes, error boundaries and loading states.
- Do not use localStorage or IndexedDB as the primary project database.
- Do not use local filesystem storage for uploads.
- Ensure compatibility with Vercel's serverless environment.

## 12. Reusable Components

Create modular components:

`Navbar`, `Footer`, `ComicButton`, `ComicCard`, `ComicPanel`, `SpeechBubble`, `HalftonePattern`, `ProjectCard`, `ProjectGrid`, `ProjectFilters`, `ProjectForm`, `ProjectPreview`, `PlatformBadge`, `ThumbnailUploader`, `TeamMemberCard`, `SearchBar`, `EmptyState`, `LoadingSkeleton`, `ConfirmDialog`, `DashboardSidebar`.

Centralize design tokens, branding, fonts and logo settings.

## 13. Example Content

Provide realistic development seed data for UI/UX, graphic design, web development, game development, educational media, motion graphics and other creative works. Include example team members and categories. Separate seed data from production. Do not leave dummy links or non-functional buttons in production.

## 14. Deployment and Deliverables

Prepare complete source code, clean folder structure, SQL migrations, storage configuration, RLS policies, `.env.example`, `.gitignore`, README, local development guide, Supabase setup, administrator setup and Vercel deployment instructions.

Use environment variables for sensitive configuration. Never hardcode credentials.

The completed application must support:

```bash
npm install
npm run dev
npm run build
```

Document the actual environment variable names, migration procedure and deployment steps after implementation. Vercel Hobby is intended for eligible noncommercial usage; choose an appropriate plan for commercial team or studio usage. Verify current provider limits before deploying.

## 15. Development Execution

Act as a senior full-stack developer, creative web designer and UI/UX engineer. Inspect the existing repository if provided, then:

1. Initialize the project and compatible dependencies.
2. Create the design system and reusable components.
3. Build public portfolio pages.
4. Configure Supabase database, storage and authentication.
5. Implement project CRUD and authorization.
6. Implement secure metadata retrieval.
7. Implement thumbnail uploading and management.
8. Build the team dashboard and administrator functionality.
9. Add responsive layouts, accessibility and animations.
10. Test authentication, role permissions, project submission and persistence.
11. Run linting, type checking and production build.
12. Fix errors and document remaining limitations before completion.

Do not stop after producing a plan or mockup. Implement the working application.

## 16. Acceptance Criteria

- [ ] Original, consistent black-and-white comic visual identity.
- [ ] Team-centric public portfolio.
- [ ] External project links from multiple platforms.
- [ ] Automatic public metadata retrieval with manual fallback.
- [ ] Manual thumbnail upload and preview.
- [ ] Secure member and administrator access.
- [ ] Persistent shared Supabase data.
- [ ] Public gallery restricted to published projects.
- [ ] Search, filtering, sorting and sharing.
- [ ] Responsive mobile, tablet and desktop layouts.
- [ ] Functional navigation, buttons and forms.
- [ ] Accessible interactions and reduced-motion support.
- [ ] Successful production build and Vercel-ready configuration.

Prioritize functionality, visual quality, maintainability, accessibility and security. Make the interface feel intentionally designed by a creative studio rather than generated from a generic template.
