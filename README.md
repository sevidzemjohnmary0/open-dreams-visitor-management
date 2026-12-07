# Open Dreams Visitor Management System

A digital visitor check-in, front-desk monitoring, and reporting web application built for **Open Dreams** (Bamenda reception). Visitors check in and sign out on their own devices via QR code or front-desk kiosk, while authorized staff monitor active visits, pending sign-outs, and downloadable CSV reports in real time.

---

## Features

### Public Visitor Portal
- **Fast Check-In:** Collects Full Name, Phone Number (with country selector defaulting to Cameroon `+237`), optional Email Address, and Purpose of Visit (including custom *Other* purpose input).
- **Duplicate Visit Prevention:** Blocks a phone number from starting a second visit while an active visit is still open, prompting immediate sign-out first.
- **Direct Phone Sign-Out:** Visitors enter their check-in phone number to record their departure time (`Time Out`) on their existing visit record.

### Admin Portal (`#admin` or **Staff Admin**)
- **Dashboard:** Daily check-ins, currently inside count, pending sign-outs after closing grace period (default `5:10 PM`), average visit duration, and collapsible recent activity & active guest panels.
- **Currently Inside:** Live list of active guests with one-click front-desk sign-out and admin-assisted visitor registration.
- **Visitors Log & CSV Export:** Search by name, email, or phone number, filter by a specific date, inspect full record details, and export clean spreadsheets (`Date, Name, Email, Purpose of Visit, Phone Number, Time In, Time Out`).
- **Reports:** Weekly and monthly traffic summaries and downloadable reports.
- **Settings & Role Access:**
  - **Tech Team:** Full access including Organization Info, Logo & Branding, Visitor Purposes, Notifications & Operating Hours, QR Code Settings, User Management, and Clear Visitor Log.
  - **Logistics Coordinator:** Organization Info, Visitor Purposes, Notifications & Hours, and QR Code Settings.
  - **Other Staff / Coordinators:** Organization Info, Visitor Purposes, and Notifications & Hours.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **QR & Phone Inputs:** `qrcode.react`, `country-flag-icons`
- **Backend & Auth:** Supabase (`@supabase/supabase-js`, PostgreSQL, Row Level Security, Supabase Auth, Realtime)

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase Connection
Open `src/supabaseClient.js` and ensure your Supabase Project URL (without `/rest/v1/`) and public publishable key are set:

```js
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://your-project-id.supabase.co";
const SUPABASE_PUBLIC_KEY = "your-supabase-publishable-key";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
```

### 3. Set Up Database Tables & Security Rules
1. Open your **Supabase Dashboard → SQL Editor → New Query**.
2. Copy the full contents of `supabase/schema.sql` and click **Run**.

This creates:
- Tables: `visitors`, `activity_events`, `report_history`, `organization_settings`, and `staff_users`
- A unique partial index preventing duplicate open visits per phone number
- Row Level Security (`auth.uid()`) policies across all tables
- Scoped `SECURITY DEFINER` RPC functions for public Visitor Portal check-in and sign-out

### 4. Create the First Admin User
1. Go to **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
2. Enter your admin email (e.g. `opendreams.checkin@gmail.com`) and a strong password.
3. Toggle **Auto Confirm User** ON and click **Create user**.
4. Sign in via the **Staff Admin** button in the app—your `Open Dreams Tech Team` profile and default organization settings initialize automatically on first login.

### 5. Run Locally
```bash
npm run dev
```
The app runs at `http://localhost:3000`.

---

## Building & Hosting

Build the production bundle:
```bash
npm run build
```

Deploy the generated `dist/` folder to Vercel, Netlify, Cloudflare Pages, or any static host. After deploying:
1. Open **Supabase Dashboard → Authentication → URL Configuration**.
2. Set **Site URL** to your live domain (e.g. `https://visitors.opendreams.org`).
3. Add `https://visitors.opendreams.org/**` under **Redirect URLs** and save.

---

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run build` | Build production assets into `dist/` |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run preview` | Preview the production build locally |
