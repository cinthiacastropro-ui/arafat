import { useState } from 'react';
import {
  doc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase';
import type { PostItem } from '../types';
import {
  formatRelativeBengaliTime,
  getFriendlyFirebaseError,
  toBengaliDigits,
} from '../utils/errorMessages';
import {
  Heart,
  Pencil,
  Trash2,
  Check,
  Copy,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface PostCardProps {
  post: PostItem;
  currentUser: User | null;
  onRequireLogin: () => void;
}

export function PostCard({ post, currentUser, onRequireLogin }: PostCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.text);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = Boolean(currentUser && currentUser.uid === post.authorUid);
  const hasLiked = Boolean(
    currentUser && Array.isArray(post.likedBy) && post.likedBy.includes(currentUser.uid)
  );
  const initial = (post.authorName || post.authorEmail || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();
  const displayTime = formatRelativeBengaliTime(
    post.createdAt ? post.createdAt.toDate() : null
  );
  const likesCount = Math.max(0, post.likesCount || (post.likedBy?.length ?? 0));

  const handleLike = async () => {
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    if (likeBusy) return;
    setError(null);
    setLikeBusy(true);
    try {
      const ref = doc(db, 'posts', post.id);
      if (hasLiked) {
        await updateDoc(ref, {
          likedBy: arrayRemove(currentUser.uid),
          likesCount: increment(-1),
        });
      } else {
        await updateDoc(ref, {
          likedBy: arrayUnion(currentUser.uid),
          likesCount: increment(1),
        });
      }
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setLikeBusy(false);
    }
  };

  const handleSaveEdit = async () => {
    const clean = draft.trim();
    if (!clean) {
      setError('পোস্ট খালি রাখা যাবে না।');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        text: clean.slice(0, 1200),
        updatedAt: serverTimestamp(),
      });
      setEditing(false);
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteDoc(doc(db, 'posts', post.id));
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(post.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="kotha-enter bg-surface border border-line rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {post.authorPhoto && !imgFailed ? (
            <img
              src={post.authorPhoto}
              alt={post.authorName || 'Author avatar'}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-line bg-surface-muted"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-full shrink-0 bg-accent-soft text-accent font-semibold text-sm flex items-center justify-center border border-line"
            >
              {initial}
            </div>
          )}

          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink truncate">
              {post.authorName || 'ব্যবহারকারী'}
            </p>
            <p className="text-xs text-ink-subtle flex items-center gap-1.5 min-w-0">
              {post.authorEmail && (
                <>
                  <span className="truncate max-w-[190px] sm:max-w-[260px]">
                    {post.authorEmail}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="whitespace-nowrap shrink-0">{displayTime}</span>
            </p>
          </div>
        </div>

        {isOwner && !editing && (
          <div className="flex items-center gap-1 shrink-0">
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="px-2.5 py-1.5 rounded-lg bg-danger text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  {busy ? 'মুছছে…' : 'মুছে ফেলুন'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1.5 rounded-lg text-ink-muted hover:bg-surface-muted text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  বাতিল
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(post.text);
                    setEditing(true);
                    setError(null);
                  }}
                  aria-label="পোস্ট এডিট করুন"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="পোস্ট ডিলিট করুন"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-subtle hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {editing ? (
        <div className="mt-4 space-y-3">
          <textarea
            rows={3}
            maxLength={1200}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-xl border border-line bg-canvas p-3 text-[15px] leading-relaxed text-ink focus:bg-surface focus:border-accent focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm text-ink-muted hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>বাতিল</span>
            </button>
            <button
              type="button"
              disabled={busy || !draft.trim()}
              onClick={handleSaveEdit}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>সংরক্ষণ করুন</span>
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-[15.5px] leading-[1.7] text-ink whitespace-pre-wrap break-words">
          {post.text}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 p-2.5 rounded-xl bg-danger-soft text-danger text-xs"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleLike}
          disabled={likeBusy}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-2 rounded-lg text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums ${
            hasLiked
              ? 'text-accent bg-accent-soft font-medium'
              : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
          }`}
        >
          <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
          <span>পছন্দ</span>
          {likesCount > 0 && <span>· {toBengaliDigits(likesCount)}</span>}
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -mr-2 rounded-lg text-xs text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-accent" />
              <span className="text-accent">কপি হয়েছে</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>কপি</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
