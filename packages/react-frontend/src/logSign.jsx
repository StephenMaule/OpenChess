import { useState } from "react";
import "./logSign.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080";

function LogSign({ onAuthenticated }) {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [email, setEmail] = useState("");
	const [error, setError] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [mode, setMode] = useState("login");

	const handleSubmit = async (event) => {
		event.preventDefault();
		setError("");
		setIsSubmitting(true);

		try {
			const response = await fetch(`${BACKEND_URL}/api/${mode === "login" ? "login" : "adduser"}`,{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify( mode === "login" ? { username, password } : {username, email, password }),
			});
	
			const data = await response.json();
		
			if (!response.ok || !data.token) {
		        	throw new Error(data.error || "Login failed.");
			}
		
			localStorage.setItem("auth_token", data.token);
			onAuthenticated(data.user ?? { username });
	
		}
		catch (err) {
			setError(err.message || "Unable to log in.");
		}
		finally {
			setIsSubmitting(false);
		}
	};

	return (
	<div className="login-overlay" role="dialog" aria-modal="true" aria-labelledby="login-title">
		<form className="login-card" onSubmit={handleSubmit}>
			<h2 id="login-title">{mode === "login" ? "Sign in" : "Create account"}</h2>
			<p>{mode === "login" ? "Log in to continue to OpenChess." : "Create an account to start playing."}</p>
			<label htmlFor="username">Username</label>
			<input id="username" type="text" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />

			{mode === "register" && <>
				<label htmlFor="email">Email</label>
				<input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
			</>}

			<label htmlFor="password">Password</label>
			<input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />

			{error && <p className="login-error">{error}</p>}
			<button type="submit" disabled={isSubmitting}>
				{isSubmitting ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
			</button>
			<button type="button" className="login-switch" onClick={() => {
				setMode(mode === "login" ? "register" : "login");
				setError("");
			}}>
				{mode === "login" ? "Sign up" : "Sign in"}
			</button>
      		</form>
	</div>
	);
}

export default LogSign;
