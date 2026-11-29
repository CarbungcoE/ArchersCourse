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

The versioned schema and catalog seed are in `supabase/migrations/`. Apply the migrations to a disposable development project first, after reviewing the SQL; do not apply them directly to the shared project. The seed adds the College of Computer Studies and the two existing catalog entries (`CCICOMP` and `CCDSALG`), with each course code used as its name until official names are provided. It is idempotent and does not seed review data or mock review counts. Course review counts and average difficulty remain zero until actual reviews exist.

`user_profiles.id` is the UUID from `auth.users`, rather than a separate integer user ID. A database trigger creates each profile with `admin_status = false`; clients cannot grant themselves admin status. Admin authorization is based on the trusted `app_metadata.role = "admin"` claim, which must be assigned by a trusted administrator and cannot be set through user-editable metadata. Keep the profile flag synchronized when provisioning an administrator. Course requests include `college_id` so administrators can list requests by college. Review upvotes are derived from one-vote-per-user records, and course review totals and average difficulty are maintained from reviews.

Authenticated users can read courses and colleges and submit their own reviews and pending course requests. Users can read their own profile and requests; review authors' names are exposed through the restricted `review_catalog` view, while profile details and request data remain private. No anonymous database access is enabled. The six mock review cards remain in the UI for now; they are not seeded into Supabase.

When both public Supabase environment variables are configured, the courses page reads `course_catalog` from Supabase. Without them, the existing mock course list remains available for local previews.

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
