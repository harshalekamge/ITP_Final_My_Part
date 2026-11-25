# GreenCycle — Plastic Awareness & Sustainability Platform (My Part)

My individual part of the **GreenCycle.lk** group project for the SLIIT **IT Project (ITP)** module: a MERN-stack platform that teaches people about plastic, helps them recycle it properly and shows the impact of their habits. The full group project lives in [`asjsolo/GreenCycle.lk`](https://github.com/asjsolo/GreenCycle.lk); this repository contains the features I built and later improved.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Data models](#data-models)
5. [API endpoints](#api-endpoints)
6. [Prerequisites](#prerequisites)
7. [Run locally](#run-locally)
8. [Environment variables](#environment-variables)
9. [Create the admin account](#create-the-admin-account)
10. [Frontend routes](#frontend-routes)
11. [Scripts](#scripts)
12. [Troubleshooting](#troubleshooting)

---

## Features

| Feature | What it does |
|---|---|
| **Marketing landing page** | MUI landing page with light/dark mode toggle |
| **Knowledge Hub** | Article cards about plastic (title, image, short and long description). Everyone can read; admins add, edit and delete |
| **Eco-friendly products** | Product catalogue (name, price, description, image) with details pages; admin CRUD |
| **Recycle centres** | Directory of recycling centres by district with address, map position, phone, accepted materials, status, rating, website and Plus Code |
| **Plastic product selector** | Pick a plastic item to learn its type, risks and how to dispose of it |
| **Eco-footprint calculator** | Estimate your plastic footprint from daily habits |
| **Admin login & panel** | Secure admin sign-in with JWT in an HTTP-only cookie; protected admin routes |
| **Security** | bcrypt password hashing (cost 12), rate-limited auth endpoints (30 requests per window), role and status checks |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Create React App), React Router 7, MUI 6, Axios, Font Awesome, React Icons, react-confirm-alert |
| Backend | Node.js, Express 4, Mongoose 8 |
| Database | MongoDB |
| Auth | JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `express-rate-limit` |
| Dev tools | nodemon, dotenv |

## Project structure

```
ITP_Final_My_Part/
├── Backend/                         # Express API (port 5001)
│   ├── App.js                       # Server, CORS, routes, MongoDB connection
│   ├── Controllers/                 # Auth, Card, Product, RecycleCenter
│   ├── Middleware/authMiddleware.js # requireAuth, requireAdmin
│   ├── Model/                       # User, Card, Product, RecycleCenter (Mongoose)
│   ├── Routes/                      # /auth, /cards, /products, /recycle-centers
│   ├── scripts/seedAdmin.js         # Creates the first admin user
│   └── package.json
└── frontend/                        # React app (port 3000)
    ├── public/
    └── src/
        ├── App.js                   # All routes
        ├── context/                 # Auth context
        └── components/
            ├── marketing-page/      # Landing page + theme
            ├── Auth/                # LoginPage, ProtectedRoute
            ├── CardAdminView/       # Knowledge Hub cards: list, details, add, edit
            ├── Products/            # Products grid, details, form
            ├── RecycleCenters/
            ├── PlasticProductSelector/
            ├── EcoFootprint/
            └── Header/, Footer/
```

> `Backend/node_modules` is committed by mistake. It still works, but run `npm install` anyway so packages match your system.

## Data models

| Model | Fields |
|---|---|
| `User` | `name`, `email` (unique, lowercase), `passwordHash`, `role` (`admin` / `user`), `status` (`active` / `disabled`) |
| `Card` | `title`, `imageLink`, `shortDescription`, `longDescription` |
| `Product` | `name`, `price`, `description`, `imageUrl` |
| `RecycleCenter` | `name`, `district`, `address`, `lat`, `lng`, `phone`, `accepted`, `status`, `rating`, `website`, `plusCode` |

## API endpoints

Base URL `http://localhost:5001`.

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register` | public (rate limited) |
| POST | `/auth/login` | public (rate limited) — sets the auth cookie |
| POST | `/auth/logout` | public |
| GET | `/auth/me` | signed in |
| GET | `/cards`, `/cards/:id` | public |
| POST / PUT / DELETE | `/cards`, `/cards/:id` | admin |
| GET | `/products`, `/products/:id` | public |
| POST / PUT / DELETE | `/products`, `/products/:id` | admin |
| GET | `/recycle-centers`, `/recycle-centers/:id` | public |
| POST / PUT / DELETE | `/recycle-centers`, `/recycle-centers/:id` | admin |

## Prerequisites

| Tool | Version | Check |
|---|---|---|
| [Node.js](https://nodejs.org) | 18 or newer | `node -v` |
| npm | comes with Node.js | `npm -v` |
| MongoDB | Community Server 6+ running locally, **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster | `mongosh --version` |
| Git | any | `git --version` |

## Run locally

```bash
# 1. Clone
git clone https://github.com/harshalekamge/ITP_Final_My_Part.git
cd ITP_Final_My_Part
```

### Backend (terminal 1)

```bash
cd Backend
npm install

# create Backend/.env (see the next section), then:
npm run seed:admin      # once, to create your admin user
npm start               # nodemon App.js -> http://localhost:5001
```

You should see `✅ Connected to MongoDB` and `🚀 Server running on port 5001`.

### Frontend (terminal 2)

```bash
cd frontend
npm install
npm start               # http://localhost:3000
```

Admin login: http://localhost:3000/admin/login

## Environment variables

Create **`Backend/.env`**:

```env
MONGO_URI=mongodb://127.0.0.1:27017/greencycle
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=1d
FRONTEND_ORIGIN=http://localhost:3000
NODE_ENV=development

# used only by npm run seed:admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
ADMIN_NAME=System Admin
```

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string (local or Atlas `mongodb+srv://...`) |
| `JWT_SECRET` | yes | Secret for signing login tokens |
| `JWT_EXPIRES_IN` | no | Token lifetime (e.g. `1d`, `12h`) |
| `FRONTEND_ORIGIN` | no | Allowed CORS origin, default `http://localhost:3000` |
| `NODE_ENV` | no | `production` makes the auth cookie secure (HTTPS only) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | for seeding | First admin account |

The frontend calls the API at `http://localhost:5001` (hard-coded in the components).

## Create the admin account

```bash
cd Backend
npm run seed:admin
```

It reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` from `.env`, hashes the password and creates an `admin` user (it skips if that email already exists).

## Frontend routes

| Route | Page | Access |
|---|---|---|
| `/` | Landing page | public |
| `/knowledge-hub` | Knowledge Hub cards | public |
| `/card/:id` | Article details | public |
| `/products`, `/products/:id` | Eco products | public |
| `/recycle-centers` | Recycle centre directory | public |
| `/plastic-info` | Plastic product selector | public |
| `/eco-footprint` | Eco-footprint calculator | public |
| `/userview` | User view | public |
| `/admin/login` | Admin login | public |
| `/admin/panel` | Admin panel | admin |
| `/admin/cards/new`, `/admin/cards/:id/edit` | Add / edit cards | admin |
| `/admin/products/new`, `/admin/products/:id/edit` | Add / edit products | admin |

## Scripts

| Folder | Command | What it does |
|---|---|---|
| `Backend/` | `npm start` | Runs the API with nodemon (restarts on change) |
| `Backend/` | `npm run seed:admin` | Creates the admin user |
| `frontend/` | `npm start` | React dev server on port 3000 |
| `frontend/` | `npm run build` | Production build in `frontend/build/` |
| `frontend/` | `npm test` | Tests in watch mode |

## Troubleshooting

| Problem | Fix |
|---|---|
| `MongoDB connection error: connect ECONNREFUSED 127.0.0.1:27017` | Start MongoDB (`mongod`, or the MongoDB service on Windows) or use an Atlas URI |
| `Missing ADMIN_EMAIL or ADMIN_PASSWORD` when seeding | Add both to `Backend/.env` |
| Login works but admin pages redirect to login | Make sure the frontend runs on the same origin as `FRONTEND_ORIGIN`, so the cookie is accepted |
| CORS error | Set `FRONTEND_ORIGIN` to the URL the frontend runs on |
| `Too many requests` on login | The rate limiter kicked in — wait a few minutes |
| `nodemon: command not found` | Run `npm install` inside `Backend/` |

---

SLIIT · IT Project (ITP) · GreenCycle.lk — Harsha Lekamge
