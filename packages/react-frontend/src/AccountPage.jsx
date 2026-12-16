import { useState, useEffect } from "react";
import "./AccountPage.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080";

function AccountPage() {
	const [peripheralToken, setPeripheralToken] = useState("");
	const [user, setUser] = useState(null);
	const [loading, setLoading] = useState(true);

	const handleLogout = () => {
		localStorage.removeItem("auth_token");
		window.location.reload();
	};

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

	useEffect(() => {
	const loadUser = async () => {
		const token = localStorage.getItem("auth_token");
		if (!token) {
	        	setLoading(false);
	        	return;
	      	}
	
	      	try {
	        	const response = await fetch(`${BACKEND_URL}/api/validate`, {
	          		headers: {
	            		Authorization: `Bearer ${token}`,
	          		},
	        	});
	
	        	if (response.ok) {
	          		const result = await response.json();
	          		setUser(result.user); 
	        	}
	      	} catch (err) {
	        	console.error("Failed to load user:", err);
	      	} finally {
	        	setLoading(false);
	      	}
	    	};
	
    		loadUser();
  	}, []);


	return (
	<div className="AccountPage">
	<div className="AccountHeader">
        	<h1>Account</h1>
        	<button type="button" className="BtnDanger" onClick={handleLogout}>
        		Log Out
        	</button>
      	</div>

      	<table className="AccountTable">
        <tbody>
        	<tr>
        		<th>Username</th>
            		<td> {user?.username}</td>
          	</tr>
          	<tr>
            		<th>ID</th>
            		<td> {user?.id}</td>
          	</tr>
          	<tr>
            		<td colSpan="2" className="PeripheralCell">
              		<section className="PeripheralSection">
                		<h2>Peripheral Access</h2>
                		<button type="button" className="BtnPrimary" onClick={generatePeripheralToken}>
                  			Generate 30-Day Token
                		</button>
                {peripheralToken && (
                  <div className="TokenBox">
                    <p className="TokenWarning">
                      Copy this now. It will not be shown again.
                    </p>
                    <textarea
                      className="TokenOutput"
                      readOnly
                      value={peripheralToken}
                      rows="4"
                    />
                  </div>
                )}
              </section>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default AccountPage;
