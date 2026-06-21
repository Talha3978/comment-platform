import express from "express";
import { users, getNextUserId } from "../data/store.js";

const router = express.Router();

router.post("/register", (req, res) => {
  const { name, email, password, city, state } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email, and password are required." });
  }
  if (users.find((u) => u.email === email)) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const newUser = {
    id: getNextUserId(),
    name,
    email,
    password,
    city: city || "Unknown",
    state: state || "Unknown",
    plan: "free",
    downloadsToday: 0,
    lastDownloadDate: null,
    downloads: []
  };

  users.push(newUser);
  const { password: _pw, ...safeUser } = newUser;
  res.status(201).json({ user: safeUser });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email && u.password === password);

  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const { password: _pw, ...safeUser } = user;
  res.json({ user: safeUser });
});

export default router;