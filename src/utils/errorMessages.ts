export function getFriendlyFirebaseError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const message =
    error instanceof Error ? error.message : String(error ?? '');

  switch (code) {
    case 'auth/invalid-email':
      return 'সঠিক ইমেইল ঠিকানা লিখুন।';
    case 'auth/user-disabled':
      return 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।';
    case 'auth/email-already-in-use':
      return 'এই ইমেইল দিয়ে আগেই একটি অ্যাকাউন্ট খোলা আছে। লগইন করার চেষ্টা করুন।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
    case 'auth/popup-closed-by-user':
      return 'গুগল লগইন পপ-আপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
    case 'auth/popup-blocked':
      return 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' && window.location?.hostname
          ? window.location.hostname
          : 'cinthiacastropro-ui.github.io';
      return `এই ডোমেইনটি (${host}) Firebase Console → Authentication → Settings → Authorized domains-এ যোগ করুন (https:// বা /path ছাড়া)।`;
    }
    case 'auth/operation-not-allowed':
      return 'Firebase Console → Authentication → Sign-in method থেকে এই লগইন পদ্ধতিটি চালু (Enable) করুন।';
    case 'auth/too-many-requests':
      return 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
    case 'auth/network-request-failed':
      return 'ইন্টারনেট সংযোগে সমস্যা হচ্ছে। সংযোগ পরীক্ষা করুন।';
    case 'permission-denied':
      return 'Firestore Security Rules থেকে অনুমতি পাওয়া যায়নি। উপরের "HTML কোড" বা সেটআপ গাইডে প্রস্তাবিত rules দেখুন।';
    case 'failed-precondition':
      return 'Firestore ডাটাবেজ বা ইনডেক্স প্রস্তুত নয়। Firebase Console পরীক্ষা করুন।';
    case 'resource-exhausted':
      return 'Firestore-এর দৈনিক কোটা শেষ হয়েছে। আগামীকাল আবার রিসেট হবে।';
    default:
      if (message.includes('permission-denied') || message.includes('Missing or insufficient permissions')) {
        return 'Firestore Security Rules থেকে অনুমতি পাওয়া যায়নি। সেটআপ গাইডে দেওয়া rules Firebase Console-এ যুক্ত করুন।';
      }
      return message ? `সমস্যা হয়েছে: ${message}` : 'কোনো একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।';
  }
}

export function formatRelativeBengaliTime(date: Date | null): string {
  if (!date) return 'এইমাত্র';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 45) return 'এইমাত্র';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toBengaliDigits(diffMin)} মিনিট আগে`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toBengaliDigits(diffHour)} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${toBengaliDigits(diffDay)} দিন আগে`;

  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function toBengaliDigits(num: number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}
