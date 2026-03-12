import { type Player } from "../types/game";
import BingoBoard from "./BingoBoard";

export default function PlayerCard({ player }: { player: Player }) {
  return (
    <div className="bg-white rounded-xl shadow p-3">
      <div className="flex justify-between mb-2">
        <h3 className="font-bold">{player.username}</h3>

        {player.bingo && (
          <span className="text-green-600 font-bold">BINGO</span>
        )}
      </div>

      <BingoBoard board={player.board} />
    </div>
  );
}
