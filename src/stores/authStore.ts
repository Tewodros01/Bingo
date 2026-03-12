import { create } from "zustand";
import { persist } from "zustand/middleware";
import { type User } from "../types/game";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (username: string) => void;
  logout: () => void;
  updateUserStats: (won: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,

      login: (username: string) => {
        set({ isLoading: true });

        // Check if user already exists
        const existingUsers = JSON.parse(
          localStorage.getItem("bingo-users") || "[]",
        );
        const existingUser = existingUsers.find(
          (u: User) => u.username === username,
        );

        if (existingUser) {
          set({ user: existingUser, isLoading: false });
        } else {
          const newUser: User = {
            id: crypto.randomUUID(),
            username,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
            gamesPlayed: 0,
            gamesWon: 0,
            joinedAt: new Date().toISOString(),
          };

          // Save to users list
          existingUsers.push(newUser);
          localStorage.setItem("bingo-users", JSON.stringify(existingUsers));

          set({ user: newUser, isLoading: false });
        }
      },

      logout: () => {
        set({ user: null });
      },

      updateUserStats: (won: boolean) => {
        const { user } = get();
        if (!user) return;

        const updatedUser = {
          ...user,
          gamesPlayed: user.gamesPlayed + 1,
          gamesWon: won ? user.gamesWon + 1 : user.gamesWon,
        };

        set({ user: updatedUser });

        // Update in users list
        const existingUsers = JSON.parse(
          localStorage.getItem("bingo-users") || "[]",
        );
        const userIndex = existingUsers.findIndex(
          (u: User) => u.id === user.id,
        );
        if (userIndex !== -1) {
          existingUsers[userIndex] = updatedUser;
          localStorage.setItem("bingo-users", JSON.stringify(existingUsers));
        }
      },
    }),
    {
      name: "bingo-auth",
      partialize: (state) => ({ user: state.user }),
    },
  ),
);
