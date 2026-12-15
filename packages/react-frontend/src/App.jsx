import React, { useEffect, useState } from 'react'

import './App.css'

import HomePage from "./HomePage.jsx"
import PlayPage from "./PlayPage.jsx"
import LeaderboardPage from "./LeaderboardPage.jsx"
import AccountPage from "./AccountPage.jsx"
import HelpPage from "./HelpPage.jsx"

import LogSign from "./logSign.jsx"

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080";


function App() {
	const [activePage, setActivePage] = useState("home");
	const [isLoggedIn, setIsLoggedIn] = useState(false);
	const [showAuth, setShowAuth] = useState(true);
	const [pendingPage, setPendingPage] = useState(null);
	
	//Helper function to check page log in requirements before navigating
	const goTo = (page) => {
		const protectedPages = ["play", "account"];
	
		if (!isLoggedIn && protectedPages.includes(page)) {
			setPendingPage(page);
			setShowAuth(true);
			return;
		}
	
		setActivePage(page);
	};
	
	//Ue effect for the constant log state check
	useEffect(() => {
		const validateLog = async() => {
			//retrieve local storage token if its there
			const token = localStorage.getItem("auth_token");
			if(!token)
				return;

			//if it exists validate it
			try{
				const response = await fetch(`${BACKEND_URL}/api/validate`,
					{headers: {Authorization: `Bearer ${token}`},});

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
					<button onClick={() => goTo("home")}>Home</button>
					<button onClick={() => goTo("play")}>Play</button>
					<button onClick={() => goTo("leaderboard")}>LeaderBoard</button>
					<button onClick={() => goTo("account")}>Settings</button>
					<button onClick={() => goTo("help")}>Help</button>
					{!isLoggedIn && (
						<button onClick={() => setShowAuth(true)}>
						Sign In
						</button>
					)}		
				</nav>
			</div>
			<div className="contentWindow">
				{activePage === "home" && (<HomePage onPlay= {() => goTo("play")} onLogin= {() => setShowAuth(true)}/>)}
				{activePage === "play" && <PlayPage />}
				{activePage === "leaderboard" && <LeaderboardPage />}
				{activePage === "account" && <AccountPage />}
				{activePage === "help" && <HelpPage />}
			</div>
			{showAuth && !isLoggedIn && (
				<LogSign onAuthenticated={() => {
					setIsLoggedIn(true);
					setShowAuth(false);

					if (pendingPage) {
						setActivePage(pendingPage);
						setPendingPage(null);}}}
				/>)
			}
			</div>
	);
}


export default App
