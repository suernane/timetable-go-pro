import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("timetable.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    settings TEXT
  );

  CREATE TABLE IF NOT EXISTS slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    title TEXT,
    startTime TEXT,
    endTime TEXT,
    dayOfWeek INTEGER,
    date TEXT,
    type TEXT,
    color TEXT,
    category TEXT,
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1Id INTEGER,
    user2Id INTEGER,
    UNIQUE(user1Id, user2Id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  
  // Auth
  app.post("/api/auth/register", (req, res) => {
    const { username, password } = req.body;
    try {
      const info = db.prepare("INSERT INTO users (username, password, settings) VALUES (?, ?, ?)").run(username, password, JSON.stringify({ darkMode: false, themeColor: '#3b82f6' }));
      res.json({ id: info.lastInsertRowid, username });
    } catch (e) {
      res.status(400).json({ error: "Username already exists" });
    }
  });

  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, password) as any;
    if (user) {
      res.json({ id: user.id, username: user.username, settings: JSON.parse(user.settings || '{}') });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  // Slots
  app.get("/api/slots/:userId", (req, res) => {
    const slots = db.prepare("SELECT * FROM slots WHERE userId = ?").all(req.params.userId);
    res.json(slots);
  });

  app.post("/api/slots", (req, res) => {
    const { userId, title, startTime, endTime, dayOfWeek, date, type, color, category } = req.body;
    const info = db.prepare(`
      INSERT INTO slots (userId, title, startTime, endTime, dayOfWeek, date, type, color, category)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, title, startTime, endTime, dayOfWeek, date, type, color, category);
    res.json({ id: info.lastInsertRowid });
  });

  app.put("/api/slots/:id", (req, res) => {
    const { title, startTime, endTime, dayOfWeek, date, type, color, category } = req.body;
    db.prepare(`
      UPDATE slots SET title = ?, startTime = ?, endTime = ?, dayOfWeek = ?, date = ?, type = ?, color = ?, category = ?
      WHERE id = ?
    `).run(title, startTime, endTime, dayOfWeek, date, type, color, category, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/slots/:id", (req, res) => {
    db.prepare("DELETE FROM slots WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Linking
  app.post("/api/links", (req, res) => {
    const { user1Id, targetUsername } = req.body;
    const targetUser = db.prepare("SELECT id FROM users WHERE username = ?").get(targetUsername) as any;
    if (!targetUser) return res.status(404).json({ error: "User not found" });
    
    try {
      db.prepare("INSERT INTO links (user1Id, user2Id) VALUES (?, ?)").run(user1Id, targetUser.id);
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: "Already linked" });
    }
  });

  app.get("/api/links/:userId", (req, res) => {
    const links = db.prepare(`
      SELECT u.id, u.username FROM users u
      JOIN links l ON (l.user1Id = u.id OR l.user2Id = u.id)
      WHERE (l.user1Id = ? OR l.user2Id = ?) AND u.id != ?
    `).all(req.params.userId, req.params.userId, req.params.userId);
    res.json(links);
  });

  app.get("/api/shared-slots/:userId", (req, res) => {
    // Get slots of all users linked to this user
    const slots = db.prepare(`
      SELECT s.*, u.username FROM slots s
      JOIN users u ON s.userId = u.id
      WHERE s.userId IN (
        SELECT user1Id FROM links WHERE user2Id = ?
        UNION
        SELECT user2Id FROM links WHERE user1Id = ?
      )
    `).all(req.params.userId, req.params.userId);
    res.json(slots);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
