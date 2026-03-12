import { create } from "zustand";
import { devtools, subscribeWithSelector } from "zustand/middleware";
import type {
  ChatMessage,
  GameHistoryEntry,
  GameRoom,
  GameSettings,
  GameState as GameStateType,
  GeneratedCard,
  Player,
  User,
} from "../types/game";
import { generateMultipleCards } from "../utils/cardGenerator";
import { type BingoResult, checkBingo } from "../utils/checkBingo";
import { formatCall, generateRoomCode } from "../utils/gameUtils";

interface GameState {
  // Core Game State
  currentRoom: GameRoom | null;
  drawnNumbers: number[];
  lastCall: string | null;
  countdown: number;
  winners: Player[];
  gameHistory: GameHistoryEntry[];

  // UI State
  availableCards: GeneratedCard[];
  chatMessages: ChatMessage[];
  isGameActive: boolean;
  gameStartTime: number | null;
  gameDuration: number;

  // Player Management State
  currentPlayer: Player | null;
  spectators: User[];

  // Game Flow State
  isHost: boolean;
  canStart: boolean;
  allPlayersReady: boolean;
  gamePhase:
    | "lobby"
    | "card-selection"
    | "waiting-for-players"
    | "playing"
    | "paused"
    | "finished";

  // Auto-game State
  autoCallTimer: number | null;
  countdownTimer: number | null;

  // Statistics
  totalNumbersCalled: number;
  averageCallTime: number;

  // Actions
  createRoom: (name: string, settings: GameSettings, hostUser: User) => void;
  joinRoom: (roomId: string, user: User) => boolean;
  leaveRoom: (userId: string) => void;
  updateRoomSettings: (settings: Partial<GameSettings>) => void;
  addPlayer: (user: User) => void;
  removePlayer: (userId: string) => void;
  updatePlayerStatus: (userId: string, updates: Partial<Player>) => void;
  generateCards: () => void;
  selectCard: (cardId: string, userId: string) => void;
  clearPlayerCards: () => void;
  markReady: (userId: string) => void;
  checkAllPlayersReady: () => void;
  startGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  endGame: () => void;
  resetGame: () => void;
  drawNumber: () => void;
  markCell: (row: number, col: number, userId: string) => void;
  checkForWinners: () => void;
  validateMove: (row: number, col: number, userId: string) => boolean;
  autoMarkNumber: (num: number) => void;
  startAutoCall: () => void;
  stopAutoCall: () => void;
  startCountdown: () => void;
  stopCountdown: () => void;
  sendChatMessage: (message: string, userId: string, username: string) => void;
  addSystemMessage: (message: string) => void;
  addGameMessage: (message: string) => void;
  clearChat: () => void;
  saveGameToHistory: (winner: Player) => void;
  loadGameHistory: () => void;
  clearGameHistory: () => void;
  setCountdown: (value: number) => void;
  updateGameDuration: () => void;
  getPlayerById: (userId: string) => Player | null;
  getRoomStats: () => {
    playersCount: number;
    readyCount: number;
    spectatorCount: number;
  };
  resetAllState: () => void;
  resetGameState: () => void;
}

const initialState = {
  currentRoom: null,
  drawnNumbers: [],
  lastCall: null,
  countdown: 5,
  winners: [],
  gameHistory: [],
  availableCards: [],
  chatMessages: [],
  isGameActive: false,
  gameStartTime: null,
  gameDuration: 0,
  currentPlayer: null,
  spectators: [],
  isHost: false,
  canStart: false,
  allPlayersReady: false,
  gamePhase: "lobby" as const,
  autoCallTimer: null,
  countdownTimer: null,
  totalNumbersCalled: 0,
  averageCallTime: 0,
};

