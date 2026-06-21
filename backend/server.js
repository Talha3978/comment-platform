// server.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import commentsRouter from "./routes/comments.js";
import videosRouter from "./routes/videos.js";
import authRouter from "./routes/auth.js";
import geoRouter from "./routes/geo.js";
import downloadsRouter from "./routes/downloads.js";
import plansRouter from "./routes/plans.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.use("/api/comments", commentsRouter);
app.use("/api/videos", videosRouter);
app.use("/api/auth", authRouter);
app.use("/api/geo", geoRouter);
app.use("/api/downloads", downloadsRouter);
app.use("/api/plans", plansRouter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Comment platform backend running on http://localhost:${PORT}`);
});
