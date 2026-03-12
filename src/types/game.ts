export type Cell = {
  value: number | "FREE";
  marked: boolean;
};

export type Board = Cell[][];

export type BingoPattern =
  | "line"
  | "full-house"
  | "four-corners"
  | "x-pattern"
  | "t-pattern"
  | "l-pattern"
  | "plus-pattern" // Added
  | "diamond-pattern" // Added
  | "outer-edge" // Added
  | "inner-square"; // Added

export type User = {
  id: string;
  username: string;
  avatar: string;
  gamesPlayed: number;
  gamesWon: number;
  joinedAt: string;
};

export type Player = {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  board: Board;
  selectedCardId: string;
  bingo: boolean;
  bingoPattern?: BingoPattern;
  winningCells?: { row: number; col: number }[];
  isReady: boolean;
};

export type GameRoom = {
  id: string;
  name: string;
  hostId: string;
  players: Player[];
  spectators: User[];
  maxPlayers: number;
  gameState: GameState;
  settings: GameSettings;
  createdAt: string;
};

export type GameState =
  | "waiting"
  | "card-selection"
  | "ready-check"
  | "playing"
  | "paused"
  | "finished";

export type GameSettings = {
  callInterval: number;
  winningPatterns: BingoPattern[];
  allowMultipleWinners: boolean;
  autoMarkNumbers: boolean;
  soundEnabled: boolean;
  maxPlayers: number;
};

export type GameData = {
  currentRoom: GameRoom | null;
  drawnNumbers: number[];
  lastCall: string | null;
  countdown: number;
  winners: Player[];
  gameHistory: GameHistoryEntry[];
};

export type GameHistoryEntry = {
  id: string;
  roomName: string;
  winner: string;
  pattern: BingoPattern;
  duration: number;
  playedAt: string;
};

export type ChatMessage = {
  id: string;
  userId: string;
  username: string;
  message: string;
  timestamp: string;
  type: "user" | "system" | "game";
};

export type GeneratedCard = {
  id: string;
  board: Board;
  preview: number[]; // First row for quick preview
};
