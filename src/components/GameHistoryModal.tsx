import { FaCalendarAlt, FaClock, FaTimes, FaTrophy } from "react-icons/fa";
import { useAuthStore } from "../stores/authStore";
import { useGameStore } from "../stores/gameStore";
import { formatDuration } from "../utils/gameUtils";

interface GameHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GameHistoryModal({
  isOpen,
  onClose,
}: GameHistoryModalProps) {
  const { gameHistory, clearGameHistory } = useGameStore();
  const { user } = useAuthStore();

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to clear all game history?")) {
      clearGameHistory();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Game History</h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100"
              aria-label="Close game history modal"
            >
              <FaTimes size={20} />
            </button>
          </div>

          {/* Stats Summary */}
          {user && (
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 mb-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">
                    {user.gamesPlayed}
                  </div>
                  <div className="text-xs text-gray-600">Total Games</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {user.gamesWon}
                  </div>
                  <div className="text-xs text-gray-600">Wins</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-600">
                    {user.gamesPlayed > 0
                      ? Math.round((user.gamesWon / user.gamesPlayed) * 100)
                      : 0}
                    %
                  </div>
                  <div className="text-xs text-gray-600">Win Rate</div>
                </div>
              </div>
            </div>
          )}

          {/* Game History List */}
          <div className="space-y-4">
            {gameHistory.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-4">
                  <FaTrophy
                    size={48}
                    className="mx-auto opacity-50"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-gray-600">No games played yet</p>
                <p className="text-sm text-gray-500">
                  Start playing to see your history here!
                </p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto space-y-3">
                {gameHistory.map((game) => (
                  <div
                    key={game.id}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      game.winner === user?.username
                        ? "border-green-200 bg-green-50"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-800">
                        {game.roomName}
                      </h3>
                      {game.winner === user?.username && (
                        <FaTrophy
                          className="text-yellow-500"
                          size={16}
                          aria-label="You won this game"
                        />
                      )}
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <FaTrophy size={12} aria-hidden="true" />
                        <span>Winner: {game.winner}</span>
                      </div>

                      <div className="flex items-center gap-2 text-gray-600">
                        <span className="text-xs" aria-hidden="true">
                          🎯
                        </span>
                        <span>
                          Pattern:{" "}
                          {game.pattern.replace("-", " ").toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-gray-600">
                        <FaClock size={12} aria-hidden="true" />
                        <span>Duration: {formatDuration(game.duration)}</span>
                      </div>

                      <div className="flex items-center gap-2 text-gray-600">
                        <FaCalendarAlt size={12} aria-hidden="true" />
                        <span>
                          {new Date(game.playedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Clear History Button */}
          {gameHistory.length > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={handleClearHistory}
                className="w-full py-2 text-red-600 hover:text-red-700 text-sm font-medium transition-colors"
              >
                Clear History
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
