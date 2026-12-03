# Run THE COLLECTIVE

The original development brief is preserved in [BRIEF.md](BRIEF.md).

## Local development

Use Node.js 22.18 or newer. In PowerShell, use `npm.cmd` if your execution policy blocks `npm.ps1`.

```powershell
npm.cmd install
Copy-Item .env.example .env.local
npm.cmd run dev
```

Open **http://localhost:3000**. With no Supabase keys and `NEXT_PUBLIC_DEMO_MODE=true`, public pages show six clearly labeled illustrative projects and four sample members. Sample content lives in `src/lib/demo.ts`; the original SVG covers live in `public/art`. Samples never enter the production database. Login and writes are unavailable until Supabase is configured. With demo mode disabled and no backend, public pages show empty states.

```powershell
npm.cmd run check   # ESLint, TypeScript, security and validation tests
npm.cmd run build
npm.cmd run start
```

With that sample-mode production server running, a second terminal can run `npm.cmd run test:smoke` to check routes, unauthenticated protection, origin checks, error responses, and the sharing image.

## Connect Supabase

1. Create a new Supabase project. Open its SQL editor and execute `supabase/migrations/001_collective.sql` **once**. It creates the tables, functions, grants, RLS policies, private image bucket, initial site settings, and six categories. It contains no sample people or projects. For an existing database, review names and create an incremental migration instead of rerunning it.
2. In Auth settings, **disable “Allow new users to sign up.”** Accounts are provisioned through administrator invitations. The application has no registration route. Public Auth accounts without a `profiles` record do not get publishing access.
3. Set the Auth **Site URL** to `http://localhost:3000` during local development. Allow `http://localhost:3000/auth/confirm` and `http://localhost:3000/reset-password` as redirect URLs. Add equivalent exact HTTPS URLs for production. Use the same hostname consistently when signing in.
4. Configure an SMTP provider for deliverable invitation and recovery emails. Supabase's built-in email service has restrictions and is suitable only for initial testing.
5. Set these values in `.env.local`, then restart Next.js:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your project's HTTPS API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Its publishable API key (legacy anon key is also supported) |
| `NEXT_PUBLIC_SITE_URL` | The canonical site origin, with no trailing slash |
| `NEXT_PUBLIC_DEMO_MODE` | `false` for your real site |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only legacy service-role key; enables invitations and visitor view counting |

Never prefix the service-role key with `NEXT_PUBLIC_` or commit `.env.local`. Normal project/profile operations use the signed-in member's token and RLS. The service key is used only for GoTrue invitations and the restricted view-counter RPC. Without it, other team functionality still works; invitations report a setup error and view counting is disabled.

After filling the environment values, run `npm.cmd run setup:check`. This read-only check reports missing configuration, checks the Auth and database endpoints, verifies the initial settings record, and checks whether public signup is disabled. It never prints API keys. It complements the live login, upload, and publishing tests.

### Email templates

The application supports Supabase's built-in invitation and recovery templates without a custom SMTP provider. Invite/recovery token fragments landing on the homepage are routed to `/reset-password`, where they are removed from the address bar and exchanged for HTTP-only cookies. Recovery requests explicitly use `/reset-password` as their redirect URL. Supabase's default email delivery still has recipient/rate restrictions.

If you configure custom SMTP and your project allows editing templates, you can alternatively configure the following server-side token-hash links in Supabase Auth → Email Templates. These links exchange a one-time token on the server and then open the password form.

Invitation:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=invite">Join the collective</a>
```

Password recovery:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery">Reset your password</a>
```

The reset page also supports Supabase's default access-token/refresh-token URL fragments. It removes them from the address bar immediately and transfers them to HTTP-only cookies. The fragment route must be `/reset-password`.

### First administrator

Create your own user through Supabase Auth → Users → Add user. Then run the following in the SQL editor, replacing the UUID with **that user's Auth UUID** and editing the public profile details:

```sql
insert into public.profiles(id, full_name, username, role, specialization)
values ('YOUR-AUTH-USER-UUID', 'Your Name', 'your_username', 'admin', 'Creative direction')
on conflict(id) do update set role = 'admin';
```

Set your password through the Supabase invitation/recovery flow, then sign in at `/login`. Open Dashboard → Team & settings to invite members, change roles, manage categories, edit the team name/logo/introduction, and add contact/social links. New invitees receive the `member` role. An Auth trigger creates profiles only for emails listed in the administrator-controlled invitation table. The final administrator cannot be demoted through the role RPC.

To revoke an account, use Supabase Auth's administrative controls and revoke its sessions. Project ownership references deliberately prevent deleting a creator who still owns projects; decide how to transfer or remove that work first. Account deletion and ownership transfer do not have application UI in this version.

## Project workflow

1. Sign in and choose **Add project**.
2. Paste a public HTTP(S) URL. **Get details** retrieves metadata when the source permits it; manual entry works independently.
3. Write a title/description, choose a category, add tags/collaborators, and optionally set a completion date.
4. Use the retrieved image, an external image URL, or an uploaded JPEG/PNG/WebP. Uploads are limited to 5 MB and 24 million decoded pixels. The crop controls produce a 16:9 image; the browser compresses it and the server revalidates/re-encodes it with Sharp.
5. Add optional gallery images and alt text. Review the card preview, then save a draft or publish. Drafts are visible only to their owner and administrators. Collaborators are credited without receiving ownership or edit permissions.
6. Edit, archive, or delete your own projects from the dashboard. Administrators can manage all projects and feature work. Slugs stay stable after creation.

