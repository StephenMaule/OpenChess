import React, { useEffect, useState } from 'react'

import './App.css'

import HomePage from "./HomePage.jsx"
import PlayPage from "./PlayPage.jsx"
import LeaderboardPage from "./LeaderboardPage.jsx"
import AccountPage from "./AccountPage.jsx"
import HelpPage from "./HelpPage.jsx"

import LogSign from "./logSign.jsx"

function App() {
	const [activePage, setActivePage] = useState("home");
	const [isLoggedIn, setIsLoggedIn] = useState(false);

	useEffect(() => {
		const validateLog = async() => {
			const token = localStorage.getItem("auth_token");
			if(!token)
				return;

			try{
				const response = await fetch(`${BACKEND_URL}/api/validate`, /* https:*/ 
					{
						headers: {Authorization: `Bearer ${token}`},
					});
				if(response.ok)
					setIsLoggedIn(true);
				else
					localStorage.removeItem("auth_token");

			}
			catch {
				localStorage.removeItem("auth_token");
			}
		};
	validateLog();
	}, []);


	return (
		<div className="AppGrid">
			<div className="sideBar">
				<nav>
					<button onClick={() => setActivePage("home")}>Home</button>
					<button onClick={() => setActivePage("play")}>Play</button>
					<button onClick={() => setActivePage("leaderboard")}>LeaderBoard</button>
					<button onClick={() => setActivePage("account")}>Settings</button>
					<button onClick={() => setActivePage("help")}>Help</button>
				</nav>
			</div>
			<div className="contentWindow">
				{activePage === "home" && <HomePage />}
				{activePage === "play" && <PlayPage />}
				{activePage === "leaderboard" && <LeaderboardPage />}
				{activePage === "account" && <AccountPage />}
				{activePage === "help" && <HelpPage />}
			</div>
		{!isLoggedIn && <LogSign onAuthenticated={()=> setIsLoggedIn(true)} />}
		</div>
	);
}


export default App
