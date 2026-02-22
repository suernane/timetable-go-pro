export interface User {
  id: number;
  username: string;
  settings: {
    darkMode: boolean;
    themeColor: string;
  };
}

export interface TimetableSlot {
  id?: number;
  userId: number;
  title: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  dayOfWeek: number; // 0-6
  date?: string;     // YYYY-MM-DD
  type: 'immovable' | 'moveable';
  color: string;
  category: string;
  username?: string; // For shared slots
}

export interface AppSettings {
  darkMode: boolean;
  themeColor: string;
  blockSize: 'small' | 'medium' | 'large';
}
