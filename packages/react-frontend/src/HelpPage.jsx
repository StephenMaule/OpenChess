
import "./HelpPage.css"

function HelpPage(){
	return (
		<div className="HelpGrid">
			<div className="HelpPageHeader">
				Welcome!
			</div>
			<div className="HelpPageText">
				This is the Help Page!<br />
				It contains just a bit of information to get you started! <br /> <br />
				In order to use OpenChess to its full ability use the generatable JWT token. <br />
				This token can be generated from your Account Page or the Play Page. <br />
				By embedding your token into an HTTP header the back end verification can be used externally! <br />
				For example, "Authorization: Bearer [token]" <br /> <br />

				Here are some of the API routes you can use to freely to interact with the game! <br />	
				Check out the Github to learn more! "https://github.com/StephenMaule/OpenChess" <br /> 
				"https://openchess-4u9w.onrender.com/api/getGame/:gameId" <br/>
				"https://openchess-4u9w.onrender.com/api/updateGame" <br />
				"https://openchess-4u9w.onrender.com/api/games" (With provided other user name in the json body)<br />
				
				<br />
				Have fun creating!!! <br />
			</div>
		</div>
	);
}




export default HelpPage;

