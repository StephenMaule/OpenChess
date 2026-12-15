import React from 'react';
import "./HomePage.css"

//Welcome page giving basic use instructions and navigation 

function HomePage({ onPlay, onLogin }) {
	return (
		<div className="HomeGrid">
			<div className="HomePageHeader">
				Welcome!
			</div>
	
			<div className="HomePageText">
				This is OpenChess!<br />
				OpenChess is a public chess website designed to encourage
				players to design their own gameplay peripherals!
			</div>
	
			<div className="home-actions">
				<button onClick={onPlay}>Play Chess</button>
				<button onClick={onLogin}>Sign In</button>
			</div>
		</div>
	);
}

export default HomePage;