export const useGameStore = create<GameState>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      ...initialState,

      gameHistory: (() => {
        try {
          return JSON.parse(localStorage.getItem("bingo-game-history") || "[]");
        } catch {
          return [];
        }
      })(),

      createRoom: (name: string, settings: GameSettings, hostUser: User) => {
        const roomId = generateRoomCode();

        const newRoom: GameRoom = {
          id: roomId,
          name,
          hostId: hostUser.id,
          players: [],
          spectators: [],
          maxPlayers: settings.maxPlayers || 8,
          gameState: "waiting",
          settings,
          createdAt: new Date().toISOString(),
        };

        const hostPlayer: Player = {
          id: crypto.randomUUID(),
          userId: hostUser.id,
          username: hostUser.username,
          avatar: hostUser.avatar,
          board: [],
          selectedCardId: "",
          bingo: false,
          isReady: false,
        };

        set({
          currentRoom: { ...newRoom, players: [hostPlayer] },
          currentPlayer: hostPlayer,
          isHost: true,
          gamePhase: "card-selection",
          drawnNumbers: [],
          lastCall: null,
          countdown: settings.callInterval,
          winners: [],
          chatMessages: [],
          isGameActive: false,
          gameStartTime: null,
          gameDuration: 0,
          totalNumbersCalled: 0,
        });

        get().generateCards();
        get().addSystemMessage(
          `🎮 Room "${name}" created! Room code: ${roomId}`,
        );
        get().addSystemMessage(`${hostUser.username} is the host`);
      },

      joinRoom: (roomId: string, user: User): boolean => {
        const { currentRoom } = get();

        if (!currentRoom || currentRoom.id !== roomId) {
          get().addSystemMessage(`Room ${roomId} not found`);
          return false;
        }

        if (currentRoom.players.length >= currentRoom.maxPlayers) {
          get().addSystemMessage(
            `Room is full (${currentRoom.maxPlayers} players max)`,
          );
          return false;
        }

        if (currentRoom.players.some((p) => p.userId === user.id)) {
          get().addSystemMessage(`You're already in this room`);
          return true;
        }

        const newPlayer: Player = {
          id: crypto.randomUUID(),
          userId: user.id,
          username: user.username,
          avatar: user.avatar,
          board: [],
          selectedCardId: "",
          bingo: false,
          isReady: false,
        };

        set((state) => ({
          currentRoom: state.currentRoom
            ? {
                ...state.currentRoom,
                players: [...state.currentRoom.players, newPlayer],
              }
            : null,
          currentPlayer: newPlayer,
          isHost: false,
          gamePhase: "card-selection",
        }));

        get().addSystemMessage(`${user.username} joined the game`);
        get().checkAllPlayersReady();
        return true;
      },

      leaveRoom: (userId: string) => {
        const { currentRoom, currentPlayer } = get();
        if (!currentRoom) return;

        const leavingPlayer = currentRoom.players.find(
          (p) => p.userId === userId,
        );
        if (!leavingPlayer) return;

        let newHostId = currentRoom.hostId;
        if (currentRoom.hostId === userId && currentRoom.players.length > 1) {
          const nextHost = currentRoom.players.find((p) => p.userId !== userId);
          if (nextHost) {
            newHostId = nextHost.userId;
            get().addSystemMessage(`${nextHost.username} is now the host`);
          }
        }

        const updatedRoom = {
          ...currentRoom,
          hostId: newHostId,
          players: currentRoom.players.filter((p) => p.userId !== userId),
        };

        if (currentPlayer?.userId === userId) {
          get().resetAllState();
          return;
        }

        set({ currentRoom: updatedRoom });
        get().addSystemMessage(`${leavingPlayer.username} left the game`);
        get().checkAllPlayersReady();

        if (updatedRoom.players.length === 0) {
          get().resetAllState();
        }
      },

      updateRoomSettings: (settings: Partial<GameSettings>) => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        const updatedRoom = {
          ...currentRoom,
          settings: { ...currentRoom.settings, ...settings },
        };

        set({ currentRoom: updatedRoom });
        get().addSystemMessage(`Room settings updated`);
      },

      addPlayer: (user: User) => {
        get().joinRoom(get().currentRoom?.id || "", user);
      },

      removePlayer: (userId: string) => {
        get().leaveRoom(userId);
      },

      updatePlayerStatus: (userId: string, updates: Partial<Player>) => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        const updatedRoom = {
          ...currentRoom,
          players: currentRoom.players.map((player) =>
            player.userId === userId ? { ...player, ...updates } : player,
          ),
        };

        set({ currentRoom: updatedRoom });

        const { currentPlayer } = get();
        if (currentPlayer?.userId === userId) {
          set({ currentPlayer: { ...currentPlayer, ...updates } });
        }
      },

      generateCards: () => {
        const cards = generateMultipleCards(5);
        set({ availableCards: cards });
      },

      selectCard: (cardId: string, userId: string) => {
        const { availableCards } = get();
        const selectedCard = availableCards.find((card) => card.id === cardId);
        if (!selectedCard) return;

        get().updatePlayerStatus(userId, {
          board: selectedCard.board,
          selectedCardId: cardId,
        });

        const player = get().getPlayerById(userId);
        if (player) {
          get().addSystemMessage(`${player.username} selected a bingo card`);
        }

        get().checkAllPlayersReady();
      },

      clearPlayerCards: () => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        const updatedRoom = {
          ...currentRoom,
          players: currentRoom.players.map((player) => ({
            ...player,
            board: [],
            selectedCardId: "",
            bingo: false,
            bingoPattern: undefined,
            winningCells: undefined,
            isReady: false,
          })),
        };

        set({
          currentRoom: updatedRoom,
          gamePhase: "card-selection",
          allPlayersReady: false,
          canStart: false,
        });

        get().generateCards();
      },

      markReady: (userId: string) => {
        const player = get().getPlayerById(userId);
        if (!player || !player.selectedCardId) return;

        get().updatePlayerStatus(userId, { isReady: !player.isReady });

        if (player) {
          const newReadyState = !player.isReady;
          get().addSystemMessage(
            `${newReadyState ? "✅" : "❌"} ${player.username} is ${newReadyState ? "ready" : "not ready"}`,
          );
        }

        get().checkAllPlayersReady();
      },

      checkAllPlayersReady: () => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        const playersWithCards = currentRoom.players.filter(
          (p) => p.selectedCardId,
        );
        const readyPlayers = playersWithCards.filter((p) => p.isReady);
        const allReady =
          playersWithCards.length > 0 &&
          playersWithCards.length === readyPlayers.length;
        const canStart = allReady && playersWithCards.length >= 2;

        set({
          allPlayersReady: allReady,
          canStart: canStart,
          gamePhase: canStart ? "waiting-for-players" : "card-selection",
        });

        if (canStart) {
          get().addSystemMessage(
            `🚀 All players ready! Host can start the game`,
          );
        }
      },

      startGame: () => {
        const { currentRoom, canStart, isHost } = get();
        if (!currentRoom || !canStart || !isHost) return;

        const updatedRoom = {
          ...currentRoom,
          gameState: "playing" as GameStateType,
        };

        set({
          currentRoom: updatedRoom,
          isGameActive: true,
          gameStartTime: Date.now(),
          gamePhase: "playing",
          totalNumbersCalled: 0,
        });

        get().addGameMessage(`🎮 Game started! Good luck everyone!`);
        get().addSystemMessage(
          `Winning patterns: ${currentRoom.settings.winningPatterns.join(", ")}`,
        );

        get().startAutoCall();
      },

      pauseGame: () => {
        const { currentRoom, isHost } = get();
        if (!currentRoom || !isHost) return;

        get().stopAutoCall();

        const updatedRoom = {
          ...currentRoom,
          gameState: "paused" as GameStateType,
        };
        set({
          currentRoom: updatedRoom,
          isGameActive: false,
          gamePhase: "paused",
        });

        get().addGameMessage(`Game paused by host`);
      },

      resumeGame: () => {
        const { currentRoom, isHost } = get();
        if (!currentRoom || !isHost) return;

        const updatedRoom = {
          ...currentRoom,
          gameState: "playing" as GameStateType,
        };
        set({
          currentRoom: updatedRoom,
          isGameActive: true,
          gamePhase: "playing",
        });

        get().addGameMessage(`Game resumed`);
        get().startAutoCall();
      },

      endGame: () => {
        const { currentRoom, winners } = get();
        if (!currentRoom) return;

        get().stopAutoCall();

        const updatedRoom = {
          ...currentRoom,
          gameState: "finished" as GameStateType,
        };
        set({
          currentRoom: updatedRoom,
          isGameActive: false,
          gamePhase: "finished",
        });

        if (winners.length > 0) {
          get().saveGameToHistory(winners[0]);
          get().addGameMessage(
            `Game finished! Winners: ${winners.map((w) => w.username).join(", ")}`,
          );
        } else {
          get().addGameMessage(`Game ended`);
        }
      },

      resetGame: () => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        get().stopAutoCall();

        set({
          drawnNumbers: [],
          lastCall: null,
          countdown: currentRoom.settings.callInterval,
          winners: [],
          isGameActive: false,
          gameStartTime: null,
          gameDuration: 0,
          gamePhase: "card-selection",
          totalNumbersCalled: 0,
          allPlayersReady: false,
          canStart: false,
        });

        get().clearPlayerCards();
        get().addGameMessage(`Game reset by host`);
      },

      drawNumber: () => {
        const { currentRoom, drawnNumbers, gameStartTime } = get();
        if (!currentRoom || drawnNumbers.length >= 75 || !gameStartTime) return;

        let num: number;
        do {
          num = Math.floor(Math.random() * 75) + 1;
        } while (drawnNumbers.includes(num));

        const call = formatCall(num);

        set((state) => ({
          drawnNumbers: [...state.drawnNumbers, num],
          lastCall: call,
          countdown: currentRoom.settings.callInterval,
          totalNumbersCalled: state.totalNumbersCalled + 1,
        }));

        get().addGameMessage(`${call}`);

        if (currentRoom.settings.autoMarkNumbers) {
          get().autoMarkNumber(num);
        }

        get().updateGameDuration();
        setTimeout(() => get().checkForWinners(), 100);
        get().startCountdown();
      },

      autoMarkNumber: (num: number) => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        currentRoom.players.forEach((player) => {
          if (player.board.length === 0) return;

          const newBoard = player.board.map((row) =>
            row.map((cell) =>
              cell.value === num ? { ...cell, marked: true } : cell,
            ),
          );

          const bingoResult: BingoResult = checkBingo(
            newBoard,
            currentRoom.settings.winningPatterns,
          );

          get().updatePlayerStatus(player.userId, {
            board: newBoard,
            bingo: bingoResult.hasBingo,
            bingoPattern: bingoResult.pattern,
            winningCells: bingoResult.winningCells,
          });
        });
      },

      markCell: (row: number, col: number, userId: string) => {
        if (!get().validateMove(row, col, userId)) return;

        const player = get().getPlayerById(userId);
        if (!player) return;

        const newBoard = player.board.map((r, rIndex) =>
          r.map((cell, cIndex) => {
            if (rIndex === row && cIndex === col) {
              return { ...cell, marked: !cell.marked };
            }
            return cell;
          }),
        );

        const { currentRoom } = get();
        if (!currentRoom) return;

        const bingoResult: BingoResult = checkBingo(
          newBoard,
          currentRoom.settings.winningPatterns,
        );

        get().updatePlayerStatus(userId, {
          board: newBoard,
          bingo: bingoResult.hasBingo,
          bingoPattern: bingoResult.pattern,
          winningCells: bingoResult.winningCells,
        });

        setTimeout(() => get().checkForWinners(), 100);
      },

      validateMove: (row: number, col: number, userId: string): boolean => {
        const { currentRoom, drawnNumbers } = get();
        if (!currentRoom || currentRoom.gameState !== "playing") return false;

        const player = get().getPlayerById(userId);
        if (!player || player.board.length === 0) return false;

        const cell = player.board[row]?.[col];
        if (!cell) return false;

        if (cell.value === "FREE") return true;
        return drawnNumbers.includes(cell.value as number);
      },

      checkForWinners: () => {
        const { currentRoom, winners } = get();
        if (!currentRoom) return;

        const newWinners = currentRoom.players.filter(
          (player) => player.bingo && !winners.some((w) => w.id === player.id),
        );

        if (newWinners.length > 0) {
          set({ winners: [...winners, ...newWinners] });

          newWinners.forEach((winner) => {
            const patternName =
              winner.bingoPattern?.replace("-", " ").toUpperCase() || "BINGO";
            get().addGameMessage(`${winner.username} got ${patternName}!`);
          });

          if (!currentRoom.settings.allowMultipleWinners) {
            get().endGame();
          }
        }
      },

      startAutoCall: () => {
        const { currentRoom, isGameActive } = get();
        if (!currentRoom || !isGameActive) return;

        get().stopAutoCall();

        const timer = window.setInterval(() => {
          const state = get();
          if (state.isGameActive && state.drawnNumbers.length < 75) {
            get().drawNumber();
          } else {
            get().stopAutoCall();
          }
        }, currentRoom.settings.callInterval * 1000);

        set({ autoCallTimer: timer });
        get().startCountdown();
      },

      stopAutoCall: () => {
        const { autoCallTimer } = get();
        if (autoCallTimer) {
          window.clearInterval(autoCallTimer);
          set({ autoCallTimer: null });
        }
        get().stopCountdown();
      },

      startCountdown: () => {
        const { currentRoom } = get();
        if (!currentRoom) return;

        get().stopCountdown();

        set({ countdown: currentRoom.settings.callInterval });

        const timer = window.setInterval(() => {
          const { countdown, isGameActive } = get();
          if (!isGameActive) {
            get().stopCountdown();
            return;
          }

          if (countdown > 0) {
            set({ countdown: countdown - 1 });
          } else {
            get().stopCountdown();
          }
        }, 1000);

        set({ countdownTimer: timer });
      },

      stopCountdown: () => {
        const { countdownTimer } = get();
        if (countdownTimer) {
          window.clearInterval(countdownTimer);
          set({ countdownTimer: null });
        }
      },

      sendChatMessage: (message: string, userId: string, username: string) => {
        if (!message.trim()) return;

        const chatMessage: ChatMessage = {
          id: crypto.randomUUID(),
          userId,
          username,
          message: message.trim(),
          timestamp: new Date().toISOString(),
          type: "user",
        };

        set((state) => ({
          chatMessages: [...state.chatMessages, chatMessage],
        }));
      },

      addSystemMessage: (message: string) => {
        const systemMessage: ChatMessage = {
          id: crypto.randomUUID(),
          userId: "system",
          username: "System",
          message,
          timestamp: new Date().toISOString(),
          type: "system",
        };

        set((state) => ({
          chatMessages: [...state.chatMessages, systemMessage],
        }));
      },

      addGameMessage: (message: string) => {
        const gameMessage: ChatMessage = {
          id: crypto.randomUUID(),
          userId: "game",
          username: "Game",
          message,
          timestamp: new Date().toISOString(),
          type: "game",
        };

        set((state) => ({
          chatMessages: [...state.chatMessages, gameMessage],
        }));
      },

      clearChat: () => {
        set({ chatMessages: [] });
      },

      saveGameToHistory: (winner: Player) => {
        const { currentRoom, gameStartTime, gameHistory } = get();
        if (!currentRoom || !gameStartTime) return;

        const duration = Math.floor((Date.now() - gameStartTime) / 1000);

        const historyEntry: GameHistoryEntry = {
          id: crypto.randomUUID(),
          roomName: currentRoom.name,
          winner: winner.username,
          pattern: winner.bingoPattern || "line",
          duration,
          playedAt: new Date().toISOString(),
        };

        const updatedHistory = [historyEntry, ...gameHistory].slice(0, 50);
        set({ gameHistory: updatedHistory });

        localStorage.setItem(
          "bingo-game-history",
          JSON.stringify(updatedHistory),
        );
      },

      loadGameHistory: () => {
        try {
          const history = JSON.parse(
            localStorage.getItem("bingo-game-history") || "[]",
          );
          set({ gameHistory: history });
        } catch (error) {
          console.error("Error loading game history:", error);
          set({ gameHistory: [] });
        }
      },

      clearGameHistory: () => {
        set({ gameHistory: [] });
        localStorage.removeItem("bingo-game-history");
      },

      setCountdown: (value: number) => {
        set({ countdown: value });
      },

      updateGameDuration: () => {
        const { gameStartTime } = get();
        if (gameStartTime) {
          const duration = Math.floor((Date.now() - gameStartTime) / 1000);
          set({ gameDuration: duration });
        }
      },

      getPlayerById: (userId: string): Player | null => {
        const { currentRoom } = get();
        return currentRoom?.players.find((p) => p.userId === userId) || null;
      },

      getRoomStats: () => {
        const { currentRoom } = get();
        if (!currentRoom)
          return { playersCount: 0, readyCount: 0, spectatorCount: 0 };

        const playersCount = currentRoom.players.length;
        const readyCount = currentRoom.players.filter((p) => p.isReady).length;
        const spectatorCount = currentRoom.spectators.length;

        return { playersCount, readyCount, spectatorCount };
      },

      resetAllState: () => {
        get().stopAutoCall();
        set({
          ...initialState,
          gameHistory: get().gameHistory,
        });
      },

      resetGameState: () => {
        get().stopAutoCall();
        const { currentRoom } = get();

        set({
          drawnNumbers: [],
          lastCall: null,
          countdown: currentRoom?.settings.callInterval || 5,
          winners: [],
          isGameActive: false,
          gameStartTime: null,
          gameDuration: 0,
          totalNumbersCalled: 0,
          gamePhase: "card-selection",
          allPlayersReady: false,
          canStart: false,
        });
      },
    })),
    {
      name: "bingo-game-store",
    },
  ),
);

// Auto-save current room to localStorage
useGameStore.subscribe(
  (state) => state.currentRoom,
  (currentRoom) => {
    if (currentRoom) {
      localStorage.setItem("current-bingo-room", JSON.stringify(currentRoom));
    } else {
      localStorage.removeItem("current-bingo-room");
    }
  },
);

// Auto-update game duration every second when game is active
useGameStore.subscribe(
  (state) => state.isGameActive,
  (isGameActive) => {
    if (isGameActive) {
      const interval = window.setInterval(() => {
        const state = useGameStore.getState();
        if (state.isGameActive) {
          state.updateGameDuration();
        } else {
          window.clearInterval(interval);
        }
      }, 1000);
    }
  },
);

// Cleanup timers on page unload
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    const { stopAutoCall } = useGameStore.getState();
    stopAutoCall();
  });
}
