export interface ScoreEntry {
  id?: string;
  name: string;
  wpm: number;
  accuracy: number;
  createdAt: number;
}

export interface RoomPlayer {
  id: string;
  name: string;
  progress: number; // percentage typed (0 to 100)
  wpm: number;
  accuracy: number;
  completed: boolean;
  joinedAt: number;
}

export interface MultiplayerRoom {
  id: string;
  phrase: string;
  status: 'waiting' | 'playing' | 'completed';
  createdAt: number;
  players: Record<string, RoomPlayer>;
}
