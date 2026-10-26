import React from 'react';
import "./HomePage.css"

//Welcome page giving basic use instructions and navigation 

function HomePage(){
	

	return (
		<div className="HomeGrid">
			<div className="HomePageHeader">
				Welcome!
			</div>
			<div className="HomePageText">
				This is OpenChess!<br />
				OpenChess is a public chess website designed to encourage players to design their own gameplay peripherals! 
		<br /> See the sidebar for navigation!
			</div>
		</div>
	);
}




export default HomePage;

