//Static maping of piece to unique piece ID
export const PieceId = Object.freeze({
  BLACK_ROOK_A: 0x00,
  BLACK_KNIGHT_A: 0x01,
  BLACK_BISHOP_A: 0x02,
  BLACK_QUEEN: 0x03,
  BLACK_KING: 0x04,
  BLACK_BISHOP_B: 0x05,
  BLACK_KNIGHT_B: 0x06,
  BLACK_ROOK_B: 0x07,

  BLACK_PAWN_A: 0x08,
  BLACK_PAWN_B: 0x09,
  BLACK_PAWN_C: 0x0A,
  BLACK_PAWN_D: 0x0B,
  BLACK_PAWN_E: 0x0C,
  BLACK_PAWN_F: 0x0D,
  BLACK_PAWN_G: 0x0E,
  BLACK_PAWN_H: 0x0F,

  WHITE_ROOK_A: 0x10,
  WHITE_KNIGHT_A: 0x11,
  WHITE_BISHOP_A: 0x12,
  WHITE_QUEEN: 0x13,
  WHITE_KING: 0x14,
  WHITE_BISHOP_B: 0x15,
  WHITE_KNIGHT_B: 0x16,
  WHITE_ROOK_B: 0x17,

  WHITE_PAWN_A: 0x18,
  WHITE_PAWN_B: 0x19,
  WHITE_PAWN_C: 0x1A,
  WHITE_PAWN_D: 0x1B,
  WHITE_PAWN_E: 0x1C,
  WHITE_PAWN_F: 0x1D,
  WHITE_PAWN_G: 0x1E,
  WHITE_PAWN_H: 0x1F,

  EMPTY: 0xFF,
});

//self explanitory gets type from id
function getPieceType(pieceId){
	if(pieceId === 0x00 || pieceId === 0x10 || pieceId === 0x07 || pieceId === 0x17)
		return `Rook`;
	if(pieceId === 0x01 || pieceId === 0x11 || pieceId === 0x06 || pieceId === 0x16)
		return `Knight`;
	if(pieceId === 0x02 || pieceId === 0x12 || pieceId === 0x05 || pieceId === 0x15)
		return `Bishop`;
	if(pieceId === 0x03 || pieceId === 0x13)
		return `Queen`;
	if(pieceId === 0x04 || pieceId === 0x14)
		return `King`;
	if((pieceId >= 0x08 && pieceId <= 0x0F) || (pieceId >= 0x18 && pieceId <= 0x1F))
		return `Pawn`;
	return `NONE`;
}

//checks specifically for a PAWN 
function pawnInRange(piece, fromRow, fromCol, toRow, toCol, oldGame) {
	//color effects direction
	const isWhite = piece >= 0x18 && piece <= 0x1F;
	const direction = isWhite ? -1 : 1;
	const startingRow = isWhite ? 6 : 1;

	const rowChange = toRow - fromRow;
	const colChange = toCol - fromCol;

	const targetSquare = toRow * 8 + toCol;
	const targetPiece = oldGame[targetSquare];

	// Move forward one square
	if (colChange === 0 && rowChange === direction && targetPiece === PieceId.EMPTY) {
		return true;
  	}
	
	// First pawn move: two squares
	if (colChange === 0 && fromRow === startingRow && rowChange === direction * 2 && targetPiece === PieceId.EMPTY) {
		const middleSquare = (fromRow + direction) * 8 + fromCol;

		return oldGame[middleSquare] === PieceId.EMPTY;
	}

	// Diagonal capture
	if (Math.abs(colChange) === 1 && rowChange === direction && isEnemy(piece, targetPiece)) {
		return true;
	}
	
	return false;
}

//Helper function, tells you if two pieces are opposite teams or same team
function isEnemy(piece, otherPiece){
	if (otherPiece === PieceId.EMPTY) {
		return false;
	}

	const pieceIsWhite = piece >= 0x10 && piece <= 0x1F;
	const otherIsWhite = otherPiece >= 0x10 && otherPiece <= 0x1F;

	return pieceIsWhite !== otherIsWhite;
}

//checks if there is an open path with no piece for the pieces that need it
function pathOpen(oldGame, fR, fC, tR, tC){
	//can step +/- 1 or 0
	//Moves are either straight or diagonal (for all those that need a path)
	//so can either move diagonally (both steps) or cardinally (1 step in either row or col)
	const rStep = Math.sign(tR - fR);
	const cStep = Math.sign(tC - fC);

	let curRow = fR + rStep;
	let curCol = fC + cStep;

	//loop until we make it to our target square
	while(curRow !== tR || curCol !== tC){
		const idx = (curRow * 8) + curCol;
		if(oldGame[idx] !== 0Xff) {
			return false; //not an empty square no path
		}
		//inc in correct direction
		curRow += rStep;
		curCol += cStep;
	}
	return true; //we made it to the target square with no path interferance
}

