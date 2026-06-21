// utils/moderation.js
const BLOCKED_PATTERN = /[<>{}\\^`|]/;

const STRICT_BLOCKED_PATTERN = /[^\p{L}\p{N}\s.,!?'"()-]/u;

export function containsSpecialCharacters(text, mode = "safe") {
  const pattern = mode === "strict" ? STRICT_BLOCKED_PATTERN : BLOCKED_PATTERN;
  return pattern.test(text);
}

export function validateComment(text) {
  if (!text || !text.trim()) {
    return { valid: false, reason: "Comment cannot be empty." };
  }
  if (text.length > 1000) {
    return { valid: false, reason: "Comment is too long (max 1000 characters)." };
  }
  if (containsSpecialCharacters(text, "safe")) {
    return {
      valid: false,
      reason: "Comment contains disallowed special characters (e.g. < > { } | \\ ^ `)."
    };
  }
  return { valid: true };
}

export const DISLIKE_REMOVAL_THRESHOLD = 2;

export function shouldAutoRemove(comment) {
  return comment.dislikes >= DISLIKE_REMOVAL_THRESHOLD;
}