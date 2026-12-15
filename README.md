# GreenCycle.lk (merged edition)

A plastic awareness and sustainability platform. Users measure their plastic footprint, track eco actions, earn badges, learn about plastic types, find recycle centres, share upcycling ideas and talk in a community forum. Admins manage the content and the community.

This repository joins the team's GreenCycle.lk project (every branch) and the ITP project into **one app on one stack**, with every feature kept and the overlapping ones combined.

## Stack

- **Backend:** Node.js 20+ with Express (ES modules), MongoDB with Mongoose, JWT in an httpOnly cookie, email OTP through Brevo SMTP, file uploads with multer.
- **Frontend:** React 18 (Create React App), React Router 7, MUI, Chart.js and Recharts, Leaflet maps, jsPDF and html2canvas.
- One API under `/api`. In development the React dev server proxies `/api` to the backend; in production the backend serves the built React app.

## Run it locally

1. Start MongoDB 6 or newer, for example `docker run -d --name greencycle-mongo -p 27017:27017 mongo:7`.
2. Copy `backend/.env.example` to `backend/.env` and fill in `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Leave the SMTP values empty to have OTP codes printed in the backend console.
3. Install and seed:
   ```bash
   npm run install:all
   npm run seed        # creates the admin account, and sample content if the database is empty
   ```
4. Run the two parts in two terminals:
   ```bash
   npm run backend     # http://localhost:4000
   npm run frontend    # http://localhost:3000
   ```
   Or build once and serve everything from the backend: `npm run build && npm start` (production mode sets secure cookies, so serve it over HTTPS or on localhost).

Use `npm --prefix backend run seed:admin` to create or reset only the admin account.

## Features and where each came from

Sources: **GC main** is GreenCycle.lk `main` (`Harsha-Dev` is the same plus a README). **v4-0**, **malith**, **yonika** and **test-branch** are other GreenCycle.lk branches. **ITP** is ITP_Final_My_Part (`main` and `may15-branch` differ only in the README). The `feature/register-login`, `feature/plastic-footprint-calculator` and fork `Harsha-Dev` branches are early versions of features that GC main already has in a newer form, and ITP-Project holds only a README.

| Area | Feature | From | What changed in the merge |
|---|---|---|---|
| Accounts | Register, login, logout | GC main | Emails matched case-insensitively |
| Accounts | Email verification by OTP, resend OTP | GC main | OTP printed in the console when no SMTP is set |
| Accounts | Forgot and reset password by OTP | GC main | |
| Accounts | User and admin roles, admin login | ITP | Part of the one account system |
| Accounts | Login rate limiting | ITP | Applied to all `/api/auth` routes |
| Accounts | Disable an account | New (admin panel) | Disabled users can't log in |
| Dashboard | Summary, stats, daily suggested eco actions | GC main | |
| Dashboard | Eco action tracker (add, complete, edit, delete) | GC main | |
| Dashboard | Achievements and badges with pop-up notices | GC main | |
| Dashboard | Leaderboard | GC main | |
| Dashboard | Analytics: weekly chart, category breakdown | GC main | |
| Dashboard | Weekly PDF report and date-range report | GC main | |
| Dashboard | Profile edit and monthly plastic limit | GC main | |
| Calculator | Plastic footprint calculator, saved history, delete, PDF report | GC main | Kept as the one calculator |
| Calculator | Live eco score and reduction tips | ITP (Eco Footprint) | Added to the GC calculator |
| Calculator | CSV export of history | ITP (Eco Footprint) | Signed-in users export saved history, guests their browser history |
| Learn | Knowledge Hub cards (list, details) | ITP | Fills GC's empty "Awareness Hub" link |
| Learn | Add, edit, delete cards | ITP | Admin only |
| Learn | PlastiBot plastic type guide (6 plastic types) | ITP | |
| Learn | Plastic products (list, details) | ITP | |
| Learn | Add, edit, delete products | ITP | Admin only |
| Learn | Explore page (MUI landing with features, testimonials, FAQ) | ITP | At `/explore`; the GC home page stays the home page |
| Recycle | Recycle centres with district filter and map embed | ITP | Centres also store accepted materials |
| Recycle | Add, edit, delete recycle centres | ITP | Admin only |
| Recycle | Recycling directory: search centres by name, place or material | yonika / test-branch | Its missing backend was built; uses the shared centres data |
| Recycle | Upcycling ideas: add, edit, delete, PDF of all ideas | yonika / test-branch | Signed-in users; only the author or an admin can edit or delete |
| Recycle | Recycling map with markers | yonika / test-branch | Uses stored coordinates and a district filter instead of live geocoding |
| Community | Forum posts with rich text editor and image upload | malith | Uses real accounts instead of a fixed user id |
| Community | Like, comment, flag, edit, delete posts | malith | Flagged posts go to the admin panel |
| Community | Q&A: ask, answer, up and down votes, sort by top | malith | One vote per user per question |
| Community | Pin questions | malith | Admin only |
| Community | Contact Us form | GC main | Its missing endpoint was built; messages go to the admin panel |
| Site | Footer with newsletter sign-up and contact details | v4-0 / ITP | Newsletter saves subscribers; links point to real pages |
| Site | Privacy Policy and Terms of Service pages | New | The GC and v4-0 footers linked to them but they didn't exist |
| Admin | Admin panel: stats, users (role and status), messages, subscribers, flagged posts | ITP placeholder | ITP had only a placeholder; now a working panel |

## Old paths that still work

`/knowledge-hub` → `/awareness-hub`, `/eco-footprint` → `/plasticFootprintCalculator`, `/userview` → `/products`, `/products/new` → `/admin/products/new`, `/admin/panel` → `/admin`, `/admin/login` → `/login`.

## API overview

| Prefix | Purpose |
|---|---|
| `/api/auth` | register, login, logout, OTP verify, password reset |
| `/api/user` | profile, monthly limit, plastic data |
| `/api/dashboard` | eco actions, achievements, stats, analytics, leaderboard, reports |
| `/api/footprint` | calculate, save, history, report |
| `/api/cards`, `/api/products`, `/api/recycle-centers` | Knowledge Hub, products, centres (public read, admin write) |
| `/api/upcycling` | upcycling ideas |
| `/api/forum` | posts, comments, questions, answers, votes |
| `/api/uploads` | image and PDF uploads (signed-in users) |
| `/api/contact`, `/api/newsletter` | Contact Us and newsletter |
| `/api/admin` | admin panel data (admins only) |

## Testing

`tests/api_test.sh` runs 94 end-to-end checks against a running backend (it needs the seeded admin from `backend/.env` and reads OTP codes from the backend log at `/tmp/backend.log`).
