import "./AccountPage.css"


function AccountPage(){
	return (
		<table className="accountTable">
			<tbody>
				<tr><th>Username</th><td>Foo Player</td></tr>
				<tr><th>Email</th><td>foo@foomail.com</td></tr>
				<tr><th>Rating</th><td>2400</td></tr>
				<tr><th>Games Played</th><td>100</td></tr>
			</tbody>
		</table>
	);
}


export default AccountPage;
