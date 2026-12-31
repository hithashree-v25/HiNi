# HiNi — Complete Full-Stack Event Management Platform

**One Event. One Connected System.**

HiNi is a TypeScript monorepo platform uniting **Individual Organizers**, **Professional Planners**, **Verified Vendors**, and **Account-Free Guests** around a synchronized event lifecycle, state-machine-enforced vendor bookings, and an immutable financial ledger.

---

## Architecture

- `shared/` (`@hini/shared`): Shared TypeScript domain types, constants, Zod validation schemas, financial arithmetic, vendor matching rules, and booking state machine.
- `backend/` (`hini-backend`): Express + Socket.IO + Mongoose API with JWT/cookie authentication, RBAC and IDOR resource checks, modular payment/messaging/storage adapters, AI advisory endpoints, and Vitest + Supertest integration tests.
- `frontend/` (`hini-frontend`): React + TypeScript + Vite + Tailwind CSS application implementing all five user experiences with shared Zod form validation.
- `client/` & `server/`: Preserved legacy JavaScript prototype.

---

## Prerequisites

- **Node.js** 20+ and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/hini`) or a MongoDB Atlas connection string

---

## Installation & Environment Setup

1. Install workspace dependencies from the repository root:

```bash
npm install
```

2. Create environment files from `.env.example` (never commit `.env` with real secrets):

```bash
cp .env.example .env
cp .env.example backend/.env
```

3. Review `.env` / `backend/.env` values:
   - `PORT=5000`
   - `CLIENT_URL=http://localhost:5173`
   - `MONGO_URI=mongodb://127.0.0.1:27017/hini`
   - `JWT_SECRET=<your-secret>`
   - Optional production provider keys (`ANTHROPIC_API_KEY`, `RAZORPAY_*`, `SMTP_*`, `TWILIO_*`, `WHATSAPP_*`, `S3_*`).

4. Build the shared package and seed sample data (safe & idempotent):

```bash
npm run build:shared
npm run seed
```

---

## Running Locally

Start the backend API (`http://localhost:5000`) and frontend dev server (`http://localhost:5173`) in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

- **Frontend URL**: `http://localhost:5173`
- **Backend Health Check**: `http://localhost:5000/api/health`

### Seeded Development Accounts (Password: `Password123!`)
- **Individual Organizer**: `organizer@hini.com`
- **Professional Planner**: `planner@hini.com`
- **Vendor Partner**: `catering@saffronroyal.com`
- **Guest Account**: `guest@hini.com` (Note: Guest RSVP links at `/invitation/:token` require no account login.)

---

## Build & Test Commands

```bash
# Build all workspaces (shared -> backend -> frontend)
npm run build

# Typecheck frontend
npm run lint -w frontend

# Run backend integration tests (requires MongoDB reachable on 127.0.0.1:27017)
npm test

# Run frontend workflow tests
npm run test:frontend
```

---

## Real vs. Simulated Integrations

| Capability | Development Default (Simulated/Local) | Production Mode (When Configured) |
|---|---|---|
| **Payments** (`paymentAdapter.ts`) | `PAYMENT_PROVIDER=simulated` — records clearly labeled `simulated: true` sandbox transactions (`sim_txn_*`). Never claims real money moved. | Set `PAYMENT_PROVIDER=razorpay` or `stripe` with valid provider keys. |
| **Email / SMS / WhatsApp** (`notificationAdapter.ts`) | `*_PROVIDER=development` — logs simulated deliveries to console & stores `in_app` records. | Set `EMAIL_PROVIDER`, `SMS_PROVIDER`, `WHATSAPP_PROVIDER` and credentials. |
| **File Storage** (`storageAdapter.ts`) | `STORAGE_PROVIDER=local` — saves validated uploads into `uploads/` served at `/uploads`. | Configure `STORAGE_PROVIDER=s3` and `S3_*` credentials. |
| **AI Planning Advisor** (`aiController.ts`) | Deterministic rule-based planning engine (`isSimulated: true`) when `ANTHROPIC_API_KEY` is unset. Never confirms bookings or processes payments automatically. | Set `ANTHROPIC_API_KEY` for live Claude Sonnet responses. |

---

## Production Deployment

### Option A: All-in-One on Vercel + MongoDB Atlas (No Render Account Needed)
1. **Database (MongoDB Atlas):**
   - Create a free M0 cluster on https://www.mongodb.com/atlas, create a DB user, allow network access (`0.0.0.0/0`), and copy your `MONGO_URI`.
   - Seed your Atlas database once from your terminal: `MONGO_URI="<your-atlas-uri>" ALLOW_PROD_SEED=true npm run seed`.
2. **Full-Stack on Vercel (Frontend + `/api` Serverless Backend via `api/[...path].ts` & `vercel.json`):**
   - Import `https://github.com/hithashree-v25/HiNi` into your Vercel project **`hini`** (keep Root Directory as `.`).
   - Add Environment Variables in Vercel:
     - `NODE_ENV` = `production`
     - `MONGO_URI` = `<your-atlas-uri>`
     - `JWT_SECRET` = `<long-random-secret>`
     - `CLIENT_URL` = `https://<your-vercel-domain>.vercel.app`
     - `PAYMENT_PROVIDER` = `simulated`
     - `EMAIL_PROVIDER` = `development`
     - `SMS_PROVIDER` = `development`
     - `WHATSAPP_PROVIDER` = `development`
     - `STORAGE_PROVIDER` = `local`
   - Deploy! Both the React UI and `/api/*` Express routes serve from the same Vercel URL (note: Socket.IO live sockets and persistent local disk uploads require a long-running Node host or S3).

### Option B: Split Hosting (MongoDB Atlas + Render Backend + Vercel Frontend)
1. **Database:** MongoDB Atlas M0 cluster.
2. **Backend (Render via `render.yaml`):** Connect `https://github.com/hithashree-v25/HiNi` on Render, set `MONGO_URI` and `CLIENT_URL`.
3. **Frontend (Vercel):** Set `VITE_API_BASE_URL` and `VITE_SOCKET_URL` to your Render backend URL.
