import express from "express";
import { videos } from "../data/store.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.json({ videos });
});

router.get("/:id", (req, res) => {
  const video = videos.find((v) => v.id === req.params.id);
  if (!video) return res.status(404).json({ error: "Video not found." });
  res.json({ video });
});

export default router;