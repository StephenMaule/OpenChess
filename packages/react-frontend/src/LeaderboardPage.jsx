import { useEffect, useState } from "react";
import "./LeaderboardPage.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080";

function LeaderboardPage() {
	const [players, setPlayers] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		const loadLeaderboard = async () => {
		try {
				const response = await fetch(`${BACKEND_URL}/api/getLeaderboard`);
				const result = await response.json();
	
				if (!response.ok) {
					throw new Error(result.error ?? "Could not load leaderboard.");
				}
	
				setPlayers(result.data);
			}
			catch (err) {
				setError(err.message);
			}
			finally {
				setLoading(false);
			}
    		};
    	loadLeaderboard();
  	}, []);

	return (
	<div className="LeaderboardPage">
	<div className="LeaderboardHeader">Global Leaderboard</div>

	<div className="LeaderboardList">
	{loading && <p>Loading leaderboard...</p>}
	{error && <p>{error}</p>}

        {!loading && !error && players.length === 0 && (
          <p>No rated players yet.</p>
        )}

        {!loading && !error && players.map((player, index) => (
          <div className="LeaderboardRow" key={player.username}>
            <span>{index + 1}</span>
            <span>{player.username}</span>
            <span>{player.rating}</span>
            <span>{player.wins}W - {player.losses}L</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default LeaderboardPage;
