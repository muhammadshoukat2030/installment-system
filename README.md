# Installment Management System

A private, **admin-only** MERN stack application for managing a personal installment
(loan/EMI) business. It replaces a paper installment register with customer records,
installment plans, payment tracking, missed/overdue detection, profit & loss reporting,
PDF/Excel exports, and printable receipts.

There is **only one admin user**. There is no customer login, no customer portal, and
no online payment gateway — the admin manually records cash/bank payments they've
already received.

---

## 1. Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Zod,
Recharts, Lucide icons, react-hot-toast.

**Backend:** Node.js, Express, MongoDB + Mongoose, JWT auth, bcrypt, Helmet, CORS,
express-rate-limit, PDFKit (PDF export), ExcelJS (Excel export).

**Database:** MongoDB Atlas (cloud) — no local filesystem or in-memory state is used,
so the app is safe to deploy on serverless platforms like Vercel.

---

## 2. Project Structure

```
installment-management-system/
├── backend/
│   ├── src/
│   │   ├── config/        # DB connection
│   │   ├── models/        # Mongoose schemas
│   │   ├── controllers/   # Route handlers
│   │   ├── routes/        # Express routers
│   │   ├── middleware/    # auth, error handling, rate limiting
│   │   ├── services/      # Core business logic (installments, dashboard)
│   │   ├── utils/         # PDF/Excel generators, id/date helpers
│   │   ├── app.js
│   │   └── server.js
│   ├── scripts/setupAdmin.js
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── frontend/
│   ├── src/
│   │   ├── api/           # Axios client + endpoint wrappers
│   │   ├── components/    # Shared UI (tables, modals, cards, badges)
│   │   ├── context/       # Auth + theme (dark mode) context
│   │   ├── layouts/       # App shell (sidebar/topbar)
│   │   ├── pages/         # Route-level pages
│   │   ├── routes/        # ProtectedRoute guard
│   │   └── utils/         # Formatting helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## 3. Core Business Rules (what this system guarantees)

- **Scheduled amount vs. actual payment are always kept separate.** A missed
  installment never silently disappears and is never treated as "paid 0."
- **0 payment → MISSED**, recorded as a separate event (not a `Payment` document).
  It does **not** reduce the plan's remaining balance — the missed amount stays
  outstanding.
- **Partial payment** reduces the installment's remaining amount and the plan's
  overall remaining balance by exactly the amount paid — no more, no less.
- **Overdue** is computed automatically for any `PENDING` installment whose due
  date has passed, but an installment the admin has explicitly marked `MISSED`
  is never silently overwritten.
- **Remaining balance** = `sellingPrice - downPayment - sum(actual payments)`.
  Missed amounts are *never* subtracted from remaining balance.
- **Profit/Loss** = `sellingPrice - purchaseCost`, calculated and stored
  server-side only (the frontend never sends profit numbers to be trusted).
- **Duration editing** and **monthly-installment editing** only regenerate
  *future, unpaid* installments. Any installment already `PAID`, `PARTIAL`, or
  `MISSED` is left completely untouched — due dates, amounts, and payment
  history are immutable once settled.
- Customers are **archived**, not deleted, once they have financial history.

---

## 4. Local Setup

### Prerequisites
- Node.js 18+ and npm
- A MongoDB Atlas account (see section 5) or a local MongoDB instance

### 4.1 Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env with your MongoDB URI, JWT secret, and admin credentials (see section 6)
npm run setup-admin   # creates the one admin user
npm run dev           # starts the API on http://localhost:5000
```

### 4.2 Frontend

```bash
cd frontend
npm install
cp .env.example .env
# edit .env — VITE_API_URL should point at your backend, e.g. http://localhost:5000/api
npm run dev            # starts the app on http://localhost:5173
```

Open `http://localhost:5173`, sign in with the admin credentials you set in
`backend/.env`, and you're in.

---

## 5. MongoDB Atlas Setup

1. Create a free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas).
2. Create a new **Project**, then create a **Cluster** (the free M0 tier is enough
   for a small business).
3. Under **Database Access**, create a database user with a strong password
   (this is separate from your Atlas login).
4. Under **Network Access**, add an IP allow-list entry. For local development you
   can add your current IP; for a Vercel deployment, allow access from anywhere
   (`0.0.0.0/0`) since Vercel's serverless functions don't have static IPs.
5. Click **Connect → Drivers**, copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   ```
6. Add a database name to the path (e.g. `.../installment-system?retryWrites=true...`)
   and paste the full string into `MONGODB_URI` in `backend/.env`.
7. Start the backend (`npm run dev`) and confirm you see
   `MongoDB connected: <cluster-host>` in the console.

---

## 6. Environment Variables

### backend/.env

```
NODE_ENV=development
PORT=5000
MONGODB_URI=                 # from MongoDB Atlas, section 5
JWT_SECRET=                  # any long random string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173   # your frontend's origin, for CORS

