// api/index.js
import express from "express";
import cors from "cors";
import commentsRouter from "../backend/routes/comments.js";
import videosRouter from "../backend/routes/videos.js";
import authRouter from "../backend/routes/auth.js";
import geoRouter from "../backend/routes/geo.js";
import downloadsRouter from "../backend/routes/downloads.js";
import plansRouter from "../backend/routes/plans.js";

const app = express();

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

export default app;