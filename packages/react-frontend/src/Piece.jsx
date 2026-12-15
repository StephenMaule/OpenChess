import React from 'react'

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

//Maps Unique piece ID to its visual Symbol
export const symbols = Object.freeze({
  [PieceId.BLACK_ROOK_A]: "♜",
  [PieceId.BLACK_KNIGHT_A]: "♞",
  [PieceId.BLACK_BISHOP_A]: "♝",
  [PieceId.BLACK_QUEEN]: "♛",
  [PieceId.BLACK_KING]: "♚",
  [PieceId.BLACK_BISHOP_B]: "♝",
  [PieceId.BLACK_KNIGHT_B]: "♞",
  [PieceId.BLACK_ROOK_B]: "♜",

  [PieceId.BLACK_PAWN_A]: "♟",
  [PieceId.BLACK_PAWN_B]: "♟",
  [PieceId.BLACK_PAWN_C]: "♟",
  [PieceId.BLACK_PAWN_D]: "♟",
  [PieceId.BLACK_PAWN_E]: "♟",
  [PieceId.BLACK_PAWN_F]: "♟",
  [PieceId.BLACK_PAWN_G]: "♟",
  [PieceId.BLACK_PAWN_H]: "♟",

  [PieceId.WHITE_ROOK_A]: "♖",
  [PieceId.WHITE_KNIGHT_A]: "♘",
  [PieceId.WHITE_BISHOP_A]: "♗",
  [PieceId.WHITE_QUEEN]: "♕",
  [PieceId.WHITE_KING]: "♔",
  [PieceId.WHITE_BISHOP_B]: "♗",
  [PieceId.WHITE_KNIGHT_B]: "♘",
  [PieceId.WHITE_ROOK_B]: "♖",

  [PieceId.WHITE_PAWN_A]: "♙",
  [PieceId.WHITE_PAWN_B]: "♙",
  [PieceId.WHITE_PAWN_C]: "♙",
  [PieceId.WHITE_PAWN_D]: "♙",
  [PieceId.WHITE_PAWN_E]: "♙",
  [PieceId.WHITE_PAWN_F]: "♙",
  [PieceId.WHITE_PAWN_G]: "♙",
  [PieceId.WHITE_PAWN_H]: "♙",
});

function Piece({piece}) {
	const handleDrag = (evt) => {
		evt.dataTransfer.setData('text/plain', String(piece));
	};
	
	const isBlack = piece >= 0x00 && piece <= 0x0F;

	return (
		<div
		draggable={true}
		onDragStart={handleDrag}
		className={`w-12 h-12 flex items-center justify-center text-4xl cursor-grab active:cursor-grabbing select-none transition-opacity duration-200 hover:scale-105 ${isBlack ? "text-black" : "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"}`}>
		{symbols[piece]}
		</div>
	);
}


export default Piece
