import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase';
import { getFriendlyFirebaseError, toBengaliDigits } from '../utils/errorMessages';
import { AlertCircle, Loader2, Send } from 'lucide-react';

const MAX_POST_LENGTH = 1200;

interface PostComposerProps {
  user: User;
}

export function PostComposer({ user }: PostComposerProps) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = text.trim();
  const remaining = MAX_POST_LENGTH - text.length;

  const submitPost = async () => {
    setError(null);
    if (!trimmed) {
      setError('পোস্ট করার আগে কিছু লিখুন।');
      return;
    }
    if (trimmed.length > MAX_POST_LENGTH) {
      setError(`পোস্ট সর্বোচ্চ ${toBengaliDigits(MAX_POST_LENGTH)} অক্ষরের হতে পারে।`);
      return;
    }

    setSubmitting(true);
    try {
      const displayName =
        user.displayName?.trim() ||
        user.email?.split('@')[0] ||
        'ব্যবহারকারী';

      await addDoc(collection(db, 'posts'), {
        text: trimmed,
        authorUid: user.uid,
        authorName: displayName,
        authorEmail: user.email || '',
        authorPhoto: user.photoURL || '',
        likesCount: 0,
        likedBy: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setText('');
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPost();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!submitting && trimmed) {
        void submitPost();
      }
    }
  };

  const authorInitial = (user.displayName || user.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface border border-line rounded-2xl p-5 sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || user.email || 'User avatar'}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover shrink-0 border border-line bg-surface-muted"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-full shrink-0 bg-accent-soft text-accent font-semibold text-sm flex items-center justify-center border border-line"
          >
            {authorInitial}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <label htmlFor="post-textarea" className="sr-only">
            নতুন পোস্ট লিখুন
          </label>
          <textarea
            id="post-textarea"
            rows={3}
            maxLength={MAX_POST_LENGTH}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="আজ আপনার মনে কী চলছে? বাংলা বা ইংরেজিতে লিখে সবার সাথে শেয়ার করুন…"
            className="w-full resize-y min-h-[96px] max-h-[320px] bg-transparent text-ink text-[15px] leading-relaxed placeholder:text-ink-subtle focus:outline-none"
          />

          {error && (
            <div
              role="alert"
              className="mt-2 flex items-start gap-2 p-2.5 rounded-xl bg-danger-soft text-danger text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-line flex items-center justify-between gap-4">
            <div className="text-xs text-ink-subtle tabular-nums whitespace-nowrap">
              {user.email ? (
                <span className="hidden sm:inline">{user.email} · </span>
              ) : null}
              <span className={remaining < 100 ? 'text-danger font-medium' : ''}>
                {toBengaliDigits(text.length)}/{toBengaliDigits(MAX_POST_LENGTH)} অক্ষর
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || !trimmed}
              className="min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{submitting ? 'পোস্ট হচ্ছে…' : 'পোস্ট করুন'}</span>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