//checks if a piece can actually hit the other piece
function inRange(piece, fromIdx, toIdx, oldGame){
	const originalRow = Math.floor(fromIdx / 8);
	const originalCol = fromIdx % 8;
	const newRow = Math.floor(toIdx / 8);
	const newCol = toIdx % 8;

	const rowChange = newRow - originalRow;
	const absRow = Math.abs(rowChange);
	const colChange = newCol - originalCol;
	const absCol = Math.abs(colChange);

	const targetPiece = oldGame[toIdx];
	
	if (targetPiece !== PieceId.EMPTY && !isEnemy(piece, targetPiece)) {
	  return false;
	}

	switch(getPieceType(piece)){
		case `Pawn`:
  			return pawnInRange(piece,originalRow,originalCol,newRow,newCol,oldGame);
		case `Rook`: //Only cardinal directions
			if(originalRow !== newRow && originalCol !== newCol){ //one must be the same
				return false;
			}
			return pathOpen(oldGame, originalRow, originalCol, newRow, newCol);

			
		case `Knight`://only L shape
			return (absRow === 2 && absCol ===1) || (absRow === 1 && absCol ===2);

		case `Bishop`://only diagonal
			if(absRow !== absCol){ //must be diagonal so row and col diff must ==
				return false;
			}
			return pathOpen(oldGame, originalRow, originalCol, newRow, newCol);

		case `Queen`: //if not diagonal or cardinal
			if(absRow !== absCol && (originalRow !== newRow && originalCol !== newCol)){
				return false;
			}
			return pathOpen(oldGame, originalRow, originalCol, newRow, newCol);

		case `King`: //only 1 distance
			return absRow <= 1 && absCol <= 1;
		default:
			return false;
	}

}

//checks piece color type
function isWhitePiece(piece) {
	return piece >= 0x10 && piece <= 0x1F;
}

//helper to find the king
function findKing(board, whiteKing) {
	return board.indexOf(whiteKing ? PieceId.WHITE_KING : PieceId.BLACK_KING);
}

//function for attacking specifically because some pieces attack differently (pawns.. its always pawns.. i hate them)
function attacksSquare(board, fromSquare, targetSquare) {
	const piece = board[fromSquare];

	if (piece === PieceId.EMPTY) return false;

	const fromRow = Math.floor(fromSquare / 8);
	const fromCol = fromSquare % 8;
	const targetRow = Math.floor(targetSquare / 8);
	const targetCol = targetSquare % 8;

	const rowChange = targetRow - fromRow;
	const colChange = targetCol - fromCol;
	const absRow = Math.abs(rowChange);
	const absCol = Math.abs(colChange);

	switch (getPieceType(piece)) {
		case "Pawn": {
			const direction = isWhitePiece(piece) ? -1 : 1;

			return (rowChange === direction && absCol === 1);
		}

		case "Knight":
			return ((absRow === 2 && absCol === 1) || (absRow === 1 && absCol === 2));
		case "Bishop":
			return (absRow === absCol && absRow !== 0 &&
			pathOpen(board, fromRow, fromCol, targetRow, targetCol)
		);

    		case "Rook":
      			return ((rowChange === 0 || colChange === 0) && !(rowChange === 0 && colChange === 0) &&
        			pathOpen(board, fromRow, fromCol, targetRow, targetCol));
		case "Queen":
      			return ((rowChange === 0 || colChange === 0 || absRow === absCol) &&
       				!(rowChange === 0 && colChange === 0) &&
        			pathOpen(board, fromRow, fromCol, targetRow, targetCol));

    		case "King":
      			return absRow <= 1 && absCol <= 1;

    		default:
      			return false;
  	}
}

//chekcs if any enemies can attack the king
export function isKingInCheck(board, kingIsWhite) {
	const kingSquare = findKing(board, kingIsWhite);

	// A board without its king is never vald.
	if (kingSquare === -1) return true;

	for (let square = 0; square < 64; square++) {	
		const piece = board[square];

		if (piece !== PieceId.EMPTY && isWhitePiece(piece) !== kingIsWhite && attacksSquare(board, square, kingSquare)
		) {
      			return true;
    		}
  	}

  	return false;
}

