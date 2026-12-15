import React, { useEffect, useState } from "react";
import "./PlayPage.css";
import "./Board.css";
import Board from "./Board";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080";
const EMPTY = 255;

//obtains user id from their JWT token to determine player turn
function getCurrentUserId() {
	try {
		const token = localStorage.getItem("auth_token");

		if (!token) return null;

		//select payload and format to regular base 64
		const encodedPayload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");

		return Number(JSON.parse(atob(encodedPayload)).id);
  	}
	catch {
    		return null;
  	}
}

function PlayPage() {
	const [boardState, setBoardState] = useState(null);
	const [message, setMessage] = useState("Loading game...");
	const [gameId, setGameId] = useState(null);
	const [games, setGames] = useState([]);
	const [game, setGame] = useState(null);
	const [peripheralToken, setPeripheralToken] = useState("");

	const currentUserId = getCurrentUserId();
	
	const isMyTurn = game?.status === "in_progress" && Number(game?.turn_player_id) === currentUserId;
	
	const myColor = Number(game?.player1id) === currentUserId ? "White" : "Black";

	const liveGames = games.filter((g) => g.status === "in_progress");
	const latestLiveGame = liveGames.length > 0 ? 
		[...liveGames].sort((a,b) => Number(b.gameid) - Number(a.gameid))[0]
		: null;

	//loads the in progress games from the DB
	const loadMyGames = async () => {
  		const token = localStorage.getItem("auth_token");

		try {
			const response = await fetch(`${BACKEND_URL}/api/games`, {
			headers: {Authorization: `Bearer ${token}`,},});

		    	const result = await response.json();

		if (!response.ok) {
			setMessage(result.error ?? "Could not load your games.");
			return;
		}
	
		setGames(result.data ?? []);
		} 
		catch (err) {
			console.error("Could not load games:", err);
			setMessage("Could not load your games.");
		}
	};

	//creates a new game in the DB between 2 users
	const createGame = async () => {
		const opponentUsername = window.prompt("Opponent username:");

		if (!opponentUsername) return;
	
		const token = localStorage.getItem("auth_token");
	
		const response = await fetch(`${BACKEND_URL}/api/games`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
			body: JSON.stringify({ opponentUsername }),
		});
	
		const result = await response.json();
	
		if (!response.ok) {
			setMessage(result.error ?? "Could not create game.");
			return;
		}
		
		//set game in question to this one
		setGameId(result.data.gameid);
		//set the game state
		setGame(result.data);
		//set the board state
		setBoardState(Uint8Array.from(result.data.state.data));
		setMessage(`Game #${result.data.gameid} created. White moves first.`);
	};

	//loads a game from the list of currently in progress games for this user
	const loadGame = async (id = gameId) => {
		try {
			const response = await fetch(`${BACKEND_URL}/api/getGame/${id}`,
 			 {
  			  headers: {Authorization: `Bearer ${localStorage.getItem("auth_token")}`,},
			 });

			const game = await response.json();
			if (!response.ok) {
				setMessage(game.error ?? "Could not load game.");
				return;
			}

			if (game.data.status === "completed") {
				setMessage(`Checkmate! Player ${game.data.winnerid} won.`);
			} else if (game.data.status === "draw") {
				setMessage("Draw by stalemate.");
			} else {
 				setMessage("Drag a piece to make a move.");
			}

		//set up the game record in DB
		setGame(game.data);
		//sets the actual board state in DB
		setBoardState(Uint8Array.from(game.data.state.data));

		} catch {
		setMessage("Could not connect to the backend.");
		}
	};

	const openGame = (id) => {
		setGameId(Number(id));
	};

	//handles the move action when a player drags a piece
	const handleMove = async (piece, targSquare) => {
		//check if the game is still going
		if (!game || game.status !== "in_progress") {
			setMessage("This game has already ended.");
			return;
		}
		
		//check if its this users turn
		if (!isMyTurn) {
			setMessage("It is your opponent's turn.");
			return;
		}

		if (!boardState) return;

		// Every piece has a unique ID, so find its current square
		const fromSquare = boardState.indexOf(piece);
	
		if (fromSquare === -1) {
			setMessage("That piece was not found.");
			return;
		}
	
		// Build the frontends proposed next board state
		const proposedBoard = Uint8Array.from(boardState);
	
		proposedBoard[fromSquare] = EMPTY;
		proposedBoard[targSquare] = piece;
	
		try {
			//send proposed state to backend with auth
			const response = await fetch(`${BACKEND_URL}/api/updateGame`, {
				method: "PUT",
				headers: {
				  "Content-Type": "application/json",
			  	Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
				},
			body: JSON.stringify({
				gameid: gameId,
				newMoveData: Array.from(proposedBoard),
			}), });
			
			const result = await response.json();
	
			if (!response.ok) {
				setMessage(result.error ?? "Move rejected.");
				return;	
			}
	
			//check win state from backend
			if (result.data.status === "completed") {
				setMessage(`Checkmate! Player ${result.data.winnerid} won.`);
			} else if (result.data.status === "draw") {
				setMessage("Draw by stalemate.");
			} else {
				setMessage("Drag a piece to make a move.");
			}

			//set game state
			setGame(result.data);
			//set board state
			setBoardState(Uint8Array.from(result.data.state.data));
		}
		catch (err) {
			console.error("Move submission failed:", err);
  			setMessage(`Could not submit move: ${err.message}`);
		}
	};

	//this is how the JWT tokens for peripherals are generated
	const generatePeripheralToken = async () => {
 		const response = await fetch(`${BACKEND_URL}/api/peripheral-tokens`,
    		{
      			method: "POST",
     	 		headers: {
        		"Content-Type": "application/json",
        		Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
      		},
      			body: JSON.stringify({
        		deviceName: "ESP32 Chess Board",
    	  		}),
    		});
	
	  const result = await response.json();
	  	if (!response.ok) {
	  		alert(result.error ?? "Could not generate token.");
	  		return;
		}
		setPeripheralToken(result.token);
	};

	// Load the user's game list once when PlayPage opens.
	useEffect(() => {
  	loadMyGames();
	}, []);
		// Refresh the selected game's board every 2 seconds.
	useEffect(() => {
		if (!gameId) return;

		loadGame(gameId);

  		const pollId = setInterval(() => { loadGame(gameId); }, 2000);

 	 	return () => clearInterval(pollId);
	}, [gameId]);

  return (
    <div className="PlayPage">
      {!gameId ? (
        <section className="PlayLobby">
          <div className="PlayHeader">
            <h1>Play Chess</h1>
            <button type="button" className="PlayBtn" onClick={createGame}>
              + Start New Game
            </button>
          </div>

          <p className="PlaySubtitle">{message}</p>

          <div className="PlayCard">
            <h2>Latest Live Game</h2>
            {!latestLiveGame ? (
              <p className="MutedText">No active games in progress.</p>
            ) : (
              <div className="LiveGameRow">
                <div className="LiveGameInfo">
                  <span className="GameTitle">Game #{latestLiveGame.gameid}</span>
                  <span className="GameBadge">In Progress</span>
                </div>
                <button
                  type="button"
                  className="PlayBtn"
                  onClick={() => openGame(latestLiveGame.gameid)}
                >
                  Resume Game
                </button>
              </div>
            )}
          </div>

          <div className="PlayCard">
            <h2>Peripheral Access</h2>
            <button
              type="button"
              className="PlayBtn PlayBtnSecondary"
              onClick={generatePeripheralToken}
            >
              Generate Peripheral Token
            </button>

            {peripheralToken && (
              <div className="TokenBox">
                <p className="TokenWarning">
                  Copy this now. It will not be shown again.
                </p>
                <textarea
                  className="TokenOutput"
                  readOnly
                  value={peripheralToken}
                  rows="4"
                />
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="PlayMatch">
          <div className="PlayHeader">
            <h1>Chess — Game #{gameId}</h1>
            <button
              type="button"
              className="PlayBtn PlayBtnSecondary"
              onClick={() => {
                setGameId(null);
                setBoardState(null);
                setMessage("Choose a game or start a new one.");
                loadMyGames();
              }}
            >
              Back to My Games
            </button>
          </div>

          <div className="MatchStatusBar">
            <span className="TurnIndicator">
              {game?.status === "completed"
                ? "Game complete."
                : game?.status === "draw"
                ? "Game ended in a draw."
                : isMyTurn
                ? `Your turn — You are ${myColor}`
                : `Opponent's turn — You are ${myColor}`}
            </span>
            <span className="StatusMessage">{message}</span>
          </div>

          <div className="BoardWrapper">
            <Board boardState={boardState} onMove={handleMove} />
          </div>
        </section>
      )}
    </div>
  );
}

export default PlayPage;
