# PARIS HOLIDAYS

**Luxury Private Tourist Bus Rental & Fleet Management Platform**  
*Nilambur, Malappuram, Kerala, India*

> **"Travel in Grand Style with PARIS"**  
> *Safe, Comfortable & Luxury Tourist Bus Services – AC & Non-AC Trips.*  
> *30, 34, 40 & 49 Seater Luxury Tourist Coaches.*  
> **YOUR JOURNEY. OUR COMMITMENT.**

Business WhatsApp: **+91 90614 45958** (`https://wa.me/919061445958`)

---

## 1. Platform Overview

PARIS HOLIDAYS is a full-stack private tourist bus rental website and centralized owner fleet management platform built with:

- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Axios, Lucide React, React Hook Form, Zod, FullCalendar, Day.js
- **Backend:** Node.js, Express.js, JWT, bcryptjs, Zod validation, Multer image uploads, Helmet, CORS, Rate Limiting
- **Database:** MySQL with Prisma ORM (`admins`, `buses`, `customers`, `booking_requests`, `bookings`, `maintenance`, `notifications`)

### Core Business Rules Implemented
- **Exactly 4 buses** (`BUS-01`: 30, `BUS-02`: 34, `BUS-03`: 40, `BUS-04`: 49 — **153 total passenger capacity**)
- **Entire private coach rental only** — no individual seat bookings and no customer bus selection
- **Live multi-day availability calculation** — a coach is counted available only when free for *every* day of the selected date range
- **Pending requests NEVER block availability**; only confirmed bookings, maintenance periods, inactive status, and manual unavailable flags block dates
- **No online payment gateways** — pricing, advance amount, and payment terms are discussed directly with the owner via WhatsApp or phone
- **WhatsApp Click-to-Chat integration** — enquiries are persisted to MySQL with a unique reference (`PH-YYYYMMDD-XXXXX`) *before* opening WhatsApp (customers manually press Send)
- **Strict transactional booking confirmation** — Prisma `Serializable` transactions prevent double-booking, insufficient-capacity assignment, or maintenance conflicts

---

## 2. Project Structure

```text
paris/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # MySQL schema (all 7 tables & indexes)
│   │   └── seed.js              # Seeds owner account + exactly 4 demo buses
│   ├── src/
│   │   ├── config/              # env.js, db.js
│   │   ├── controllers/         # auth, fleet, availability, booking, maintenance
│   │   ├── middleware/          # JWT auth, error handler, rate limiters, upload
│   │   ├── routes/              # REST API routes
│   │   ├── services/            # availabilityService.js, bookingService.js
│   │   ├── utils/               # dateUtils, phoneUtils, bookingRef, whatsapp, selfTest
│   │   ├── validators/          # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/                 # Owner-uploaded coach photographs
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── images/              # Hero & interior coach photography
│   │   ├── robots.txt
│   │   └── sitemap.xml
│   ├── src/
│   │   ├── api/                 # Axios client
│   │   ├── components/          # layout, common, fleet, calendar, admin
│   │   ├── context/             # AuthContext
│   │   ├── pages/               # Home, Fleet, FleetDetail, Availability, Book, Status, About, Services, Contact
│   │   └── pages/admin/         # Login, Overview, Bookings, Calendar, Fleet, Maintenance
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## 3. Prerequisites

- **Node.js** `>= 18.x`
- **npm** `>= 9.x`
- **MySQL** `>= 8.0` (e.g., MySQL Server / Workbench, XAMPP MariaDB/MySQL, Laragon, or a managed MySQL host)

---

## 4. Installation & Local Setup

### Step 1: Create the MySQL Database
Open MySQL Workbench, phpMyAdmin, or the MySQL CLI and create the database:

```sql
CREATE DATABASE paris_holidays CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 2: Configure Backend Environment
Copy `backend/.env.example` to `backend/.env`:

```bash
cd backend
cp .env.example .env
```

Update `DATABASE_URL`, `JWT_SECRET`, and the initial owner seed credentials in `backend/.env`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="mysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/paris_holidays"
JWT_SECRET="replace-with-a-long-random-secret-key"
CLIENT_URL="http://localhost:5173"

SEED_ADMIN_NAME="Paris Holidays Owner"
SEED_ADMIN_EMAIL="owner@parisholidays.example"
SEED_ADMIN_PASSWORD="StrongPassword@2026"
WHATSAPP_BUSINESS_NUMBER="919061445958"
```

### Step 3: Install Dependencies, Migrate & Seed Database

```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

To verify pure domain logic (availability overlaps, pending non-blocking, capacity rules, phone normalization, booking reference generation, WhatsApp URL encoding):

```bash
npm run test:availability
```

### Step 4: Start the Backend API

```bash
npm run dev
```

The REST API runs on `http://localhost:5000` (health check: `GET /api/health`).

### Step 5: Install & Start the Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api` and `/uploads` to `http://localhost:5000`.

---

## 5. REST API Reference

### Authentication
- `POST /api/auth/login` — Owner login (returns JWT + httpOnly cookie)
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Get authenticated admin profile

