# GrantFlow

Grant lifecycle management for a nonprofit: funders, grant opportunities, applications, awards, expenditures and funder reports, with AI drafting help via OpenRouter.

Built with Next.js 16 (App Router), Clerk for sign-in, and Convex for the database and backend functions.

## Roles

- **Admin:** full access, activates users and sets roles on the Users page.
- **GrantManager:** manages funders, grants, applications, awards and reports.
- **GrantWriter:** drafts applications, tasks, notes and reports.
- **FinanceUser:** records and reviews expenditures.

New sign-ups get an inactive Grant Writer account and see a "Waiting for access" screen until an Admin activates them on the Users page. The app holds one organization's data; there is no org picker at sign-up.

## Local development

```bash
npm ci
cp .env.example .env.local   # fill in your dev Convex and Clerk values
npx convex dev               # pushes functions and keeps them in sync
npm run dev
```

## Production setup

1. **Clerk:** create a production instance on your own domain, add a JWT template named `convex`, and copy its issuer URL.
2. **Convex:** create a production deployment, then:
   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://clerk.<your-domain> --prod
   npx convex env set OPENROUTER_API_KEY ... --prod
   npx convex env set OPENROUTER_MODEL ... --prod   # optional, defaults to the free model in convex/ai.ts
   npx convex deploy
   ```
3. **Vercel:** set the variables in `.env.example` for Production, pointing at the production Convex URL and the `pk_live_`/`sk_live_` Clerk keys.
4. **First admin:** sign in once on the live site, then activate yourself from the CLI:
   ```bash
   npx convex run users:activateAdmin '{"email":"you@yourorg.org"}' --prod
   ```
   After that, manage everyone else from the app.

Sample data for a dev deployment only (it wipes every table first): `npx convex run seed:seedDatabase`.
