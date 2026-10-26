import "./LeaderboardPage.css"


/*will eventually take in player info*/
function LeaderboardPage() {
	return (
		<div className="LeaderboardPage">
			<div className="LeaderboardHeader">
			Global Leaderboard
			</div>
			<div className="LeaderboardList">
				<div className="LeaderboardRow">
					<span>1</span>
					<span>Foo Player</span>
					<span>2400</span>
				</div>
			</div>
		</div>
	);
}


export default LeaderboardPage;
