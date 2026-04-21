export interface User {
  username: string;
  points: number;
  streak: number;
  lastEntryDate: string;
  approvedCaregivers: string[];
  birthday?: string;
  lastBirthdayBonusYear?: number;
  createdAt: number;
}

export interface Incident {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  situation: string;
  intensity: number; // 0-10
  location: string;
  activity: string;
  duration: number; // in minutes
  createdAt: number;
}

export interface Note {
  id: string;
  userId: string;
  date: string;
  content: string;
  image?: string; // Legacy
  images?: string[]; // Multiple photos
  isShared: boolean;
  pointsOffered?: number;
  readBy?: string[];
  createdAt: number;
}

export interface Goal {
  id: string;
  patientId: string;
  caregiverId: string;
  title: string;
  pointsReward: number;
  status: 'pending' | 'completed' | 'approved' | 'rejected';
  createdAt: number;
}

export interface PointTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  createdAt: number;
}