//Checks if there is any move that a player can make that leaves them out of check
export function hasAnyLegalMove(board, whitePlayer) {
	
	for (let fromSquare = 0; fromSquare < 64; fromSquare++) {
		const piece = board[fromSquare];

		if (piece === PieceId.EMPTY || isWhitePiece(piece) !== whitePlayer) {
			continue;
		}

		for (let toSquare = 0; toSquare < 64; toSquare++) {
			const target = board[toSquare];
	
			if (fromSquare === toSquare || (target !== PieceId.EMPTY && isWhitePiece(target) === whitePlayer) || target === PieceId.WHITE_KING ||target === PieceId.BLACK_KING) {
				continue;
  			}
	
      			// Promotion is intentionally unavailable for now.
      			const targetRow = Math.floor(toSquare / 8);

     			 if (getPieceType(piece) === "Pawn" && (targetRow === 0 || targetRow === 7)) {
     	 		  	continue;
      			}
	
	     	 	if (!inRange(piece, fromSquare, toSquare, board)) {
	        		continue;
	      		}
	
	      		const testBoard = Uint8Array.from(board);
	     	 	testBoard[fromSquare] = PieceId.EMPTY;
	     	 	testBoard[toSquare] = piece;
	
    	  		if (!isKingInCheck(testBoard, whitePlayer)) {
    	    			return true;
    	  		}
    		}
  	}
  	return false;
}

//General Rules:
//Only 2 squares can change (UNLESS MOVE IS SPECIAL LIKE en Passant or Castling)
//1 change must be a piece square -> empty square change (as we are moving a piece)
//other change can be piece -> piece (taking piece) or piece -> empty square (normal move)

//Individual Rules:
//Pawns:
//	can only move 1 space forward
//	en passent
//	diagonal take
//	If reaches the end of board becomes Queen
//Knights:
//	2 spaces in any cardinal direction +1 to left or right
//	Does not need open path
//Rooks:
//	Can move any # of spaces in any cardinal direction
//	if FIRST most can be castled
//	needs open path
//Bishops:
//	Can move any # of spaces in any diagonal direction
//	needs open path
//Kings:
//	Can move 1 square in any direction
//	Can move 2 squares over a Rook (castle) if,
//		FIRST move
//		path is not under attack
//	needs open path
//	Ends game if checkmate
//Queens:
//	Can move any # of spaces in cardinal or diagonal directions
//	Needs open path

export function validateMove(oldState, newState){
	const oldGame = new Uint8Array(oldState);
	const newGame = new Uint8Array(newState);

	let changes = [];

	//should be one change so 2 squares different on normal move
	//3 changes for en passant (pawn moves from square, moves into square, and removes pawn from a different square)
	//4 for castling (king moves from inital pos, king moves into square infront of rook, rook leaves square, rook enters square now behind the king)
	for(let i = 0; i < 64; i++){
		if(oldGame[i] !== newGame[i]){ //if there is a change log it
			changes.push(i);//store index of change
		}
	}
	
	if(changes.length === 2){
 		const fromSquare = changes.find((square) => oldGame[square] !== PieceId.EMPTY && newGame[square] === PieceId.EMPTY);
		if (fromSquare === undefined) {
			return false;
		}

		const movingPiece = oldGame[fromSquare];

		const toSquare = changes.find((square) => square !== fromSquare && newGame[square] === movingPiece);

		if (toSquare === undefined) {
			return false;
		}

		const capturedPiece = oldGame[toSquare];

 		if(capturedPiece === PieceId.WHITE_KING || capturedPiece === PieceId.BLACK_KING) {
			return false;
		}

		const targetRow = Math.floor(toSquare / 8);

		if (getPieceType(movingPiece) === "Pawn" && (targetRow === 0 || targetRow === 7)) {
			return false;
		}

		if (!inRange(movingPiece, fromSquare, toSquare, oldGame)) {
			return false;
		}

		// Reject a move that leaves the mover's king in check.
		return !isKingInCheck(newGame,isWhitePiece(movingPiece));
	}
	else if(changes.length === 3){
		//en passant
		// capturing pawn must move exactly 3 ranks ahead of start
		// captured pawn must move exactly 2 ranks in ONE turn (starting 2 advancement)
		// capture must be done after captured pawn makes its 2 square move or en passant is no longer possible

		return false;// for now No implementation
	}	
	else if(changes.length === 4){
		//castle
		//check havent used or moved pieces
		//check path open
		//go
		return false;// for now No implementation
	}
	else{
		//invalid
		return false;// for now
	}

}

