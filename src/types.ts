import type { Timestamp } from 'firebase/firestore';

export interface PostItem {
  id: string;
  text: string;
  authorUid: string;
  authorName: string;
  authorEmail: string;
  authorPhoto: string;
  likesCount: number;
  likedBy: string[];
  createdAt: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type FeedFilter = 'all' | 'mine';

export type AuthTab = 'login' | 'signup' | 'reset';
