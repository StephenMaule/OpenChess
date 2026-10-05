import React from 'react';
import './Board.css';
import Square from './Square';
import Piece from './Piece';

function Board({boardState, onMove}) {
	const EMPTY = 255;

	const squares = [];
	//parse all 64 gameSquare spots
	for(let r = 0; r < 8; r++){
		for(let c = 0; c < 8; c++) {
			const squareId = (r * 8) + c; //Row * 8 + cols
			const pieceOnSquare = boardState?.[squareId];
			squares.push(
				<Square
				key={squareId}
				/*className={`square ${(r + c) % 2 === 0 ? "light" : "dark"}`}*/
				onDrop={onMove}
				row={r}
				col={c}
				squareId={squareId}
				>

				{pieceOnSquare !== undefined && pieceOnSquare !== EMPTY ? (<Piece piece={pieceOnSquare} />) : null}
                		</Square>
			);
		}
	}

	return (
		<div className="chess-board">
			{squares}
		</div>
	);
}

export default Board
