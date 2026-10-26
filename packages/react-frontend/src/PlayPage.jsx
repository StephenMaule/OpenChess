import React, { useEffect, useState } from 'react'

import "./PlayPage.css"
import './Board.css'

import Board from './Board'

function PlayPage() {
	const [boardState, setBoardState] = useState(null); //empty container persistant state

	const handleMove = (piece, targSquare) => {
		setBoardState((prevBoard) => {
			const newBoard = Uint8Array.from(prevBoard);

			for(let square in newBoard) {
				if(newBoard[square] === piece) {
					newBoard[square] = 255;
				}
			}

			newBoard[targSquare] = piece;
			return newBoard;
		});
	};

	const getNewGame = async () => {
		const promise = await fetch("http://localhost:8080/api/newGame");


		if(promise.ok){
			const newGame = await promise.json();
			setBoardState(Uint8Array.from(newGame.data[0].state.data));
		}
	};

	useEffect(() => { getNewGame();}, []);

	return (
		<div className="board-page"> 
			<h1 className="board-title"> 
				Chess
			</h1>
			<Board boardState={boardState} onMove={handleMove}/>
			<button className="new-game-button" onClick={getNewGame}>
				New Game
			</button>
		</div>
	);
}

export default PlayPage
