# Admin API protection

LiveKit API keys never reach the browser. Optional **dashboard** protection adds a shared secret on your own Next.js routes:

1. Set `ADMIN_DASHBOARD_SECRET` in `.env` (server only).
2. Set `NEXT_PUBLIC_ADMIN_DASHBOARD_SECRET` to the **same** value so the Axios client sends `x-admin-secret` on each `/api/livekit/*` and `/api/phone-numbers/*` request.

**Security note:** `NEXT_PUBLIC_*` is visible to anyone who can load your frontend. Use this only on trusted networks, VPNs, or local development. For production, replace with real authentication (sessions, OAuth, etc.) and remove the public secret.

If `ADMIN_DASHBOARD_SECRET` is **unset**, `/api/livekit/*` and `/api/phone-numbers/*` are open to same-origin callers (typical for local dev).

## MongoDB

Phone numbers are stored with **Mongoose** using `MONGODB_URI` (see `.env.example`). Use a dedicated database user with least privilege in production.

## LiveKit RoomService and Egress (server routes)

Same optional `x-admin-secret` as other `/api/livekit/*` routes.

- `GET /api/livekit/rooms` — list rooms; optional query `names` (comma-separated).
- `POST /api/livekit/rooms` — create room (JSON: `name`, optional `emptyTimeout`, `departureTimeout`, `maxParticipants`, `metadata`).
- `PATCH /api/livekit/rooms/[roomName]` — update metadata (JSON: `metadata`). Room name is URL-encoded in the path.
- `DELETE /api/livekit/rooms/[roomName]` — delete room.
- `GET /api/livekit/egress` — list egress; optional query `roomName`, `egressId`, `active` (`true` / `false`).
- `POST /api/livekit/egress` — start **room composite** egress (JSON: `roomName`, `filepath`, optional `fileType`, `layout`, `audioOnly`, `videoOnly`).
- `DELETE /api/livekit/egress/[egressId]` — stop egress.

Egress file output uses a path on the **egress worker**. For cloud storage (S3, etc.), extend the API to pass upload options per [LiveKit egress docs](https://docs.livekit.io/home/egress/).
