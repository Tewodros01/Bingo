import React, { useState } from "react";
import { FaGamepad, FaRandom, FaUser } from "react-icons/fa";
import { GiLion } from "react-icons/gi";
import { useAuthStore } from "../stores/authStore";

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setIsLoading(true);
    // Simulate loading delay for better UX
    await new Promise((resolve) => setTimeout(resolve, 800));
    login(username.trim());
    setIsLoading(false);
  };

  const quickLogin = async (name: string) => {
    setUsername(name);
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    login(name);
    setIsLoading(false);
  };

  const generateRandomName = () => {
    const adjectives = [
      "Lucky",
      "Swift",
      "Clever",
      "Bold",
      "Mighty",
      "Wise",
      "Cool",
      "Epic",
    ];
    const nouns = [
      "Player",
      "Gamer",
      "Winner",
      "Champion",
      "Beast",
      "Master",
      "Hero",
      "Star",
    ];
    const randomAdjective =
      adjectives[Math.floor(Math.random() * adjectives.length)];
    const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
    const randomNumber = Math.floor(Math.random() * 999) + 1;
    return `${randomAdjective}${randomNoun}${randomNumber}`;
  };

  const handleRandomName = () => {
    const randomName = generateRandomName();
    setUsername(randomName);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-600 to-pink-500 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md transform transition-all duration-500 hover:scale-105">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <GiLion
              size={48}
              className="text-orange-600 mr-2 animate-pulse"
              aria-hidden="true"
            />
            <h1 className="text-3xl font-bold text-gray-800 bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              Bingo Beast
            </h1>
          </div>
          <p className="text-gray-600 text-lg">
            Join the ultimate bingo experience
          </p>
          <div className="mt-4 flex justify-center space-x-2">
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
              🎯 Multiple Patterns
            </span>
            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
              💬 Real-time Chat
            </span>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Choose Your Username
            </label>
            <div className="relative">
              <FaUser
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username..."
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                maxLength={20}
                required
                disabled={isLoading}
              />
              <button
                type="button" // ✅ Fixed: Explicitly set type="button"
                onClick={handleRandomName}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-blue-500 transition-colors"
                disabled={isLoading}
                aria-label="Generate random username" // ✅ Added accessibility
              >
                <FaRandom size={16} />
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Click the dice icon for a random name
            </p>
          </div>

          <button
            type="submit" // ✅ This is correct for form submission
            disabled={!username.trim() || isLoading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all duration-200 transform hover:scale-105"
          >
            {isLoading ? (
              <>
                <div
                  className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"
                  aria-hidden="true"
                ></div>
                <span>Entering Game...</span>
              </>
            ) : (
              <>
                <FaGamepad aria-hidden="true" />
                <span>Enter Game</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Login */}
        <div className="mt-6">
          <div className="text-center text-sm text-gray-500 mb-4">
            Quick Login
          </div>
          <div className="grid grid-cols-2 gap-2">
            {["BingoKing", "LuckyWinner", "GameMaster", "Champion"].map(
              (name) => (
                <button
                  key={name}
                  type="button" // ✅ Fixed: Added explicit type="button"
                  onClick={() => quickLogin(name)}
                  disabled={isLoading}
                  className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  {name}
                </button>
              ),
            )}
          </div>
        </div>

        {/* Features */}
        <div className="mt-8 text-center space-y-2">
          <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
            <div className="flex items-center justify-center gap-1">
              <span aria-hidden="true">🏆</span>
              <span>Game Statistics</span>
            </div>
            <div className="flex items-center justify-center gap-1">
              <span aria-hidden="true">🎨</span>
              <span>10 Patterns</span>
            </div>
            <div className="flex items-center justify-center gap-1">
              <span aria-hidden="true">👥</span>
              <span>Multiplayer</span>
            </div>
            <div className="flex items-center justify-center gap-1">
              <span aria-hidden="true">⚡</span>
              <span>Real-time</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
