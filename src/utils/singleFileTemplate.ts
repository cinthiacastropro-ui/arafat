export const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /posts/{postId} {
      // সবাই পোস্ট পড়তে পারবে (শুধু লগইন করা ব্যবহারকারীর জন্য চাইলে 'request.auth != null' লিখুন)
      allow read: if true;

      // শুধু লগইন করা ব্যবহারকারী নিজের নামে পোস্ট তৈরি করতে পারবে
      allow create: if request.auth != null
        && request.resource.data.authorUid == request.auth.uid
        && request.resource.data.text is string
        && request.resource.data.text.size() > 0
        && request.resource.data.text.size() <= 1200
        && request.resource.data.likesCount == 0
        && request.resource.data.likedBy is list
        && request.resource.data.likedBy.size() == 0
        && request.resource.data.createdAt == request.time;

      // মালিক টেক্সট এডিট করতে পারবে, অথবা লগইন করা ব্যবহারকারী শুধু লাইক দিতে/সরাতে পারবে
      allow update: if request.auth != null && (
        (
          resource.data.authorUid == request.auth.uid
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['text', 'updatedAt'])
          && request.resource.data.text is string
          && request.resource.data.text.size() > 0
          && request.resource.data.text.size() <= 1200
        )
        ||
        (
          request.resource.data.diff(resource.data).affectedKeys().hasOnly(['likedBy', 'likesCount'])
          && (
            (
              !(request.auth.uid in resource.data.likedBy)
              && request.auth.uid in request.resource.data.likedBy
              && request.resource.data.likedBy.size() == resource.data.likedBy.size() + 1
              && request.resource.data.likesCount == resource.data.likesCount + 1
            )
            ||
            (
              request.auth.uid in resource.data.likedBy
              && !(request.auth.uid in request.resource.data.likedBy)
              && request.resource.data.likedBy.size() == resource.data.likedBy.size() - 1
              && request.resource.data.likesCount == resource.data.likesCount - 1
            )
          )
        )
      );

      // শুধু পোস্টের মালিক নিজের পোস্ট ডিলিট করতে পারবে
      allow delete: if request.auth != null
        && resource.data.authorUid == request.auth.uid;
    }
  }
}`;

export const SINGLE_FILE_HTML = String.raw`<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>কথা — Firebase লগইন ও পোস্ট প্ল্যাটফর্ম</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --canvas: #faf9f6;
      --surface: #ffffff;
      --muted-bg: #f3f1ec;
      --ink: #1a1917;
      --ink-muted: #64615a;
      --ink-subtle: #8c8880;
      --line: #e5e2db;
      --accent: #0f5c4d;
      --accent-hover: #0b473b;
      --accent-soft: #edf5f2;
      --danger: #b42318;
      --danger-soft: #fef3f2;
      --radius: 16px;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: var(--canvas);
      color: var(--ink);
      font-family: "Hind Siliguri", system-ui, -apple-system, sans-serif;
      line-height: 1.6;
      min-height: 100vh;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: rgba(250, 249, 246, 0.92);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--line);
    }

    .topbar-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 14px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
    }

    .brand {
      font-family: "Noto Serif Bengali", Georgia, serif;
      font-size: 24px;
      font-weight: 700;
      color: var(--ink);
      text-decoration: none;
      white-space: nowrap;
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: 20px;
      font-size: 14px;
      color: var(--ink-muted);
    }

    .nav-links button {
      background: none;
      border: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
      padding: 4px 0;
      border-bottom: 2px solid transparent;
      white-space: nowrap;
    }

    .nav-links button.active,
    .nav-links button:hover {
      color: var(--ink);
      border-bottom-color: var(--accent);
    }

    .container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 32px 20px 64px;
      display: grid;
      grid-template-columns: 360px 1fr;
      gap: 32px;
      align-items: start;
    }

    @media (max-width: 900px) {
      .container { grid-template-columns: 1fr; padding-top: 20px; gap: 24px; }
      .nav-links { display: none; }
      .sticky-col { position: static !important; }
    }

    .sticky-col {
      position: sticky;
      top: 84px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .hero h1 {
      font-family: "Noto Serif Bengali", Georgia, serif;
      font-size: clamp(28px, 3.2vw, 38px);
      line-height: 1.25;
      font-weight: 700;
      margin-bottom: 8px;
    }

    .hero p {
      color: var(--ink-muted);
      font-size: 15px;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 24px;
    }

    .card h2 {
      font-family: "Noto Serif Bengali", Georgia, serif;
      font-size: 21px;
      margin-bottom: 4px;
    }

    .card .subtitle {
      font-size: 13.5px;
      color: var(--ink-muted);
      margin-bottom: 18px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 42px;
      padding: 10px 18px;
      border-radius: 12px;
      border: 1px solid transparent;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background 150ms ease, opacity 150ms ease;
    }

    .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-full { width: 100%; }

    .btn-primary { background: var(--accent); color: #fff; }
    .btn-primary:hover:not(:disabled) { background: var(--accent-hover); }

    .btn-outline {
      background: var(--surface);
      color: var(--ink);
      border-color: var(--line);
    }
    .btn-outline:hover:not(:disabled) { background: var(--muted-bg); }

    .btn-ghost {
      background: transparent;
      color: var(--ink-muted);
      padding: 6px 10px;
      min-height: 34px;
      font-size: 13px;
      font-weight: 500;
    }
    .btn-ghost:hover:not(:disabled) { background: var(--muted-bg); color: var(--ink); }
    .btn-ghost.liked { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
    .btn-danger { background: var(--danger); color: #fff; min-height: 32px; padding: 4px 12px; font-size: 12px; }

    .divider {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 18px 0;
      color: var(--ink-subtle);
      font-size: 12px;
    }
    .divider::before, .divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: var(--line);
    }

    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      padding: 4px;
      background: var(--muted-bg);
      border-radius: 12px;
      margin-bottom: 14px;
    }

    .tabs button {
      background: transparent;
      border: none;
      border-radius: 8px;
      padding: 8px;
      font: inherit;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink-muted);
      cursor: pointer;
    }
    .tabs button.active {
      background: var(--surface);
      color: var(--ink);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    }

    .field { margin-bottom: 12px; }
    .field label {
      display: block;
      font-size: 13.5px;
      font-weight: 500;
      margin-bottom: 4px;
    }
    .field-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .link-btn {
      background: none;
      border: none;
      color: var(--accent);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .link-btn:hover { text-decoration: underline; }

    input, textarea {
      width: 100%;
      font: inherit;
      font-size: 14.5px;
      color: var(--ink);
      background: var(--canvas);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 10px 12px;
      transition: border-color 150ms ease, background 150ms ease;
    }
    input:focus, textarea:focus {
      outline: none;
      border-color: var(--accent);
      background: var(--surface);
    }

    .alert {
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 13px;
      margin-bottom: 12px;
    }
    .alert-error { background: var(--danger-soft); color: var(--danger); }
    .alert-ok { background: var(--accent-soft); color: var(--accent); }

    .avatar {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      object-fit: cover;
      border: 1px solid var(--line);
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .profile-head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
    }
    .profile-name { font-size: 16px; font-weight: 600; }
    .profile-email { font-size: 12.5px; color: var(--ink-subtle); word-break: break-all; }

    .stats {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      padding: 14px 0;
      border-top: 1px solid var(--line);
      border-bottom: 1px solid var(--line);
      margin-bottom: 16px;
      font-variant-numeric: tabular-nums;
    }
    .stat-label { font-size: 12px; color: var(--ink-subtle); }
    .stat-value { font-size: 22px; font-weight: 700; color: var(--ink); line-height: 1.2; }

    .feed-col { display: flex; flex-direction: column; gap: 18px; min-width: 0; }

    .composer textarea {
      background: transparent;
      border: none;
      padding: 4px 0;
      min-height: 92px;
      resize: vertical;
      font-size: 15.5px;
      line-height: 1.65;
    }
    .composer textarea:focus { background: transparent; }
    .composer-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 10px;
      padding-top: 12px;
      border-top: 1px solid var(--line);
    }
    .char-count { font-size: 12.5px; color: var(--ink-subtle); font-variant-numeric: tabular-nums; }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }
    .toolbar .tabs { margin: 0; width: auto; min-width: 210px; }
    .search-box { max-width: 250px; padding: 8px 12px; font-size: 13.5px; }

    .post-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .post-author { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .post-author-name { font-size: 15px; font-weight: 600; }
    .post-meta { font-size: 12px; color: var(--ink-subtle); }
    .post-text {
      margin-top: 14px;
      font-size: 15.5px;
      line-height: 1.7;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .post-footer {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .post-actions { display: flex; gap: 4px; align-items: center; }

    .empty {
      text-align: center;
      color: var(--ink-muted);
      padding: 48px 24px;
    }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a href="#top" class="brand">কথা</a>
      <nav class="nav-links" aria-label="প্রধান মেনু">
        <button type="button" id="nav-all" class="active">সব পোস্ট</button>
        <button type="button" id="nav-mine">আমার পোস্ট</button>
      </nav>
      <button type="button" id="header-auth-btn" class="btn btn-primary">লগইন</button>
    </div>
  </header>

  <main id="top" class="container">
    <aside class="sticky-col">
      <div class="hero">
        <h1>নিজের ভাবনা সহজে লিখুন, সবার সাথে ভাগ করুন</h1>
        <p>গুগল বা ইমেইল দিয়ে লগইন করে সরাসরি ক্লাউড ফায়ারস্টোরে পোস্ট লিখুন।</p>
      </div>

      <!-- লগইন / সাইনআপ কার্ড -->
      <section id="auth-card" class="card">
        <h2 id="auth-title">অ্যাকাউন্টে লগইন করুন</h2>
        <p class="subtitle" id="auth-subtitle">গুগল বা ইমেইল দিয়ে প্রবেশ করে নিজের লেখা শেয়ার করুন।</p>

        <div id="google-wrap">
          <button type="button" id="google-btn" class="btn btn-outline btn-full">
            গুগল দিয়ে চালিয়ে যান
          </button>
          <div class="divider">অথবা ইমেইল</div>
          <div class="tabs" role="tablist">
            <button type="button" id="tab-login" class="active">লগইন</button>
            <button type="button" id="tab-signup">নতুন অ্যাকাউন্ট</button>
          </div>
        </div>

        <form id="auth-form" novalidate>
          <div class="field hidden" id="name-field">
            <label for="auth-name">আপনার নাম</label>
            <input id="auth-name" type="text" maxlength="60" placeholder="যেমন: আরাফাত রহমান" />
          </div>
          <div class="field">
            <label for="auth-email">ইমেইল</label>
            <input id="auth-email" type="email" required placeholder="name@gmail.com" />
          </div>
          <div class="field" id="password-field">
            <div class="field-row">
              <label for="auth-password" style="margin:0;">পাসওয়ার্ড</label>
              <button type="button" class="link-btn" id="forgot-btn">ভুলে গেছেন?</button>
            </div>
            <input id="auth-password" type="password" minlength="6" placeholder="কমপক্ষে ৬ অক্ষর" />
          </div>

          <div id="auth-error" class="alert alert-error hidden"></div>
          <div id="auth-notice" class="alert alert-ok hidden"></div>

          <button type="submit" id="auth-submit" class="btn btn-primary btn-full">
            ইমেইল দিয়ে লগইন করুন
          </button>
          <button type="button" id="back-to-login" class="btn btn-ghost btn-full hidden" style="margin-top:8px;">
            লগইন পেজে ফিরে যান
          </button>
        </form>
      </section>

      <!-- লগইন করা প্রোফাইল কার্ড -->
      <section id="profile-card" class="card hidden">
        <div class="profile-head">
          <div id="profile-avatar" class="avatar">U</div>
          <div style="min-width:0;">
            <div id="profile-name" class="profile-name">ব্যবহারকারী</div>
            <div id="profile-email" class="profile-email"></div>
          </div>
        </div>
        <div class="stats">
          <div>
            <div class="stat-label">মোট পোস্ট</div>
            <div class="stat-value" id="stat-total">০</div>
          </div>
          <div>
            <div class="stat-label">আমার পোস্ট</div>
            <div class="stat-value" id="stat-mine">০</div>
          </div>
        </div>
        <button type="button" id="logout-btn" class="btn btn-outline btn-full">লগআউট করুন</button>
      </section>
    </aside>

    <section class="feed-col">
      <!-- পোস্ট লেখার বক্স -->
      <form id="composer-card" class="card composer hidden">
        <textarea id="post-input" maxlength="1200" placeholder="আজ আপনার মনে কী চলছে? লিখে সবার সাথে শেয়ার করুন…"></textarea>
        <div id="composer-error" class="alert alert-error hidden" style="margin-top:8px;"></div>
        <div class="composer-footer">
          <span class="char-count" id="char-count">০/১২০০ অক্ষর</span>
          <button type="submit" id="post-btn" class="btn btn-primary">পোস্ট করুন</button>
        </div>
      </form>

      <div id="login-prompt" class="card" style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">
        <p style="font-size:14.5px;color:var(--ink-muted);">নতুন পোস্ট লিখতে বাম পাশের ফর্ম থেকে গুগল বা ইমেইল দিয়ে লগইন করুন।</p>
      </div>

      <!-- ফিল্টার ও সার্চ -->
      <div class="toolbar">
        <div class="tabs">
          <button type="button" id="filter-all" class="active">সব পোস্ট</button>
          <button type="button" id="filter-mine">আমার পোস্ট</button>
        </div>
        <input id="search-input" class="search-box" type="search" placeholder="পোস্ট বা নাম খুঁজুন…" />
      </div>

      <div id="feed-error" class="alert alert-error hidden"></div>
      <div id="posts-list" style="display:flex;flex-direction:column;gap:16px;"></div>
    </section>
  </main>

  <script type="module">
    import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
    import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-analytics.js";
    import {
      getAuth,
      GoogleAuthProvider,
      onAuthStateChanged,
      signInWithPopup,
      signInWithEmailAndPassword,
      createUserWithEmailAndPassword,
      updateProfile,
      sendPasswordResetEmail,
      signOut,
    } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
    import {
      getFirestore,
      collection,
      query,
      orderBy,
      limit,
      onSnapshot,
      addDoc,
      doc,
      updateDoc,
      deleteDoc,
      arrayUnion,
      arrayRemove,
      increment,
      serverTimestamp,
    } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

    const firebaseConfig = {
      apiKey: "AIzaSyD4KjmQTJs5J0wJ5v6IbBrB2Ybr1mAnEXI",
      authDomain: "arafat-a9c56.firebaseapp.com",
      projectId: "arafat-a9c56",
      storageBucket: "arafat-a9c56.firebasestorage.app",
      messagingSenderId: "363042840265",
      appId: "1:363042840265:web:d95154791faa6b7905b718",
      measurementId: "G-R6YFS8ZP8L",
    };

    const app = initializeApp(firebaseConfig);
    try { getAnalytics(app); } catch (_) {}
    const auth = getAuth(app);
    const db = getFirestore(app);
    const googleProvider = new GoogleAuthProvider();

    let currentUser = null;
    let authMode = "login";
    let filterMode = "all";
    let allPosts = [];
    let searchTerm = "";
    let editingId = null;

    const $ = (id) => document.getElementById(id);
    const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

    function friendlyError(err) {
      const code = err?.code || "";
      const host = window.location.hostname || "cinthiacastropro-ui.github.io";
      const map = {
        "auth/invalid-email": "সঠিক ইমেইল ঠিকানা লিখুন।",
        "auth/wrong-password": "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।",
        "auth/user-not-found": "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।",
        "auth/invalid-credential": "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।",
        "auth/email-already-in-use": "এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা আছে।",
        "auth/weak-password": "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।",
        "auth/popup-closed-by-user": "গুগল লগইন পপ-আপ বন্ধ করা হয়েছে।",
        "auth/popup-blocked": "ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।",
        "auth/unauthorized-domain": "Firebase Console → Authentication → Settings → Authorized domains-এ শুধু এই ডোমেইনটি যোগ করুন: " + host,
        "auth/operation-not-allowed": "Firebase Console → Authentication → Sign-in method থেকে Google ও Email/Password চালু করুন।",
        "auth/network-request-failed": "ইন্টারনেট সংযোগে সমস্যা হচ্ছে। আবার চেষ্টা করুন।",
        "permission-denied": "Firestore Security Rules থেকে অনুমতি পাওয়া যায়নি। Firebase Console → Firestore Database → Rules আপডেট করে Publish করুন।",
      };
      return map[code] || err?.message || "কোনো একটি সমস্যা হয়েছে।";
    }

    function relativeTime(ts) {
      if (!ts?.toDate) return "এইমাত্র";
      const d = ts.toDate();
      const s = Math.floor((Date.now() - d.getTime()) / 1000);
      if (s < 45) return "এইমাত্র";
      const m = Math.floor(s / 60);
      if (m < 60) return bn(m) + " মিনিট আগে";
      const h = Math.floor(m / 60);
      if (h < 24) return bn(h) + " ঘণ্টা আগে";
      const days = Math.floor(h / 24);
      if (days < 7) return bn(days) + " দিন আগে";
      return d.toLocaleDateString("bn-BD");
    }

    function showEl(id, show) {
      $(id).classList.toggle("hidden", !show);
    }

    function setAuthMode(mode) {
      authMode = mode;
      showEl("auth-error", false);
      showEl("auth-notice", false);
      showEl("google-wrap", mode !== "reset");
      showEl("password-field", mode !== "reset");
      showEl("name-field", mode === "signup");
      showEl("forgot-btn", mode === "login");
      showEl("back-to-login", mode === "reset");
      $("tab-login").classList.toggle("active", mode === "login");
      $("tab-signup").classList.toggle("active", mode === "signup");
      $("auth-title").textContent =
        mode === "login" ? "অ্যাকাউন্টে লগইন করুন" :
        mode === "signup" ? "নতুন অ্যাকাউন্ট খুলুন" : "পাসওয়ার্ড রিসেট";
      $("auth-submit").textContent =
        mode === "login" ? "ইমেইল দিয়ে লগইন করুন" :
        mode === "signup" ? "অ্যাকাউন্ট তৈরি করুন" : "রিসেট লিংক পাঠান";
    }

    $("tab-login").onclick = () => setAuthMode("login");
    $("tab-signup").onclick = () => setAuthMode("signup");
    $("forgot-btn").onclick = () => setAuthMode("reset");
    $("back-to-login").onclick = () => setAuthMode("login");

    $("google-btn").onclick = async () => {
      showEl("auth-error", false);
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (err) {
        $("auth-error").textContent = friendlyError(err);
        showEl("auth-error", true);
      }
    };

    $("auth-form").onsubmit = async (e) => {
      e.preventDefault();
      showEl("auth-error", false);
      showEl("auth-notice", false);
      const email = $("auth-email").value.trim();
      const password = $("auth-password").value;
      const name = $("auth-name").value.trim();
      if (!email) {
        $("auth-error").textContent = "ইমেইল ঠিকানা লিখুন।";
        showEl("auth-error", true);
        return;
      }
      $("auth-submit").disabled = true;
      try {
        if (authMode === "login") {
          await signInWithEmailAndPassword(auth, email, password);
        } else if (authMode === "signup") {
          if (password.length < 6) throw { code: "auth/weak-password" };
          const cred = await createUserWithEmailAndPassword(auth, email, password);
          if (name) await updateProfile(cred.user, { displayName: name });
        } else {
          await sendPasswordResetEmail(auth, email);
          $("auth-notice").textContent = "রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে।";
          showEl("auth-notice", true);
        }
      } catch (err) {
        $("auth-error").textContent = friendlyError(err);
        showEl("auth-error", true);
      } finally {
        $("auth-submit").disabled = false;
      }
    };

    $("logout-btn").onclick = () => signOut(auth);
    $("header-auth-btn").onclick = () => {
      if (currentUser) signOut(auth);
      else $("auth-email").focus();
    };

    function setFilter(mode) {
      filterMode = mode;
      $("filter-all").classList.toggle("active", mode === "all");
      $("filter-mine").classList.toggle("active", mode === "mine");
      $("nav-all").classList.toggle("active", mode === "all");
      $("nav-mine").classList.toggle("active", mode === "mine");
      renderPosts();
    }

    $("filter-all").onclick = () => setFilter("all");
    $("filter-mine").onclick = () => setFilter("mine");
    $("nav-all").onclick = () => setFilter("all");
    $("nav-mine").onclick = () => setFilter("mine");
    $("search-input").oninput = (e) => {
      searchTerm = e.target.value.trim().toLowerCase();
      renderPosts();
    };

    $("post-input").oninput = (e) => {
      $("char-count").textContent = bn(e.target.value.length) + "/১২০০ অক্ষর";
    };

    $("composer-card").onsubmit = async (e) => {
      e.preventDefault();
      if (!currentUser) return;
      const text = $("post-input").value.trim();
      showEl("composer-error", false);
      if (!text) {
        $("composer-error").textContent = "পোস্ট করার আগে কিছু লিখুন।";
        showEl("composer-error", true);
        return;
      }
      $("post-btn").disabled = true;
      try {
        await addDoc(collection(db, "posts"), {
          text,
          authorUid: currentUser.uid,
          authorName: currentUser.displayName || currentUser.email?.split("@")[0] || "ব্যবহারকারী",
          authorEmail: currentUser.email || "",
          authorPhoto: currentUser.photoURL || "",
          likesCount: 0,
          likedBy: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        $("post-input").value = "";
        $("char-count").textContent = "০/১২০০ অক্ষর";
      } catch (err) {
        $("composer-error").textContent = friendlyError(err);
        showEl("composer-error", true);
      } finally {
        $("post-btn").disabled = false;
      }
    };

    function createAvatar(photo, name) {
      if (photo) {
        const img = document.createElement("img");
        img.className = "avatar";
        img.src = photo;
        img.alt = name || "Avatar";
        img.referrerPolicy = "no-referrer";
        img.onerror = () => {
          const fallback = document.createElement("div");
          fallback.className = "avatar";
          fallback.textContent = (name || "U").charAt(0).toUpperCase();
          img.replaceWith(fallback);
        };
        return img;
      }
      const div = document.createElement("div");
      div.className = "avatar";
      div.textContent = (name || "U").charAt(0).toUpperCase();
      return div;
    }

    function renderPosts() {
      const mineCount = currentUser
        ? allPosts.filter((p) => p.authorUid === currentUser.uid).length
        : 0;
      $("stat-total").textContent = bn(allPosts.length);
      $("stat-mine").textContent = bn(mineCount);

      const list = $("posts-list");
      list.textContent = "";

      const filtered = allPosts.filter((p) => {
        if (filterMode === "mine" && (!currentUser || p.authorUid !== currentUser.uid)) {
          return false;
        }
        if (searchTerm) {
          const hay = (p.text + " " + p.authorName + " " + p.authorEmail).toLowerCase();
          if (!hay.includes(searchTerm)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "card empty";
        empty.textContent = filterMode === "mine"
          ? "আপনি এখনো কোনো পোস্ট করেননি।"
          : "এখনো কোনো পোস্ট নেই। প্রথম পোস্টটি আপনিই লিখুন!";
        list.appendChild(empty);
        return;
      }

      for (const post of filtered) {
        const card = document.createElement("article");
        card.className = "card";

        const head = document.createElement("div");
        head.className = "post-head";

        const author = document.createElement("div");
        author.className = "post-author";
        author.appendChild(createAvatar(post.authorPhoto, post.authorName));

        const info = document.createElement("div");
        const nameEl = document.createElement("div");
        nameEl.className = "post-author-name";
        nameEl.textContent = post.authorName || "ব্যবহারকারী";
        const metaEl = document.createElement("div");
        metaEl.className = "post-meta";
        metaEl.textContent = [post.authorEmail, relativeTime(post.createdAt)].filter(Boolean).join(" · ");
        info.append(nameEl, metaEl);
        author.appendChild(info);
        head.appendChild(author);

        const isOwner = currentUser && currentUser.uid === post.authorUid;
        if (isOwner && editingId !== post.id) {
          const actions = document.createElement("div");
          actions.className = "post-actions";

          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "btn btn-ghost";
          editBtn.textContent = "এডিট";
          editBtn.onclick = () => { editingId = post.id; renderPosts(); };

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn btn-ghost";
          delBtn.textContent = "ডিলিট";
          delBtn.onclick = async () => {
            if (delBtn.dataset.confirm !== "1") {
              delBtn.dataset.confirm = "1";
              delBtn.className = "btn btn-danger";
              delBtn.textContent = "নিশ্চিত?";
              return;
            }
            try { await deleteDoc(doc(db, "posts", post.id)); }
            catch (err) {
              $("feed-error").textContent = friendlyError(err);
              showEl("feed-error", true);
            }
          };

          actions.append(editBtn, delBtn);
          head.appendChild(actions);
        }

        card.appendChild(head);

        if (editingId === post.id) {
          const wrap = document.createElement("div");
          wrap.style.marginTop = "12px";
          const ta = document.createElement("textarea");
          ta.rows = 3;
          ta.maxLength = 1200;
          ta.value = post.text;
          const bar = document.createElement("div");
          bar.style.cssText = "display:flex;justify-content:flex-end;gap:8px;margin-top:8px;";
          const cancel = document.createElement("button");
          cancel.type = "button";
          cancel.className = "btn btn-ghost";
          cancel.textContent = "বাতিল";
          cancel.onclick = () => { editingId = null; renderPosts(); };
          const save = document.createElement("button");
          save.type = "button";
          save.className = "btn btn-primary";
          save.textContent = "সংরক্ষণ";
          save.onclick = async () => {
            const val = ta.value.trim();
            if (!val) return;
            await updateDoc(doc(db, "posts", post.id), { text: val, updatedAt: serverTimestamp() });
            editingId = null;
          };
          bar.append(cancel, save);
          wrap.append(ta, bar);
          card.appendChild(wrap);
        } else {
          const body = document.createElement("p");
          body.className = "post-text";
          body.textContent = post.text;
          card.appendChild(body);
        }

        const footer = document.createElement("div");
        footer.className = "post-footer";

        const liked = currentUser && Array.isArray(post.likedBy) && post.likedBy.includes(currentUser.uid);
        const count = Math.max(0, post.likesCount || (post.likedBy?.length || 0));
        const likeBtn = document.createElement("button");
        likeBtn.type = "button";
        likeBtn.className = "btn btn-ghost" + (liked ? " liked" : "");
        likeBtn.textContent = count > 0 ? "পছন্দ · " + bn(count) : "পছন্দ";
        likeBtn.onclick = async () => {
          if (!currentUser) { $("auth-email").focus(); return; }
          try {
            await updateDoc(doc(db, "posts", post.id), {
              likedBy: liked ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid),
              likesCount: increment(liked ? -1 : 1),
            });
          } catch (err) {
            $("feed-error").textContent = friendlyError(err);
            showEl("feed-error", true);
          }
        };

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "btn btn-ghost";
        copyBtn.textContent = "কপি";
        copyBtn.onclick = async () => {
          await navigator.clipboard.writeText(post.text);
          copyBtn.textContent = "কপি হয়েছে";
          setTimeout(() => { copyBtn.textContent = "কপি"; }, 1600);
        };

        footer.append(likeBtn, copyBtn);
        card.appendChild(footer);
        list.appendChild(card);
      }
    }

    onAuthStateChanged(auth, (user) => {
      currentUser = user;
      showEl("auth-card", !user);
      showEl("profile-card", !!user);
      showEl("composer-card", !!user);
      showEl("login-prompt", !user);
      $("header-auth-btn").textContent = user ? "লগআউট" : "লগইন";
      $("header-auth-btn").className = user ? "btn btn-outline" : "btn btn-primary";

      if (user) {
        const displayName = user.displayName || user.email?.split("@")[0] || "ব্যবহারকারী";
        $("profile-name").textContent = displayName;
        $("profile-email").textContent = user.email || "";
        const avatarSlot = $("profile-avatar");
        avatarSlot.replaceWith(createAvatar(user.photoURL, displayName));
        document.querySelector("#profile-card .avatar").id = "profile-avatar";
      }
      renderPosts();
    });

    const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(50));
    onSnapshot(
      postsQuery,
      (snapshot) => {
        showEl("feed-error", false);
        allPosts = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        renderPosts();
      },
      (err) => {
        $("feed-error").textContent = friendlyError(err);
        showEl("feed-error", true);
      }
    );
  </script>
</body>
</html>
`;
