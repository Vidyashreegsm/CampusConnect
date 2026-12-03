from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import sqlite3
from pathlib import Path

DB = Path(__file__).with_name("campusconnect.db")
app = FastAPI(title="CampusConnect API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

def connect():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    with connect() as con:
        con.executescript("""
        CREATE TABLE IF NOT EXISTS events(
          id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL,
          date TEXT NOT NULL, time TEXT NOT NULL, venue TEXT NOT NULL, description TEXT NOT NULL,
          organizer TEXT NOT NULL, capacity INTEGER NOT NULL DEFAULT 50
        );
        CREATE TABLE IF NOT EXISTS registrations(
          id INTEGER PRIMARY KEY AUTOINCREMENT, event_id INTEGER NOT NULL,
          student_name TEXT NOT NULL, email TEXT NOT NULL,
          UNIQUE(event_id,email), FOREIGN KEY(event_id) REFERENCES events(id)
        );
        CREATE TABLE IF NOT EXISTS posts(
          id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, kind TEXT NOT NULL,
          category TEXT NOT NULL, location TEXT NOT NULL, description TEXT NOT NULL,
          contact TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Open', created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        """)
        count = con.execute("SELECT COUNT(*) FROM events").fetchone()[0]
        if count == 0:
            con.executemany("""INSERT INTO events(title,category,date,time,venue,description,organizer,capacity)
              VALUES(?,?,?,?,?,?,?,?)""", [
                ("Build for Tomorrow Hackathon","Technology","2026-12-18","09:00 AM","Innovation Lab","A 12-hour team challenge to prototype solutions for real-world problems.","Tech Club",120),
                ("Design Thinking Workshop","Workshop","2026-12-12","02:00 PM","Seminar Hall B","Learn how to turn user problems into practical product ideas.","Design Society",45),
                ("Campus Acoustic Night","Cultural","2026-12-20","05:30 PM","Open Air Theatre","An evening of music, performances and student talent.","Cultural Committee",200),
                ("Resume & Interview Clinic","Career","2026-12-10","10:00 AM","Placement Cell","Get feedback on your resume and practice common interview questions.","Career Cell",60)
            ])
        posts_count = con.execute("SELECT COUNT(*) FROM posts").fetchone()[0]
        if posts_count == 0:
            con.executemany("""INSERT INTO posts(title,kind,category,location,description,contact,status)
              VALUES(?,?,?,?,?,?,?)""", [
                ("Blue water bottle","Lost","Accessories","Library, 2nd floor","Blue insulated bottle with a small sticker.","campus.help@example.com","Open"),
                ("Found calculator","Found","Electronics","Block C, Room 204","Scientific calculator found after the afternoon class.","campus.help@example.com","Open"),
                ("Black notebook","Lost","Books & Notes","Cafeteria","Black spiral notebook with handwritten lecture notes.","campus.help@example.com","Open")
            ])

init_db()

class Registration(BaseModel):
    student_name: str = Field(min_length=2, max_length=80)
    email: str = Field(min_length=5, max_length=120)

class PostCreate(BaseModel):
    title: str = Field(min_length=3, max_length=100)
    kind: str
    category: str
    location: str = Field(min_length=2, max_length=100)
    description: str = Field(min_length=5, max_length=500)
    contact: str = Field(min_length=5, max_length=120)

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "CampusConnect API"}

@app.get("/api/dashboard")
def dashboard():
    with connect() as con:
        events = con.execute("SELECT COUNT(*) FROM events").fetchone()[0]
        registrations = con.execute("SELECT COUNT(*) FROM registrations").fetchone()[0]
        open_posts = con.execute("SELECT COUNT(*) FROM posts WHERE status='Open'").fetchone()[0]
        return {"events": events, "registrations": registrations, "open_posts": open_posts, "community_posts": con.execute("SELECT COUNT(*) FROM posts").fetchone()[0]}

@app.get("/api/events")
def list_events(category: str = "All", search: str = ""):
    with connect() as con:
        sql = """SELECT e.*, (SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id) AS registered
                 FROM events e WHERE ( ?='All' OR e.category=? )
                 AND (lower(e.title) LIKE ? OR lower(e.description) LIKE ? OR lower(e.venue) LIKE ?)
                 ORDER BY e.date"""
        term = f"%{search.lower()}%"
        rows = con.execute(sql, (category, category, term, term, term)).fetchall()
        return [dict(r) for r in rows]

@app.post("/api/events/{event_id}/register")
def register(event_id: int, data: Registration):
    with connect() as con:
        event = con.execute("SELECT * FROM events WHERE id=?", (event_id,)).fetchone()
        if not event:
            raise HTTPException(404, "Event not found")
        registered = con.execute("SELECT COUNT(*) FROM registrations WHERE event_id=?", (event_id,)).fetchone()[0]
        if registered >= event["capacity"]:
            raise HTTPException(400, "This event is full")
        try:
            con.execute("INSERT INTO registrations(event_id,student_name,email) VALUES(?,?,?)",
                        (event_id, data.student_name.strip(), data.email.strip().lower()))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "This email is already registered for the event")
        return {"message": "Registration successful"}

@app.get("/api/posts")
def list_posts(kind: str = "All", search: str = ""):
    with connect() as con:
        term = f"%{search.lower()}%"
        rows = con.execute("""SELECT * FROM posts WHERE (?='All' OR kind=?)
          AND (lower(title) LIKE ? OR lower(description) LIKE ? OR lower(location) LIKE ?)
          ORDER BY created_at DESC""", (kind, kind, term, term, term)).fetchall()
        return [dict(r) for r in rows]

@app.post("/api/posts")
def create_post(data: PostCreate):
    if data.kind not in ("Lost", "Found"):
        raise HTTPException(400, "Kind must be Lost or Found")
    with connect() as con:
        cur = con.execute("""INSERT INTO posts(title,kind,category,location,description,contact)
          VALUES(?,?,?,?,?,?)""", (data.title, data.kind, data.category, data.location, data.description, data.contact))
        return dict(con.execute("SELECT * FROM posts WHERE id=?", (cur.lastrowid,)).fetchone())

@app.patch("/api/posts/{post_id}/resolve")
def resolve_post(post_id: int):
    with connect() as con:
        cur = con.execute("UPDATE posts SET status='Resolved' WHERE id=? AND status='Open'", (post_id,))
        if not cur.rowcount:
            raise HTTPException(404, "Open post not found")
        return {"message": "Post marked as resolved"}

@app.post("/api/demo/reset")
def reset_demo():
    with connect() as con:
        con.execute("DELETE FROM registrations")
        con.execute("DELETE FROM posts")
        con.execute("DELETE FROM events")
    init_db()
    return {"message": "Demo data restored"}
