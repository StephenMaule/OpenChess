
import "./HelpPage.css"

//Welcome page giving basic use instructions and navigation 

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

				You can utilize these API routes freely to interact with the game! <br /> <br />
				Have fun creating!!! <br />
			</div>
		</div>
	);
}




export default HelpPage;

