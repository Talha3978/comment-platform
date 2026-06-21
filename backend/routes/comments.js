// routes/comments.js
import express from "express";
import { comments, getNextId } from "../data/store.js";
import { validateComment, shouldAutoRemove, DISLIKE_REMOVAL_THRESHOLD } from "../utils/moderation.js";
import { translateText } from "../utils/translate.js";

const router = express.Router();

router.get("/", (req, res) => {
  const { postId } = req.query;
  const visible = comments.filter(
    (c) => !c.removed && (!postId || c.postId === postId)
  );
  res.json({ comments: visible });
});

router.post("/", (req, res) => {
  const { postId, username, city, text, language } = req.body;

  if (!postId || !username || !text) {
    return res.status(400).json({ error: "postId, username, and text are required." });
  }

  const validation = validateComment(text);
  if (!validation.valid) {
    return res.status(400).json({ error: validation.reason });
  }

  const newComment = {
    id: getNextId(),
    postId,
    username,
    city: city || "Unknown",
    text,
    language: language || "en",
    likes: 0,
    dislikes: 0,
    likedBy: [],
    dislikedBy: [],
    createdAt: new Date().toISOString(),
    removed: false
  };

  comments.push(newComment);
  res.status(201).json({ comment: newComment });
});

router.post("/:id/like", (req, res) => {
  const id = Number(req.params.id);
  const { userId } = req.body;
  const comment = comments.find((c) => c.id === id && !c.removed);

  if (!comment) return res.status(404).json({ error: "Comment not found." });
  if (!userId) return res.status(400).json({ error: "userId is required." });

  if (comment.likedBy.includes(userId)) {
    return res.status(409).json({ error: "User already liked this comment." });
  }

  const dislikeIdx = comment.dislikedBy.indexOf(userId);
  if (dislikeIdx !== -1) {
    comment.dislikedBy.splice(dislikeIdx, 1);
    comment.dislikes = Math.max(0, comment.dislikes - 1);
  }

  comment.likedBy.push(userId);
  comment.likes += 1;

  res.json({ comment });
});

router.post("/:id/dislike", (req, res) => {
  const id = Number(req.params.id);
  const { userId } = req.body;
  const comment = comments.find((c) => c.id === id && !c.removed);

  if (!comment) return res.status(404).json({ error: "Comment not found." });
  if (!userId) return res.status(400).json({ error: "userId is required." });

  if (comment.dislikedBy.includes(userId)) {
    return res.status(409).json({ error: "User already disliked this comment." });
  }

  const likeIdx = comment.likedBy.indexOf(userId);
  if (likeIdx !== -1) {
    comment.likedBy.splice(likeIdx, 1);
    comment.likes = Math.max(0, comment.likes - 1);
  }

  comment.dislikedBy.push(userId);
  comment.dislikes += 1;

  if (shouldAutoRemove(comment)) {
    comment.removed = true;
    return res.json({
      comment,
      autoRemoved: true,
      message: `Comment auto-removed after reaching ${DISLIKE_REMOVAL_THRESHOLD} dislikes.`
    });
  }

  res.json({ comment, autoRemoved: false });
});

router.post("/:id/translate", async (req, res) => {
  const id = Number(req.params.id);
  const { targetLang } = req.body;
  const comment = comments.find((c) => c.id === id && !c.removed);

  if (!comment) return res.status(404).json({ error: "Comment not found." });
  if (!targetLang) return res.status(400).json({ error: "targetLang is required." });

  try {
    const translated = await translateText(comment.text, comment.language, targetLang);
    res.json({ original: comment.text, translated, targetLang });
  } catch (err) {
    res.status(502).json({ error: "Translation failed.", details: err.message });
  }
});

export default router;