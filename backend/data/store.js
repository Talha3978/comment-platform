// data/store.js
// -----------------------------------------------------------------------
// In-memory "database" for the assignment. Swap this for MongoDB/Postgres
// in a real deployment — comments, dislikes, and users would not survive
// a server restart otherwise.
// -----------------------------------------------------------------------

// ---- VIDEOS -------------------------------------------------------------
// Using free, publicly-licensed sample videos (Google's standard test
// clips) so the player works immediately without needing real video
// hosting/upload infrastructure, which is outside this project's scope.
export const videos = [
  {
    id: "v1",
    title: "Big Buck Bunny",
    description: "A short open-source animated film (CC-BY), used here as sample content.",
    thumbnail: "https://placehold.co/640x360/e0533d/ffffff?text=Big+Buck+Bunny",
    url: "https://www.w3schools.com/html/mov_bbb.mp4",
    duration: 596, // seconds
    postId: "video-v1" // links to the comments system (postId)
  },
  {
    id: "v2",
    title: "Sample Clip 2",
    description: "A short sample clip, used here for demo content.",
    thumbnail: "https://placehold.co/640x360/3a2420/ffffff?text=Sample+Clip+2",
    url: "https://www.w3schools.com/html/mov_bbb.mp4",
    duration: 30,
    postId: "video-v2"
  },
  {
    id: "v3",
    title: "Sample Clip 3",
    description: "A short sample clip, used here for demo content.",
    thumbnail: "https://placehold.co/640x360/2c2b35/ffffff?text=Sample+Clip+3",
    url: "https://www.w3schools.com/html/mov_bbb.mp4",
    duration: 15,
    postId: "video-v3"
  }
];

// ---- USERS ----------------------------------------------------------------
// Simple demo auth — NOT secure, intentionally minimal for this assignment.
// Real apps must hash passwords (bcrypt) and use proper sessions/JWT.
export const users = [
  {
    id: "u1",
    name: "Demo User",
    email: "demo@example.com",
    password: "demo1234", // plaintext on purpose for demo simplicity — see README caveat
    city: "Patna",
    state: "Bihar",
    plan: "free", // free | bronze | silver | gold
    downloadsToday: 0,
    lastDownloadDate: null,
    downloads: [] // [{ videoId, downloadedAt }]
  }
];

let nextUserId = 2;
export function getNextUserId() {
  return "u" + nextUserId++;
}

// ---- TASK 3 — Plan tiers ---------------------------------------------
// Watch-time limits in seconds. Gold = null means unlimited.
export const PLAN_WATCH_LIMITS = {
  free: 5 * 60,
  bronze: 7 * 60,
  silver: 10 * 60,
  gold: null
};

// Prices in paise (Razorpay's smallest currency unit). ₹10, ₹50, ₹100.
export const PLAN_PRICES_PAISE = {
  bronze: 1000,
  silver: 5000,
  gold: 10000
};

// ---- COMMENTS (existing, unchanged) --------------------------------------
export const comments = [
  {
    id: 1,
    postId: "post-101",
    username: "amitK",
    city: "Patna",
    text: "This article really helped me understand the topic better!",
    language: "en",
    likes: 4,
    dislikes: 0,
    dislikedBy: [],
    likedBy: [],
    createdAt: new Date().toISOString(),
    removed: false
  },
  {
    id: 2,
    postId: "post-101",
    username: "mariaG",
    city: "Madrid",
    text: "Muy buen articulo, gracias por compartirlo.",
    language: "es",
    likes: 2,
    dislikes: 0,
    dislikedBy: [],
    likedBy: [],
    createdAt: new Date().toISOString(),
    removed: false
  }
];

let nextId = 3;

export function getNextId() {
  return nextId++;
}

