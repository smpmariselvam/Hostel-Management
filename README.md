# Hostel Management System

Local-first hostel operations app (React + Express).  
**No MongoDB required** — data is stored as JSON files in `backend/data/`.

## Run locally (one command)

```bash
npm start
```

That’s it. This will:

1. Create local `.env` files if missing  
2. Install dependencies if needed  
3. Start backend + frontend  
4. Auto-seed demo data on first run  

Open: **http://localhost:5173**

Backend API: **http://localhost:5050**

## Demo logins

Password for all accounts: **`Password123`**

| Role | Email |
|------|-------|
| Admin | `admin@hostel.com` |
| Staff | `staff@hostel.com` |
| Resident | `resident1@hostel.com` |

## Useful commands

| Command | What it does |
|---------|----------------|
| `npm start` | Run the full app locally (recommended) |
| `npm run seed` | Reset and reload demo data |
| `npm run setup:env` | Recreate `.env` files only if missing |
| `npm run install:all` | Install all dependencies manually |
| `npm run build` | Build frontend for production |

## How local data works

- All records are saved under `backend/data/` as JSON files
- No Atlas / cloud database / MongoDB install needed
- Delete `backend/data/` (or run `npm run seed`) to reset

## Stack

- Frontend: React (Vite) + Tailwind
- Backend: Express
- Storage: local filesystem JSON database

## Features

- Room allocation
- Resident & staff management
- Maintenance tickets
- Billing
- Announcements / notifications
- Visitor tracking (check-in / check-out)
