<div align="center">

# 🏥 AuraCare — Clinic Patient Management System

**A full-stack clinic platform with four role-based portals: Patients, Doctors, Staff and Admin.**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](#-license)

[Features](#-features) · [Portals](#-portals-and-roles) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [API](#-api-overview) · [Deployment](#-deployment)

</div>

---

## 📖 About the Project

**AuraCare** is a clinic patient management system. Patients find doctors and book visits online. Doctors manage their daily queue. Staff view appointments and statistics. Admins control doctors, users and slots.

The backend is a REST API built with **Node.js, Express and MongoDB**. The frontend is a single-page app built with **React and Vite**. Each role gets its own portal with its own look and its own set of permissions.

### Highlights

- 🔐 **Secure login** — Google OAuth for patients, username and password for doctors, staff and admins. Session cookies only. No token in local storage.
- 🛡️ **Hardened API** — CSRF protection, rate limiting, input sanitization, Helmet headers, bcrypt password hashing and audit logs.
- 📅 **Smart slot system** — Slots are generated for the next 7 days from each doctor's working hours. Patients book with one click.
- ⚡ **No double booking** — Slot booking uses one atomic database update plus a unique index.
- 🎟️ **Token numbers** — Each appointment gets a token number from an atomic counter for each doctor and day.
- 🎨 **Four themed portals** — Patient (teal), Doctor (blue), Admin (purple) and Staff (orange).
- 🧪 **Tests included** — Unit tests with the Node built-in test runner. No database needed to run them.

---

## ✨ Features

| Area | What it does |
| --- | --- |
| **Public browsing** | Search doctors by name or specialty. View doctor details and free slots without login. |
| **Patient portal** | Book a slot, see upcoming and past appointments, cancel visits, manage profile. |
| **Doctor portal** | See the queue for any date, complete a visit, mark no-show, open or block free slots, view patient history. |
| **Admin portal** | Dashboard stats, doctor CRUD, deactivate doctors, list users, link a Google account to a doctor, generate slots now, view audit logs. |
| **Staff portal** | Read-only access to appointments, doctors, queues and statistics. |
| **Security** | CSRF token on every change request, account lockout after 3 failed logins, forced password change for seeded admins, session regeneration on login. |
| **Time zones** | All "today" checks use `CLINIC_TIMEZONE` (default `UTC`). |

---

## 🧑‍⚕️ Portals and Roles

| Role | Portal URL | Theme | Login method | Main tasks |
| --- | --- | --- | --- | --- |
| **Patient** | `/dashboard` | Soft teal | Google OAuth | Find doctors, book and cancel visits, edit profile |
| **Doctor** | `/doctor/dashboard` | Calm blue | Username + password | Run the daily queue, manage slots, view patients |
| **Admin** | `/admin` | Deep purple | Username + password | Manage doctors, users, slots and audit logs |
| **Staff / Manager** | `/staff` | Warm orange | Username + password | View appointments, doctors and stats (read-only) |

Not logged in? You can still open `/public/doctors/search`. If you open a page that does not match your role, the app sends you to `/login`.

---

## 🛠 Tech Stack

### Backend — `clinic_backend/`

| Package | Purpose |
| --- | --- |
| Express 4 | HTTP server and routes |
| Mongoose 8 | MongoDB models and queries |
| express-session + connect-mongo | Server-side sessions, stored in MongoDB |
| passport + passport-google-oauth20 + passport-local | Google and local login |
| csurf | CSRF protection on change requests |
| helmet | Security HTTP headers |
| express-rate-limit | Limits login attempts |
| express-mongo-sanitize | Blocks NoSQL injection |
| bcryptjs | Password hashing |
| zod | Request validation |
| dotenv | Reads `.env` |

### Frontend — `clinic_frontend/`

| Package | Purpose |
| --- | --- |
| React 18 | UI components |
| React Router 6 | Client-side routing and route guards |
| Axios | HTTP client with cookies |
| Vite 5 | Dev server and production build |
| Tailwind CSS (CDN) | Page styles and layout |
| Font Awesome (CDN) | Icons |

### Data

MongoDB collections: `users`, `doctors`, `slots`, `appointments`, `auditlogs`, `counters`.

---

## 📂 Project Structure

```
Clinc/
├── README.md                  # This file
├── clinic_backend/            # REST API
│   ├── api/index.js           # Serverless entry (Vercel)
│   ├── config/                # DB, passport, permissions, admin seed
│   ├── middleware/            # Auth guards, CSRF, rate limits
│   ├── models/                # User, Doctor, Slot, Appointment, AuditLog, Counter
│   ├── routes/                # auth, patient, doctor, doctors, admin, staff, public, appointments, cron
│   ├── scripts/               # check.js (syntax check), migrate.js (data migration)
│   ├── tests/                 # Node test runner tests
│   ├── utils/                 # date, slug, audit, slot generation
│   ├── server.js              # App entry
│   ├── vercel.json            # Vercel config
│   ├── .env.example
│   └── README.md              # Backend details
└── clinic_frontend/           # React SPA
    ├── src/
    │   ├── api/client.js      # Axios instance + CSRF handling
    │   ├── components/        # Layout shells and modal
    │   ├── context/           # AuthContext
    │   ├── pages/             # Login, dashboards, slots, profile, public pages
    │   ├── utils/date.js
    │   ├── App.jsx            # Routes and guards
    │   └── DESIGN.md          # Design and theme notes
    ├── index.html
    ├── vite.config.js
    ├── .env.example
    └── README.md              # Frontend details
```

---

## 🚀 Quick Start

### What you need

- **Node.js 18+**
- **MongoDB** — local server or a MongoDB Atlas connection string
- A **Google Cloud OAuth client** (only needed for patient Google login)

### 1. Clone the repo

```bash
git clone https://github.com/ashishharidas6-ai/private-clinic-management-system.git
cd private-clinic-management-system
```

### 2. Start the backend

```bash
cd clinic_backend
npm install
cp .env.example .env      # Then edit .env with your values
npm run seed:admin        # Optional: create the admin from ADMIN_ID and ADMIN_PASSWORD_HASH
npm run seed:slots        # Optional: create slots for the next 7 days
npm run dev               # Starts on http://localhost:5000
```

### 3. Start the frontend

```bash
cd clinic_frontend
npm install
cp .env.example .env      # Set VITE_API_BASE_URL=http://localhost:5000/api
npm run dev               # Starts on http://localhost:5173
```

Open **http://localhost:5173**.

> **Important:** Use `localhost`, not `127.0.0.1`. The backend only accepts the exact `CLIENT_URL` set in its `.env` (for example `http://localhost:5173`). If the origin does not match, the browser blocks API calls.

### 4. Log in

| Account | How to get one |
| --- | --- |
| **Admin** | Set `ADMIN_ID` and `ADMIN_PASSWORD_HASH` in `clinic_backend/.env`, then run `npm run seed:admin`. The admin must change the password on first login. |
| **Doctor / Staff** | Create the account in the Admin panel (admin logs in first), or add it with a script. |
| **Patient** | Click **Continue with Google** on the login page. Needs a valid Google OAuth client. |

---

## 🔑 Environment Variables

### Backend — `clinic_backend/.env`

| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | ✅ | MongoDB connection string |
| `SESSION_SECRET` | ✅ | Secret for session signing. Use 32+ random hex characters |
| `CLIENT_URL` | ✅ | Frontend origin, for example `http://localhost:5173`. CORS and redirects use this value |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | ✅ | Callback URL, for example `http://localhost:5000/api/auth/google/callback` |
| `ADMIN_ID` | optional | Email of the seeded admin account |
| `ADMIN_PASSWORD_HASH` | optional | bcrypt hash of the admin password |
| `CRON_SECRET` | ✅ | Shared secret for the slot generation cron endpoint |
| `CLINIC_TIMEZONE` | optional | IANA time zone name, for example `Asia/Kolkata`. Default: `UTC` |
| `NODE_ENV` | optional | `development` or `production` |
| `PORT` | optional | API port. Default: `5000` |

Generate a hash for the admin password:

```bash
node -e "console.log(require('bcryptjs').hashSync('YourPassword123', 12))"
```

### Frontend — `clinic_frontend/.env`

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL of the API, for example `http://localhost:5000/api` |

---

## 📡 API Overview

All API routes are mounted under `/api`.

### Auth
| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/auth/google` | Start Google login (patients) |
| `GET` | `/auth/google/callback` | Google callback |
| `GET` | `/auth/me` | Current user |
| `POST` | `/auth/login` | Local login (doctor, admin, staff) |
| `POST` | `/auth/logout` | End session |
| `POST` | `/auth/change-password` | Change password |
| `POST` | `/auth/verify-password` | Re-check password for sensitive actions |
| `GET` | `/csrf-token` | Get the CSRF token for the `X-CSRF-Token` header |

### Patient
| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/patient/profile` | Get own profile |
| `PUT` | `/patient/profile` | Update own profile |

### Appointments
| Method | Path | Notes |
| --- | --- | --- |
| `POST` | `/appointments/book` | Book a slot (atomic, no double booking) |
| `POST` | `/appointments/:id/cancel` | Cancel own appointment |

### Doctor
| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/doctor/queue?date=` | Own queue for a date |
| `GET` | `/doctor/slots?date=` | Own slots for a date |
| `PATCH` | `/doctor/slots/:id/block` | Block a free slot |
| `PATCH` | `/doctor/slots/:id/unblock` | Open a blocked slot |
| `PATCH` | `/doctor/appointments/:id/complete` | Mark visit as complete |
| `PATCH` | `/doctor/appointments/:id/no-show` | Mark visit as no-show |
| `GET` | `/doctor/patients/:patientId/history` | Patient history |

### Admin
| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/admin/stats` | Dashboard counts |
| `GET` | `/admin/doctors` | List doctors |
| `POST` | `/admin/doctors` | Create a doctor |
| `PATCH` | `/admin/doctors/:id` | Update a doctor |
| `PATCH` | `/admin/doctors/:id/deactivate` | Deactivate a doctor |
| `PATCH` | `/admin/doctors/:id/link-user` | Link a Google user to a doctor |
| `GET` | `/admin/users` | List users |
| `POST` | `/admin/generate-slots` | Generate slots now |

### Staff (read-only)
`GET /staff/stats`, `GET /staff/appointments`, `GET /staff/doctors`, `GET /staff/queue`, `GET /staff/audit-logs`.

### Public (no login)
| Method | Path | Notes |
| --- | --- | --- |
| `GET` | `/public/doctors/search?q=&specialty=` | Search doctors |
| `GET` | `/public/doctors/:slug` | Doctor details and free slots |

### Cron
`GET` or `POST /cron/generate-slots` creates slots for all active doctors for the next 7 days. Send the `CRON_SECRET` in the `x-cron-secret` header. The query string is not accepted. Without a valid secret the route returns `401`.

---

## 🔒 Security

- **Session cookies only.** Cookies are `HttpOnly`, `Secure` and `SameSite=None` in production. Passwords never travel in tokens.
- **CSRF.** Every `POST`, `PUT`, `PATCH` and `DELETE` needs the `X-CSRF-Token` header, except `/auth/*` and `/public/*`. The SPA fetches the token from `GET /api/csrf-token`.
- **Rate limits.** Login is limited to 5 attempts per 15 minutes.
- **Account lockout.** An account locks for 15 minutes after 3 failed logins.
- **Password storage.** bcrypt with 12 salt rounds.
- **Input safety.** express-mongo-sanitize, zod checks and Mongoose schema validation.
- **Headers.** Helmet security headers on every response.
- **Audit log.** Sensitive actions (login, edits, deletions) are written to the `auditlogs` collection.
- **Session fixation.** The session is regenerated on login.

---

## 🧪 Tests and Checks

```bash
cd clinic_backend
npm test        # Unit tests (auth and date helpers), no database needed
npm run check   # Syntax-check every backend .js file
```

Build the frontend for production:

```bash
cd clinic_frontend
npm run build
```

---

## ☁️ Deployment

### Frontend on Vercel
1. Import the repo in Vercel.
2. Set **Root Directory** to `clinic_frontend`.
3. Set `VITE_API_BASE_URL` to your backend URL plus `/api`.
4. Deploy. Vercel detects Vite and runs `npm run build`.

### Backend on Render
1. Create a Web Service from the repo.
2. Set **Root Directory** to `clinic_backend`.
3. Build command: `npm install`. Start command: `npm start`.
4. Add all backend environment variables. Set `NODE_ENV=production`.
5. Set `CLIENT_URL` to the deployed frontend origin. Set `GOOGLE_CALLBACK_URL` to `https://<backend>/api/auth/google/callback`.

The backend also has `vercel.json` and `api/index.js` for serverless hosting.

### Daily slot generation
Call `/api/cron/generate-slots` once a day with the `x-cron-secret` header. You can use Render Cron or an external scheduler such as cron-job.org. Admins can also press **Generate Slots Now** in the admin panel.

---

## 🗺 Roadmap Ideas

- [ ] Email or SMS reminders for appointments
- [ ] File upload for patient attachments (current build stores file name and size only)
- [ ] Doctor leave calendar
- [ ] Reports export (CSV)

---

## 🤝 Contributing

1. Fork the repo.
2. Create a branch: `git checkout -b feature/my-feature`.
3. Make your change and run `npm test` in `clinic_backend`.
4. Open a pull request.

---

## 📄 License

MIT
