# CampusConnect — Student Community Portal

CampusConnect is a full-stack student community web app for discovering campus events and sharing lost-and-found notices.

## Features
- Browse campus events with category and text search filters
- Register for events with duplicate-email protection and capacity checks
- Create Lost or Found community posts
- Search and filter lost-and-found posts
- Mark an item as resolved
- Dashboard statistics
- SQLite persistence and preloaded demo data
- Responsive UI with light/dark theme

## Tech stack
- Frontend: React, Vite, Lucide
- Backend: Python, FastAPI
- Database: SQLite

## Run on Windows (PowerShell)

### 1. Start backend
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Check `http://127.0.0.1:8000/api/health`.

### 2. Start frontend
Open a second terminal at the project root:
```powershell
cd frontend
npm install
npm run dev
```
Open the Vite URL, usually `http://localhost:5173`.

## Demo flow
1. Browse Events and register with a name and email.
2. Switch to Lost & Found and create a Lost or Found post.
3. Search/filter posts and mark one as resolved.
4. Refresh to see the data persist in SQLite.

## API
- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/events`
- `POST /api/events/{event_id}/register`
- `GET /api/posts`
- `POST /api/posts`
- `PATCH /api/posts/{post_id}/resolve`
- `POST /api/demo/reset`

This is a portfolio/demo project. Use fictional contact information and demo data when presenting it publicly.