### Fleet
- `GET /api/buses` — List all 4 coaches (public fields only)
- `GET /api/buses/:idOrSlug` — Coach detail profile
- `GET /api/buses/admin/all` — *(Admin)* Full coach records incl. registration numbers & manual blocks
- `PUT /api/buses/admin/:id` — *(Admin)* Update coach details, facilities, active & unavailable status
- `POST /api/buses/admin/:id/image` — *(Admin)* Upload main/gallery image (`multipart/form-data`, field: `image`)

### Availability
- `GET /api/availability?year=YYYY&month=M` — Public monthly fleet availability calendar
- `GET /api/availability/check?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&passengers=32` — Multi-day range & capacity check
- `GET /api/availability/bus/:busId?year=YYYY&month=M` — Single coach calendar availability
- `GET /api/availability/admin/calendar` — *(Admin)* FullCalendar feed (confirmed, pending, maintenance)

### Bookings & Tracking
- `POST /api/bookings/requests` — Submit customer enquiry (saves to MySQL + returns WhatsApp URL)
- `POST /api/bookings/requests/:bookingReference/whatsapp-opened` — Record retry/open timestamp
- `POST /api/bookings/track` — Verified status lookup (`bookingReference` + `mobileNumber`)
- `GET /api/bookings/admin/overview` — *(Admin)* Dashboard KPIs & today's 4-bus status
- `GET /api/bookings/admin/requests` — *(Admin)* List/search/filter enquiries
- `GET /api/bookings/admin/requests/:id` — *(Admin)* Detail + intelligent 4-bus eligibility matrix
- `POST /api/bookings/admin/requests/:id/confirm` — *(Admin)* Transactional bus assignment & confirmation + WhatsApp URL
- `POST /api/bookings/admin/requests/:id/reject` — *(Admin)* Reject pending enquiry
- `POST /api/bookings/admin/requests/:id/cancel` — *(Admin)* Cancel booking & release dates
- `POST /api/bookings/admin/requests/:id/complete` — *(Admin)* Mark confirmed trip completed
- `GET /api/bookings/admin/notifications` — *(Admin)* View recent notifications
- `PATCH /api/bookings/admin/notifications/read-all` — *(Admin)* Mark all read

### Maintenance *(Admin Only)*
- `GET /api/maintenance` — List maintenance schedules
- `POST /api/maintenance` — Add maintenance block (rejects conflicts with confirmed bookings)
- `PUT /api/maintenance/:id` — Update maintenance record
- `DELETE /api/maintenance/:id` — Delete maintenance record & restore availability

---

## 6. Owner Admin Dashboard Guide

Navigate to **`/admin/login`** and sign in using the owner credentials configured in `backend/.env`.

1. **Overview** — View live KPI counts (`Total Fleet: 4`, `Available Today`, `Pending Requests`, `Confirmed Bookings`, `Upcoming Journeys`, `Completed Trips`) and today's 4-coach status.
2. **Bookings** — Search and filter requests. Click **Manage** on any pending request to view the **Intelligent Bus Assignment** matrix. Only eligible buses (active, sufficient seating, no booking overlap, no maintenance overlap) can be selected. Clicking **Assign Bus & Confirm** locks the dates inside a database transaction and provides a **Send WhatsApp Confirmation** button.
3. **Fleet Calendar** — Inspect a 14-day 4-coach timeline grid plus a full interactive FullCalendar (`Monthly`, `Weekly`, `Daily`). Color key: Green (Available), Red (Confirmed), Orange (Pending, non-blocking), Grey (Maintenance/Unavailable).
4. **Fleet Manager** — Update the **demonstration placeholder** names, registration numbers, AC/Non-AC configuration, facilities, descriptions, and upload real photographs of each of your four coaches. Toggle **Bus Active** or **Manual Unavailable Block** anytime.
5. **Maintenance** — Schedule and remove service windows. Changes immediately reflect in the public Availability Calendar.

---

## 7. Production Deployment Notes

- Set `NODE_ENV=production` and a strong random `JWT_SECRET` (24+ chars).
- Set `CLIENT_URL` to your HTTPS frontend domain.
- Build the frontend with `npm --prefix frontend run build`. Express automatically serves `frontend/dist` when `NODE_ENV=production`.
- Update `frontend/public/sitemap.xml` and `frontend/public/robots.txt` with your production domain.
- Always back up your MySQL database and `backend/uploads/` directory regularly.
- Replace demo registration numbers, coach names, facilities, and placeholder photographs via the **Owner Admin Dashboard → Fleet Manager** before launching publicly.

---

## 8. Important Honesty & Verification Notes

- **WhatsApp Delivery:** Official `wa.me` Click-to-Chat URLs open the pre-filled message inside WhatsApp. Both customers and the owner must manually press **Send**. Delivery is never falsely claimed as verified.
- **Demo Fleet Data:** Seeded registration numbers (`DEMO-KL-01-30` .. `DEMO-KL-04-49`), coach names, and facilities are clearly labeled editable placeholders.
- **Environment Check:** If running locally without a live MySQL instance, configure `DATABASE_URL` to point to a running MySQL 8+ server and execute `prisma:migrate` + `prisma:seed`.