ADMIN_NAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=
ADMIN_SETUP_KEY=             # any random string — a safety check for the setup script
```

**Never commit a real `.env` file.** Only `.env.example` (with empty values) should
be in version control.

### frontend/.env

```
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=Installment Management System
```

---

## 7. Admin Setup

There is intentionally no public registration route. The single admin account is
created once via a script that reads credentials from `backend/.env`:

```bash
cd backend
npm run setup-admin
```

This will:
- Connect to MongoDB using `MONGODB_URI`
- Verify `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SETUP_KEY` are set
- Hash the password with bcrypt and create the `Admin` document
- Skip silently (no duplicate) if an admin with that email already exists

To change the admin password later, update `ADMIN_PASSWORD` in `.env` and either
re-run a modified version of the script or update it directly via a database client —
there is no in-app "reset password" flow by design, since this is a single-admin
system.

---

## 8. Deployment

### 8.1 Backend → Vercel

The backend is structured as an Express app exported from `src/server.js`, with a
`vercel.json` already configured to route all requests to it as a serverless function.

1. Push the `backend/` folder to a Git repository (or deploy the monorepo and set
   the Vercel **Root Directory** to `backend`).
2. In the Vercel dashboard, import the project.
3. Under **Settings → Environment Variables**, add every variable from
   `backend/.env.example` with real values (`MONGODB_URI`, `JWT_SECRET`,
   `JWT_EXPIRES_IN`, `CLIENT_URL`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
   `ADMIN_SETUP_KEY`).
4. Deploy. Note the resulting URL (e.g. `https://your-backend.vercel.app`).
5. Run `npm run setup-admin` **once**, locally, pointed at the same `MONGODB_URI`
   you configured in Vercel — this creates the admin user in the production database.
   (Vercel's serverless functions are stateless and not meant for one-off scripts.)

### 8.2 Frontend → Vercel

1. Push the `frontend/` folder to a Git repository (or set Vercel's **Root
   Directory** to `frontend` in a monorepo).
2. Import the project in Vercel. Vercel auto-detects the Vite framework preset.
3. Under **Settings → Environment Variables**, set:
   ```
   VITE_API_URL=https://your-backend.vercel.app/api
   VITE_APP_NAME=Installment Management System
   ```
4. Deploy.
5. Back in the **backend's** Vercel environment variables, set `CLIENT_URL` to
   this frontend's URL so CORS allows it, then redeploy the backend.

### 8.3 Production checklist

- [ ] `MONGODB_URI` points at your Atlas cluster with network access configured
- [ ] `JWT_SECRET` is a strong, unique random string (different from any dev value)
- [ ] `CLIENT_URL` (backend) exactly matches the deployed frontend origin
- [ ] `VITE_API_URL` (frontend) exactly matches the deployed backend's `/api` path
- [ ] Admin created in the production database via `npm run setup-admin`
- [ ] `.env` files are **not** committed anywhere in your Git history

---

## 9. Features Reference

| Area | What it does |
|---|---|
| Dashboard | Business, financial, collection, installment, and profit/loss overview — all from live MongoDB aggregation, no fake numbers |
| Customers | Add / edit / archive / search / filter, with full contract + payment history on one page |
| Installment plans | Product + pricing entry, preset or custom duration (1–60 months), automatic schedule generation |
| Payments | Full, partial, and 0/missed payment recording, with confirmation prompts for missed installments |
| Duration & monthly-amount editing | Changes only future unpaid installments; historical records are immutable |
| Reports | Profit, loss, outstanding, overdue, missed-installment, and monthly-collection reports |
| Exports | PDF and Excel export for every report; PDF receipts and printable installment sheets; print-optimized CSS |
| Settings | Business name, contact info, currency, receipt footer, and a toggle for whether profit/cost appears on customer-facing receipts (off by default — profit is private) |
| Dark mode | Persisted per-browser, applies across every page |
| Responsive UI | Sidebar collapses to a drawer on mobile; tables scroll horizontally on small screens |

---

## 10. Notes

- All financial calculations (remaining balance, profit/loss, totals) are computed
  **server-side** from the database — the frontend never sends numbers that are
  trusted as-is.
- Deleting a customer with financial history is blocked in favor of archiving;
  permanent deletion is only allowed for customers with no contracts.
- This project intentionally has no multi-user roles, no customer-facing login,
  and no payment gateway integrations, per the original specification.
