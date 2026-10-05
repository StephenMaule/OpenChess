import React from 'react'

function Square({row, col, squareId,  onDrop, children}) {
	const isDark = (row + col) % 2 === 1;

	const dragOver = (evt) => {
		evt.preventDefault();
	};

	const dropEvent = (evt) => {
		evt.preventDefault();
		const pieceType = Number(evt.dataTransfer.getData("text/plain"));
		onDrop(pieceType, squareId);
	};

	return (
		<div
		onDragOver={dragOver}
		onDrop={dropEvent}
		className={`w-16 h-16 flex items-center justify-center ${isDark ? 'bg-amber-700' : 'bg-amber-100'}`}
		>
		
		{children}

		</div>
	);
}

export default Square
