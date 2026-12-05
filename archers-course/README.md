This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, install dependencies and configure Supabase:

```bash
npm install
```

Create `.env.local` in this directory and set both variables referenced by `utils/supabase/`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Do not commit `.env.local` or real credentials. In the Supabase authentication settings, allow `http://localhost:3001/auth/callback` as a redirect URL for local Google sign-in.

## Supabase database

The versioned schema and data migrations are in `supabase/migrations/`. Apply them to a disposable development project first, after reviewing the SQL; do not apply them directly to the shared project. The catalog seed adds the College of Computer Studies and the two existing catalog entries (`CCICOMP` and `CCDSALG`), with each course code used as its name until official names are provided. The demo catalog migration keeps those entries untouched, adds Software Engineering (`CSSWENG`), Introduction to Database SQL (`CCINFOM`), and Computer Architecture 1 (`CSARCH1`), and retains demo reviews only for Software Engineering and Introduction to Database SQL. The retained reviews preserve their displayed authors/student IDs, dates, tags, and starting upvote counts; Computer Architecture 1 has no demo review. Demo reviews are explicitly flagged and attributed to the existing Auth account matched by email, without modifying that account's role. Review totals and average difficulty are calculated from stored review rows; mock `CCICOMP`/`CCDSALG` counts are not copied as real data.

`user_profiles.id` is the UUID from `auth.users`, rather than a separate integer user ID. A database trigger creates each profile with `admin_status = false`; clients cannot grant themselves admin status. Admin authorization is based on the trusted `app_metadata.role = "admin"` claim, which must be assigned by a trusted administrator and cannot be set through user-editable metadata. Keep the profile flag synchronized when provisioning an administrator. Course requests include `college_id` so administrators can list requests by college. Live review upvotes are derived from one-vote-per-user records; the demo rows retain their seeded upvote display totals. Course review totals and average difficulty are maintained from stored reviews.

Authenticated users can read courses and colleges and submit their own reviews and pending course requests. Users can read their own profile and requests; review author labels are exposed through the restricted `review_catalog` view, while profile details and request data remain private. No anonymous database access is enabled. With Supabase configured, the home feed loads reviews from that view; without it, the existing hardcoded demo reviews are used. The existing account role check already reads only trusted `app_metadata.role`; this migration does not promote the seed account. A trusted administrator must set that role after reviewing the migration.

When both public Supabase environment variables are configured, the courses page reads `course_catalog` from Supabase and course detail pages load their reviews from `review_catalog`. Without them, the selected mock course and review data remain available for local previews. The account menu displays the verified Supabase user's name or email and offers sign-out.

Review cards open individual review pages from both the home feed and course detail pages; course links and review actions remain separate controls. The signup email validator accepts case-insensitive `@dlsu.edu.ph` addresses only. The migration creates `public.hook_restrict_signup_by_email(jsonb)` with execution limited to `supabase_auth_admin`; the database policy is **not active until configured**. To enable enforcement, open Supabase Dashboard → Authentication → Hooks, add a **Before User Created** hook, choose the Postgres function `public.hook_restrict_signup_by_email`, and save it. Until that hook is enabled, client-side validation is only a usability check and can be bypassed.

Run the development server on port 3001:

```bash
npm run dev -- --port 3001
```

Open [http://localhost:3001](http://localhost:3001) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### Full-name profile migration

`20261130150000_use_profile_full_name.sql` replaces the separate profile name columns
with nullable `full_name`. It is safe when the column already exists. Run the entire
file as one transaction after the preceding migrations: it backfills existing accounts
from Auth metadata (`full_name`, then `name`, then other available name fields), preserves
manually entered full names, and falls back to legacy profile names. Missing profile rows
are repaired without changing existing user IDs, roles, reviews, or other profile fields.
Accounts without any available name remain null and can complete their profile later.

The same migration updates the new-user trigger and the review catalog, preserves demo
authors, and removes the old columns without CASCADE. Existing sessions remain valid;
users do not need to register or sign in again. Apply this migration to the Supabase
project before expecting existing profile rows to contain full names. New reviews use
`full_name` in the catalog, with `Account` as the fallback. Profile edits do not update
Google's Auth metadata; the account menu continues to display the verified OAuth name.
### Real review submission

Apply `supabase/migrations/20261130170000_enable_review_submission.sql` after the
previous migrations before enabling review submission in the shared Supabase project.
It enforces one real review per user/course and a 2,048-character body limit. If
existing real duplicates are found, the transaction fails without deleting data;
resolve those records explicitly and rerun it. Seeded demo reviews remain separate.

The create-review form verifies the authenticated user, checks the selected course's
college, and inserts only that user's review. Reviews publish immediately. Tags are
optional and comma-separated; duplicate tags are removed and missing # prefixes are
added. A successful save navigates to `/home/`, where the browser loads the latest
`review_catalog` rows from Supabase in both server and GitHub Pages deployments.
Submission errors preserve the form, including a clear message for duplicate reviews.
Manual smoke check: complete a profile, submit a review, confirm it appears on home,
then attempt a second review of the same course and confirm it is rejected.

### Review author photos

Apply `20261203120000_show_review_author_avatars.sql` after the preceding migrations
before deploying the author-photo frontend. It appends `author_avatar_url` to the
restricted `review_catalog` view, reading only the photo URL from Auth metadata.
It does not grant clients access to the Auth users table. Existing and new real
reviews use their author's current metadata photo; fictional demo authors keep
initials. The sidebar and reviews use initials if a photo is missing or fails to load.

### Saved upvotes

Apply `20261204140000_enable_review_upvotes.sql` after the preceding migrations.
The authenticated RPCs return aggregate counts and only the calling user's vote
state. Setting a desired state is idempotent, preventing retries from duplicating
votes. The existing rule against voting on one's own review remains enforced.
Home, course and review detail pages batch-load saved vote states and use the
server's returned total. Demo starting totals are preserved. Vote failures do not
change the displayed count; users can retry. No realtime subscription is added.

### Review length and display

Apply `20261204150000_limit_review_body_to_2048.sql` to enforce the current
2,048-character limit on new and edited reviews. Existing longer reviews are
preserved using a NOT VALID check constraint; no saved text is truncated.
Feed/course cards show three-line previews. Individual review pages show the
full text in a full-width card that grows vertically with its content.
