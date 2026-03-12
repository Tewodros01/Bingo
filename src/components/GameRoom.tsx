import { FaArrowLeft, FaMicrophone, FaPlay, FaStop } from "react-icons/fa";
import { useAuthStore } from "../stores/authStore";
import { useGameStore } from "../stores/gameStore";

interface GameRoomProps {
  onLeaveRoom: () => void;
}

export default function GameRoom({ onLeaveRoom }: GameRoomProps) {
  const {
    currentRoom,
    leaveRoom,
    markCell,
    drawNumber,
    startGame,
    endGame,
    drawnNumbers,
    lastCall,
    availableCards,
    selectCard,
    markReady,
    isHost,
    canStart,
    isGameActive,
  } = useGameStore();
  const { user } = useAuthStore();

  const handleLeaveRoom = () => {
    if (user && currentRoom) {
      leaveRoom(user.id);
    }
    onLeaveRoom();
  };

  const handleMarkCell = (row: number, col: number) => {
    if (user) {
      markCell(row, col, user.id);
    }
  };

  const handleSelectCard = (cardId: string) => {
    if (user) {
      selectCard(cardId, user.id);
    }
  };

  const handleMarkReady = () => {
    if (user) {
      markReady(user.id);
    }
  };

  if (!currentRoom || !user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p>Loading room...</p>
      </div>
    );
  }

  const currentPlayer = currentRoom.players.find((p) => p.userId === user.id);
  const hasSelectedCard =
    currentPlayer?.selectedCardId && currentPlayer.board.length > 0;

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-800">
                {currentRoom.name}
              </h1>
              <p className="text-sm text-gray-600">
                Room Code: {currentRoom.id}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isHost && (
                <>
                  {currentRoom.gameState === "waiting" && canStart && (
                    <button
                      onClick={startGame}
                      className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                    >
                      <FaPlay /> Start Game
                    </button>
                  )}
                  {isGameActive && (
                    <>
                      <button
                        onClick={drawNumber}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                      >
                        <FaMicrophone /> Call Number
                      </button>
                      <button
                        onClick={endGame}
                        className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                      >
                        <FaStop /> End Game
                      </button>
                    </>
                  )}
                </>
              )}
              <button
                onClick={handleLeaveRoom}
                className="flex items-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                <FaArrowLeft /> Leave
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Card Selection or Bingo Card */}
          <div className="lg:col-span-2">
            {!hasSelectedCard ? (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-lg font-semibold mb-4">
                  Select Your Bingo Card
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {availableCards.map((card) => (
                    <div
                      key={card.id}
                      className="border rounded-lg p-4 hover:bg-gray-50"
                    >
                      <div className="text-sm text-gray-600 mb-2">
                        Card Preview
                      </div>
                      <div className="grid grid-cols-5 gap-1 mb-3">
                        {card.preview.map((num, index) => (
                          <div
                            key={index}
                            className="bg-blue-100 text-center py-1 text-xs rounded"
                          >
                            {num}
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => handleSelectCard(card.id)}
                        className="w-full py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                      >
                        Select Card
                      </button>
                    </div>
                  ))}
                </div>
                {currentPlayer?.selectedCardId && (
                  <div className="mt-4 text-center">
                    <button
                      onClick={handleMarkReady}
                      className={`px-6 py-2 rounded-lg font-medium ${
                        currentPlayer.isReady
                          ? "bg-green-500 text-white"
                          : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                      }`}
                    >
                      {currentPlayer.isReady ? "Ready!" : "Mark Ready"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-lg font-semibold mb-4">Your Bingo Card</h2>

                {/* BINGO Header */}
                <div className="grid grid-cols-5 gap-1 mb-2">
                  {["B", "I", "N", "G", "O"].map((letter) => (
                    <div
                      key={letter}
                      className="bg-blue-600 text-white text-center py-2 font-bold text-lg rounded"
                    >
                      {letter}
                    </div>
                  ))}
                </div>

                {/* Bingo Grid */}
                <div className="grid grid-cols-5 gap-1">
                  {currentPlayer.board.map((row, rowIndex) =>
                    row.map((cell, colIndex) => {
                      const isMarked = cell.marked;
                      const isCalled =
                        typeof cell.value === "number"
                          ? drawnNumbers.includes(cell.value)
                          : true;
                      const isFree = cell.value === "FREE";

                      return (
                        <button
                          key={`${rowIndex}-${colIndex}`}
                          onClick={() => handleMarkCell(rowIndex, colIndex)}
                          disabled={!isCalled && !isFree}
                          className={`
                            aspect-square flex items-center justify-center text-lg font-semibold rounded transition-colors
                            ${isFree ? "bg-yellow-400 text-black" : ""}
                            ${isMarked ? "bg-green-500 text-white" : "bg-gray-100 hover:bg-gray-200"}
                            ${isCalled && !isMarked ? "bg-blue-100 border-2 border-blue-400" : ""}
                            ${!isCalled && !isFree ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                          `}
                        >
                          {cell.value}
                        </button>
                      );
                    }),
                  )}
                </div>

                {currentPlayer.bingo && (
                  <div className="mt-4 text-center">
                    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
                      🎉 BINGO! You got{" "}
                      {currentPlayer.bingoPattern?.toUpperCase()}!
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Game Info & Called Numbers */}
          <div className="lg:col-span-2 space-y-4">
            {/* Current Call */}
            <div className="bg-white rounded-xl shadow-lg p-6 text-center">
              <h3 className="text-lg font-semibold mb-2">Current Call</h3>
              {lastCall ? (
                <div className="text-4xl font-bold text-blue-600">
                  {lastCall}
                </div>
              ) : (
                <div className="text-gray-400">No number called yet</div>
              )}
            </div>

            {/* Called Numbers */}
            <div className="bg-white rounded-xl shadow-lg p-4">
              <h3 className="font-semibold mb-2">
                Called Numbers ({drawnNumbers.length})
              </h3>
              <div className="grid grid-cols-8 gap-1 max-h-32 overflow-y-auto">
                {drawnNumbers.map((number) => (
                  <div
                    key={number}
                    className="bg-blue-100 text-blue-800 text-center py-1 rounded text-sm font-medium"
                  >
                    {number}
                  </div>
                ))}
              </div>
            </div>

            {/* Players */}
            <div className="bg-white rounded-xl shadow-lg p-4">
              <h3 className="font-semibold mb-2">
                Players ({currentRoom.players.length}/{currentRoom.maxPlayers})
              </h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {currentRoom.players.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg"
                  >
                    <img
                      src={player.avatar}
                      alt={player.username}
                      className="w-8 h-8 rounded-full"
                    />
                    <span className="font-medium flex-1">
                      {player.username}
                    </span>
                    {player.userId === currentRoom.hostId && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                        Host
                      </span>
                    )}
                    {player.isReady && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                        Ready
                      </span>
                    )}
                    {player.bingo && (
                      <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                        BINGO!
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Game Status */}
            <div className="bg-white rounded-xl shadow-lg p-4">
              <h3 className="font-semibold mb-2">Game Status</h3>
              <p className="text-sm capitalize">{currentRoom.gameState}</p>
              <p className="text-xs text-gray-600 mt-1">
                Patterns: {currentRoom.settings.winningPatterns.join(", ")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
