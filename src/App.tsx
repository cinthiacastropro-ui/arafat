import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type { FeedFilter, PostItem } from './types';
import {
  getFriendlyFirebaseError,
  toBengaliDigits,
} from './utils/errorMessages';
import { AuthPanel } from './components/AuthPanel';
import { PostComposer } from './components/PostComposer';
import { PostCard } from './components/PostCard';
import { SingleFileModal } from './components/SingleFileModal';
import {
  AlertCircle,
  Code2,
  Loader2,
  LogOut,
  Search,
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [filter, setFilter] = useState<FeedFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'html' | 'rules'>('html');

  const authSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAvatarFailed(false);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Re-subscribe when auth state changes so auth-gated Firestore rules load smoothly after login
  const userUid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady) return;

    setLoadingPosts(true);
    setFeedError(null);

    const postsQuery = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      postsQuery,
      (snapshot) => {
        const items: PostItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            text: typeof data.text === 'string' ? data.text : '',
            authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
            authorName:
              typeof data.authorName === 'string'
                ? data.authorName
                : 'ব্যবহারকারী',
            authorEmail:
              typeof data.authorEmail === 'string' ? data.authorEmail : '',
            authorPhoto:
              typeof data.authorPhoto === 'string' ? data.authorPhoto : '',
            likesCount:
              typeof data.likesCount === 'number' ? data.likesCount : 0,
            likedBy: Array.isArray(data.likedBy) ? data.likedBy : [],
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          };
        });
        setPosts(items);
        setLoadingPosts(false);
        setFeedError(null);
      },
      (err) => {
        setFeedError(getFriendlyFirebaseError(err));
        setLoadingPosts(false);
      }
    );

    return unsubscribe;
  }, [authReady, userUid]);

  const myPostsCount = useMemo(() => {
    if (!user) return 0;
    return posts.filter((p) => p.authorUid === user.uid).length;
  }, [posts, user]);

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return posts.filter((p) => {
      if (filter === 'mine') {
        if (!user || p.authorUid !== user.uid) return false;
      }
      if (q) {
        const haystack =
          `${p.text} ${p.authorName} ${p.authorEmail}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [posts, filter, searchTerm, user]);

  const focusLogin = () => {
    authSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    const emailInput = document.getElementById('auth-email');
    if (emailInput) {
      setTimeout(() => emailInput.focus(), 200);
    }
  };

  const openModal = (tab: 'html' | 'rules') => {
    setModalTab(tab);
    setModalOpen(true);
  };

  const handleLogout = async () => {
    await signOut(auth);
    if (filter === 'mine') setFilter('all');
  };

  const displayName =
    user?.displayName?.trim() ||
    user?.email?.split('@')[0] ||
    'ব্যবহারকারী';
  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-canvas/92 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-2xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            কথা
          </a>

          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'text-ink border-accent'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              সব পোস্ট
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  focusLogin();
                  return;
                }
                setFilter('mine');
              }}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'mine'
                  ? 'text-ink border-accent'
                  : 'border-transparent hover:text-ink'
              }`}
            >
              আমার পোস্ট
            </button>
            <button
              type="button"
              onClick={() => openModal('rules')}
              className="py-1 border-b-2 border-transparent hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              সেটআপ গাইড
            </button>
          </nav>

          <button
            type="button"
            onClick={() => openModal('html')}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Code2 className="w-4 h-4" />
            <span>HTML কোড</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="top"
        className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 py-8 lg:py-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8 lg:gap-10 items-start">
          {/* Left Sticky Column: Editorial Intro + Auth / Profile */}
          <aside className="lg:sticky lg:top-24 space-y-6">
            <div className="space-y-2.5">
              <h1 className="font-serif text-[clamp(1.85rem,2.6vw,2.4rem)] font-bold leading-[1.22] tracking-tight text-ink">
                নিজের ভাবনা সহজে লিখুন, সবার সাথে ভাগ করুন
              </h1>
              <p className="text-[15px] leading-relaxed text-ink-muted">
                গুগল অথবা ইমেইল-পাসওয়ার্ড দিয়ে লগইন করে সরাসরি ক্লাউড ফায়ারস্টোরে পোস্ট লিখুন। চাইলে একক ফাইলে সম্পূর্ণ HTML কোডও নিতে পারবেন।
              </p>
            </div>

            <div ref={authSectionRef}>
              {!authReady ? (
                <div className="bg-surface border border-line rounded-2xl p-8 flex items-center justify-center gap-2.5 text-sm text-ink-muted">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>লোড হচ্ছে…</span>
                </div>
              ) : user ? (
                <section
                  aria-label="ব্যবহারকারী প্রোফাইল"
                  className="bg-surface border border-line rounded-2xl p-6"
                >
                  <div className="flex items-center gap-3.5">
                    {user.photoURL && !avatarFailed ? (
                      <img
                        src={user.photoURL}
                        alt={displayName}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="w-12 h-12 rounded-full object-cover shrink-0 border border-line bg-surface-muted"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="w-12 h-12 rounded-full shrink-0 bg-accent-soft text-accent font-semibold text-base flex items-center justify-center border border-line"
                      >
                        {userInitial}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-ink truncate">
                        {displayName}
                      </h2>
                      <p className="text-xs text-ink-subtle truncate">
                        {user.email || 'ইমেইল অ্যাকাউন্ট'}
                      </p>
                    </div>
                  </div>

                  <div className="my-5 py-4 border-y border-line grid grid-cols-2 gap-4 tabular-nums">
                    <div>
                      <p className="text-xs text-ink-subtle">মোট পোস্ট</p>
                      <p className="mt-0.5 text-2xl font-bold text-ink">
                        {toBengaliDigits(posts.length)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-subtle">আমার পোস্ট</p>
                      <p className="mt-0.5 text-2xl font-bold text-ink">
                        {toBengaliDigits(myPostsCount)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-line bg-surface text-ink text-sm font-medium hover:bg-surface-muted transition-colors duration-150 cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4 text-ink-muted" />
                    <span>লগআউট করুন</span>
                  </button>
                </section>
              ) : (
                <AuthPanel />
              )}
            </div>
          </aside>

          {/* Right Main Stream: Composer + Filter Toolbar + Live Firestore Feed */}
          <section aria-label="পোস্ট ফিড" className="min-w-0 space-y-5">
            {user ? (
              <PostComposer user={user} />
            ) : (
              <div className="bg-surface border border-line rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[15px] text-ink-muted">
                  নতুন পোস্ট লিখতে গুগল অথবা ইমেইল-পাসওয়ার্ড দিয়ে লগইন করুন।
                </p>
                <button
                  type="button"
                  onClick={focusLogin}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-line bg-canvas text-ink text-sm font-medium hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  লগইন করুন
                </button>
              </div>
            )}

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div
                role="tablist"
                aria-label="পোস্ট ফিল্টার"
                className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl self-start"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  onClick={() => setFilter('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    filter === 'all'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  সব পোস্ট · {toBengaliDigits(posts.length)}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'mine'}
                  onClick={() => {
                    if (!user) {
                      focusLogin();
                      return;
                    }
                    setFilter('mine');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    filter === 'mine'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  আমার পোস্ট · {toBengaliDigits(myPostsCount)}
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  aria-hidden="true"
                  className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="পোস্ট বা নাম খুঁজুন…"
                  aria-label="পোস্ট খুঁজুন"
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Feed Error */}
            {feedError && (
              <div
                role="alert"
                className="bg-danger-soft text-danger rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-2.5 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{feedError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => openModal('rules')}
                  className="px-3.5 py-2 rounded-xl bg-surface text-danger border border-danger/25 text-xs font-semibold hover:bg-canvas transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Rules দেখুন
                </button>
              </div>
            )}

            {/* Feed List */}
            {loadingPosts ? (
              <div className="bg-surface border border-line rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-sm text-ink-muted">
                <Loader2 className="w-5 h-5 animate-spin text-accent" />
                <span>পোস্ট লোড হচ্ছে…</span>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="bg-surface border border-line rounded-2xl p-12 text-center space-y-2">
                <p className="font-serif text-lg font-medium text-ink">
                  {filter === 'mine'
                    ? 'আপনি এখনো কোনো পোস্ট লেখেননি'
                    : searchTerm.trim()
                      ? 'কোনো মিল পাওয়া যায়নি'
                      : 'এখনো কোনো পোস্ট নেই'}
                </p>
                <p className="text-sm text-ink-muted">
                  {filter === 'mine'
                    ? 'উপরের বক্সে আপনার প্রথম পোস্ট লিখে শেয়ার করুন।'
                    : searchTerm.trim()
                      ? 'অন্য কোনো শব্দ দিয়ে খুঁজে দেখুন।'
                      : 'লগইন করে প্রথম পোস্টটি আপনিই শুরু করুন।'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUser={user}
                    onRequireLogin={focusLogin}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-line py-6 mt-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-subtle">
          <p>কথা — Firebase Authentication ও Cloud Firestore ভিত্তিক পোস্ট বোর্ড</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => openModal('html')}
              className="hover:text-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              একক HTML ফাইল
            </button>
            <button
              type="button"
              onClick={() => openModal('rules')}
              className="hover:text-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              Firestore Rules
            </button>
          </div>
        </div>
      </footer>

      <SingleFileModal
        open={modalOpen}
        initialTab={modalTab}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
