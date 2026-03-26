# LiveKit Dashboard Frontend

Next.js based admin dashboard for managing LiveKit SIP, dispatch rules, rooms, egress jobs, and phone number directory.

## Tech Stack

- Next.js (App Router), TypeScript, React
- TanStack Query for data fetching/caching
- Zod + React Hook Form for validation/forms
- LiveKit Server SDK (server-side API routes)
- MongoDB (Mongoose) for phone number directory

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env file:

```bash
cp .env.example .env
```

3. Update `.env` values:
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `LIVEKIT_URL`
- `MONGODB_URI`
- optional `ADMIN_DASHBOARD_SECRET` and `NEXT_PUBLIC_ADMIN_DASHBOARD_SECRET`

4. Start dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

- `npm run dev` - start local development server
- `npm run build` - production build
- `npm run start` - run production server
- `npm run lint` - run ESLint
- `npm run type-check` - run TypeScript type checks

## Core Features

- SIP Inbound/Outbound trunk management
- Dispatch rules create/edit/delete
- Room management (list/create/update metadata/delete)
- Egress management:
  - start room composite egress
  - stop egress
  - list egress with status filter
  - show started/ended time and recording link (when available)
- Phone number directory backed by MongoDB

## API Notes

All dashboard server APIs are under:

- `/api/livekit/*`
- `/api/phone-numbers/*`

Detailed API behavior and security notes are documented in:

- `ADMIN_API.md`

## Security

If `ADMIN_DASHBOARD_SECRET` is set, requests to protected routes must include matching `x-admin-secret`.

For internal-only browser usage, set `NEXT_PUBLIC_ADMIN_DASHBOARD_SECRET` to the same value so frontend requests include the header automatically.

Do not use this pattern for public internet apps. Prefer real auth (session/OAuth/JWT).
