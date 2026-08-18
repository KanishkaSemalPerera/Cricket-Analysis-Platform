# 🏏 Cricket Analysis Platform

A premium, dark-themed cricket analytics platform built for team analysts to run **live, ball-by-ball scoring** with real-time visual analysis — wagon wheels, pitch/length heatmaps, strike-rotation stats, and exportable match reports — all synced instantly across viewers via WebSockets.

---

## Overview

Cricket Analysis Platform is a full-stack MERN-style application (React + Node/Express + MongoDB) designed around three user roles:

| Role | Capability |
|---|---|
| **Super Admin** | Manages teams, squads (up to 15 players), venues, and match scheduling (T20 / ODI / Test). Invites Team Analysts via secure, time-limited email links. |
| **Team Analyst (Admin)** | Prepares the match — selects Playing XI, records the toss — then runs **live ball-by-ball entry** during the match on a split-screen analysis workspace. |
| **Player** | Views personal profile and performance stats. |

During a live match, every ball entered (runs, wicket, extras, shot direction, pitch length) is broadcast in real time over Socket.io, instantly updating the scoreboard, over log, wagon wheel, and heatmaps for all connected clients — with keyboard-shortcut-driven data entry for speed.

At the end of an innings/match, analysts can generate and export **batting, bowling, and match summary reports** as PDFs.

---

## Key Features

- ⚡ **Real-time live scoring** — ball-by-ball entry with instant Socket.io broadcast to all viewers
- 🎯 **Wagon wheel** shot-direction mapping
- 🔥 **Line & length heatmaps** (pitch maps) for bowling analysis
- 📊 **Run timeline, radar charts & shot distribution** via Recharts + D3.js
- ⌨️ **Keyboard-driven ball entry** (`0–6` runs, `W` wicket, `E` extras, `Enter` submit)
- 🔐 **Role-based access control** (Super Admin / Team Analyst / Player) with JWT access + refresh tokens
- ✉️ **Secure invite-link onboarding** for Team Analysts (48-hour expiring tokens, emailed via Nodemailer)
- 📹 **Live video feed** support via HLS.js
- 📄 **PDF report export** (batting, bowling, match summary) via jsPDF + html2canvas
- 🖼️ Player photo uploads (local disk storage, swappable for S3)

---

## Tech Stack

### Client
- **React 18** + **Vite** — UI & build tooling
- **Tailwind CSS** — styling
- **Framer Motion** — animations
- **React Router 6** — routing
- **Recharts** + **D3.js** — data visualization (charts, heatmaps, wagon wheel)
- **Socket.io Client** — real-time updates
- **HLS.js** — live video streaming
- **Axios** — API requests
- **jsPDF** + **html2canvas** — report/PDF export
- **React Hot Toast** — notifications

### Server
- **Node.js** + **Express 4** — REST API
- **Socket.io** — real-time WebSocket layer
- **MongoDB** + **Mongoose 8** — database & ODM
- **JWT (jsonwebtoken)** — access + refresh token authentication
- **bcryptjs** — password hashing
- **Nodemailer** — transactional email (invite links)
- **Multer** — file uploads (player photos)
- **Morgan** — request logging
- **express-async-errors** — centralized async error handling

### Infrastructure
- **Database**: MongoDB Atlas (cloud) or self-hosted MongoDB
- **Deployment target**: Cloudflare (Pages for the client, Workers/Tunnel or a Node host for the API)

---

## Project Structure

```
Cricket-Analysis-Platform/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/              # Axios instance
│       ├── components/       # Reusable UI (charts, ball entry, wagon wheel, etc.)
│       ├── context/           # Auth, Socket, Match contexts
│       ├── hooks/             # useSocket, useMatch, useKeyboardShortcuts
│       ├── lib/                # PDF export, live stats, strike-rotation logic
│       └── pages/              # SuperAdmin, Admin, Player, Reports, Login
│
└── server/                  # Express API + Socket.io
    ├── controllers/          # Route handlers
    ├── middleware/            # Auth guard, role guard, error handler, upload
    ├── models/                 # Mongoose schemas (Team, Venue, Innings, Over, Ball)
    ├── routes/                  # API routes
    ├── seed/                     # Super Admin & sample data seeding
    ├── services/                  # Socket.io service
    └── utils/                      # Token helpers
```

---

## Local Setup

### 1. Server

```bash
cd server
npm install
cp .env.example .env      # then fill in MONGODB_URI, JWT secrets, SMTP creds, etc.
npm run seed               # creates the one-time Super Admin from SUPERADMIN_* env vars
npm run dev                 # starts on http://localhost:5000
```

### 2. Client

```bash
cd client
npm install
npm run dev                 # starts on http://localhost:5173
```

Open `http://localhost:5173`, sign in with the seeded Super Admin credentials
(`SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD`), and:

1. Create teams and squads (up to 15 players each)
2. Add venues
3. Schedule a match (T20 / ODI / Test)
4. Invite a Team Analyst (sends a 48-hour invite link to `/invite?token=...`)

The invited analyst sets their password, is auto-assigned to their team, selects
their Playing XI, records the toss, and starts the match — landing on the live
split-screen analysis workspace.

---

## Environment Variables (`server/.env`)

See [`server/.env.example`](server/.env.example) for the full list — includes
`MONGODB_URI`, JWT secrets/expiry, invite token config, initial Super Admin
credentials, and SMTP settings for invite emails.

> Without SMTP credentials configured, invite emails are logged to the server
> console and the copyable link is still shown in the Super Admin UI.

---

## Notes

- Player photos are stored locally under `server/uploads/players` (swap for S3 in
  `server/middleware/upload.js` for production).
- `.env`, `node_modules/`, and `uploads/` are git-ignored — never commit real
  secrets or a production `MONGODB_URI`.
