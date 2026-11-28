# Study League — 3D Gamified Weekly Focus Championship

A full-stack Next.js application for running a dynamic $N$-player ($N \ge 2$) weekly study competition powered by the **TickTick Open API**, **React Three Fiber**, **GSAP**, and **Framer Motion**.

## Quick Start (Local)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app starts in **Demo Simulation Mode** out of the box with live ticking focus hours, past archived seasons, and a **Simulate End of Week** control inside **League & Players**.

## Easiest Production Deployment (Vercel + Supabase)

1. Create a free project in **Supabase** and run `supabase/schema.sql` in the SQL Editor.
2. Push this repository to GitHub and import it into **Vercel**.
3. Set these Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET` *(optional, secures `/api/cron/sync`)*
4. Deploy. All TickTick API tokens are persisted exclusively in Postgres and queried strictly from Next.js Server Route Handlers (`src/app/api/*`).

## Running Tests & Production Build

```bash
npm test
npm run lint
npm run build
```
