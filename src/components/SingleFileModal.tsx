import { useState, useEffect } from 'react';
import {
  FIRESTORE_RULES_SNIPPET,
  SINGLE_FILE_HTML,
} from '../utils/singleFileTemplate';
import { X, Copy, Check, Download } from 'lucide-react';

interface SingleFileModalProps {
  open: boolean;
  initialTab?: 'html' | 'rules';
  onClose: () => void;
}

export function SingleFileModal({
  open,
  initialTab = 'html',
  onClose,
}: SingleFileModalProps) {
  const [tab, setTab] = useState<'html' | 'rules'>(initialTab);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTab(initialTab);
    setCopied(false);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeContent = tab === 'html' ? SINGLE_FILE_HTML : FIRESTORE_RULES_SNIPPET;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([SINGLE_FILE_HTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyDomain = async () => {
    try {
      await navigator.clipboard.writeText('cinthiacastropro-ui.github.io');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-surface border border-line rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 id="modal-title" className="font-serif text-xl font-semibold text-ink">
              সিঙ্গেল-ফাইল HTML কোড ও Firebase সেটআপ
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              একটি মাত্র <code className="font-mono">.html</code> ফাইল হিসেবে সেভ করে যেকোনো ব্রাউজার বা হোস্টিংয়ে চালানো যাবে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs & Actions */}
        <div className="px-6 py-3 bg-canvas border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTab('html');
                setCopied(false);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'html'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              index.html (একক ফাইল)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('rules');
                setCopied(false);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'rules'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Firestore Rules ও গাইড
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-line bg-surface text-ink text-sm font-medium hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-accent" />
                  <span className="text-accent">কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>কপি করুন</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>HTML ডাউনলোড</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-6 space-y-5 bg-surface">
          {tab === 'rules' && (
            <div className="space-y-3 text-sm text-ink-muted">
              <p className="font-semibold text-ink">
                GitHub Pages (<span className="font-mono text-xs">arafat</span>) ও Firebase Console (<span className="font-mono text-xs">arafat-a9c56</span>) সেটআপ:
              </p>
              <ol className="list-decimal pl-5 space-y-2 leading-relaxed">
                <li>
                  এই মডালের <strong className="text-ink">HTML ডাউনলোড</strong> বাটন থেকে পাওয়া <code className="font-mono text-xs bg-surface-muted px-1.5 py-0.5 rounded">index.html</code> ফাইলটি আপনার GitHub রিপোজিটরি <code className="font-mono text-xs bg-surface-muted px-1.5 py-0.5 rounded">arafat</code>-এর রুট ফোল্ডারে আপলোড করুন (সরাসরি <code className="font-mono text-xs">src/main.tsx</code> সহ React ফোল্ডার আপলোড করলে সাদা পেজ দেখাবে)।
                </li>
                <li>
                  <strong className="text-ink">Authentication → Sign-in method</strong> থেকে <strong>Google</strong> এবং <strong>Email/Password</strong> চালু (Enable) করুন।
                </li>
                <li className="space-y-1.5">
                  <div>
                    <strong className="text-ink">Authentication → Settings → Authorized domains</strong>-এ শুধু নিচের ডোমেইনটি যোগ করুন (<code className="font-mono text-xs">https://</code> বা <code className="font-mono text-xs">/arafat/</code> ছাড়া):
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-canvas border border-line">
                    <code className="font-mono text-xs text-ink">cinthiacastropro-ui.github.io</code>
                    <button
                      type="button"
                      onClick={handleCopyDomain}
                      className="text-xs font-medium text-accent hover:underline cursor-pointer whitespace-nowrap"
                    >
                      কপি
                    </button>
                  </div>
                </li>
                <li>
                  <strong className="text-ink">Firestore Database → Rules</strong>-এ নিচের সিকিউরিটি রুলস পেস্ট করে Publish করুন (পাবলিক পোস্ট শেয়ার করার আগে রুলস ভালোভাবে রিভিউ করে নিন)।
                </li>
              </ol>
            </div>
          )}

          <pre className="p-4 rounded-xl bg-[#181816] text-[#f2f0ea] font-mono text-xs leading-relaxed overflow-x-auto select-all">
            <code>{activeContent}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