Uploads are stored in the **private** `project-media` bucket under `owner UUID / project UUID / image UUID.webp`. The database controls visibility at read time. `/api/media` checks Storage RLS and redirects to a 60-second signed URL. After archiving, an already issued signed URL may continue to work for up to 60 seconds. Do not make the bucket public.

Replacing a cover or canceling an unsaved submission can leave unreferenced objects in the private bucket. Periodically remove unreferenced objects after a retention period, using Supabase's Storage API and both `projects.thumbnail_url` and `project_images.image_url` as the reference set. Do not delete rows from `storage.objects` directly. Project deletion cleans its storage folder first; a Storage failure leaves the project record in place for retry.

## Deploy to Vercel

1. Push the source to your own Git repository and import it in Vercel as a **Next.js** project. Set Node.js to 22.x (or a compatible newer version).
2. The included `vercel.json` selects Next.js and runs `npm ci` followed by `npm run build`. The lockfile includes Windows, macOS, and Linux native optional dependencies.
3. Set all environment values above in Vercel. Use your final HTTPS origin for `NEXT_PUBLIC_SITE_URL` and set demo mode to `false`. Variables prefixed with `NEXT_PUBLIC_` require a rebuild when changed.
4. Set Supabase's Site URL, redirect allowlist, and email templates to the production origin before sending invitations. Test in a separate browser session.
5. Verify login, session refresh, invitations, password recovery, draft privacy, upload signing, project publishing, cross-browser persistence, administrator actions, and the production hostname.

Vercel Hobby is restricted to personal, noncommercial use. Commercial teams should select an eligible plan. Review [Vercel's current plan rules](https://vercel.com/docs/plans/hobby) and the [Supabase production checklist](https://supabase.com/docs/guides/platform/going-into-prod) before deployment; quotas, SMTP restrictions, and limits can change. No hosting resource is created or deployed by this repository.

## Verification

`npm run check` runs pure security/validation tests, type checking, and linting. Tests cover private/reserved address blocking, alternate IP encodings, protocol/credential rejection, metadata parsing, platform hostname boundaries, form constraints, and slug creation.

Run the database suite against a **development** Supabase database with PostgreSQL's `psql` client. Set the connection string privately in your shell, then use:

```powershell
psql $env:COLLECTIVE_TEST_DATABASE_URL -v ON_ERROR_STOP=1 -f supabase/tests/permissions.sql
```

The test script creates fixtures in a transaction and rolls them back. It checks anonymous/member/admin permissions, private image visibility, forbidden role/feature changes, atomic project writes and rollback, role promotion, and visitor deduplication.

During implementation the migration and this suite passed on isolated PostgreSQL 18 with minimal `auth`/`storage` compatibility schemas. This validates SQL syntax, triggers, grants, transactions, and RLS behavior, but does **not** replace end-to-end testing of live GoTrue, PostgREST relationship expansion, SMTP delivery, and Supabase Storage signing/upload APIs. No live Supabase project was connected.

The production build and HTTP route/protection checks passed locally. Desktop/mobile browser inspection could not run because Computer Use could not verify Chrome's URL. Responsive CSS and keyboard/reduced-motion behavior still need visual browser QA.

## Implementation notes and limits

- Next.js App Router, TypeScript, Tailwind CSS 4, Motion, Lucide, Sharp, and Zod. Auth/PostgREST/Storage use a small server-only HTTPS adapter with member tokens and HTTP-only session cookies. Forms use native browser validation plus Zod. React Hook Form and the Supabase JavaScript SDK from the initial brief are not dependencies; these substitutions allowed a production build with locally available packages when registry networking was blocked.
- Every write checks request origin. Membership is revalidated using Supabase Auth plus `profiles`; the database separately enforces ownership and administrator permissions. Role and view-count fields cannot be changed by a normal member, including through direct database API calls.
- Metadata requests require membership. DNS is resolved and every returned address checked, the connection is pinned to a checked address, redirects are rechecked, HTTPS downgrades are refused, requests time out, and response size is capped. No server-side external thumbnail fetching occurs. Sources that block previews fall back to manual entry.
- Metadata/upload/invitation rate limits are database-backed per member. Login throttling in Next.js is per instance and best effort; Supabase Auth remains the primary login rate limiter. Configure provider controls for a public deployment.
- Images keep their original colors. External images render directly in the visitor's browser with no referrer; uploaded images are optimized by Sharp. Remote `next/image` fetching is disabled to avoid creating an unguarded image proxy. System fonts avoid build-time font downloads; self-host licensed fonts in `public/fonts` if you want the brief's exact typefaces.
- Public and dashboard queries are capped at 1,000 projects. Search/filter/sort and nine-item load-more operate over that bounded collection. Larger catalogs should move filtering/counting/pagination to an indexed database RPC before launch.
- View statistics count deduplicated daily IP/user-agent hashes, not verified people. They are approximate and depend on the server-only service key. No IP address is stored in the database.
- Public profile fields are intentionally public; do not put private personal information in a profile biography or social links.
- Page metadata reads editable branding. The generated default sharing-image artwork uses `src/lib/brand.ts`; update that source if the team's default sharing image needs a new brand name.

References: [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [original visual direction](https://dribbble.com/shots/13906532-Comic-Style-Ui-Kit).
