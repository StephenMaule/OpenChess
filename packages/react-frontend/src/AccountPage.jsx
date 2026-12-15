import { useState } from "react";
import "./AccountPage.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080";

function AccountPage(){
	const [peripheralToken, setPeripheralToken] = useState("");

	//generates a peripheral token uers (lasts 30 days)
	const generatePeripheralToken = async () => {
	  const response = await fetch(
	    `${BACKEND_URL}/api/peripheral-tokens`,
	    {
	      method: "POST",
	      headers: {
	        "Content-Type": "application/json",
	        Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
	      },
	      body: JSON.stringify({
	        deviceName: "ESP32 Chess Board",
	      }),
	    }
	  );
	
	  const result = await response.json();
	
	  if (!response.ok) {
	    alert(result.error ?? "Could not generate token.");
	    return;
	  }
	
	  setPeripheralToken(result.token);
	};

	return (
		<table className="accountTable">
			<tbody>
				<tr><th>Username</th><td>Foo Player</td></tr>
				<tr><th>Email</th><td>foo@foomail.com</td></tr>
				<tr><th>Rating</th><td>2400</td></tr>
			<tr>
			<td colSpan="2">
			<section>
			<h2>Peripheral Access</h2>

			<button onClick={generatePeripheralToken}>
			Generate 30-Day Token
			</button>

			{peripheralToken && (
        		<>
          		<p>Copy this now. It will not be shown again.</p>
          		<textarea readOnly value={peripheralToken} rows="6" />
        		</>
      			)}
			</section>
			</td>
			</tr>
			</tbody>
		</table>
	);
}


export default AccountPage;
