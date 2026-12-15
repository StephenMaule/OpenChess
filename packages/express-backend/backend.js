import 'dotenv/config';
import express from "express";
import pg from 'pg'
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"
import { rateLimit } from 'express-rate-limit'
import {validateMove, isKingInCheck, hasAnyLegalMove} from './validateMove.js'

const port = process.env.PORT || 8080;

const JWT_SECRET = process.env.JWT_SECRET;

const conStr = process.env.CONNECTION_URL;
const { Pool } = pg;
const pool = new Pool({
	connectionString: conStr,
});

const app = express();

app.use(express.json());
app.use(cors());

//Just a starting state to create initial board
const INITIAL_STATE = Buffer.from(
  "0001020304050607" +
  "08090a0b0c0d0e0f" +
  "ffffffffffffffff" +
  "ffffffffffffffff" +
  "ffffffffffffffff" +
  "ffffffffffffffff" +
  "18191a1b1c1d1e1f" +
  "1011121314151617",
  "hex"
);

//this function ensures the next action will be from a logged in user
function requireAuth(req, res, next) {
	const header = req.header("Authorization");
	
	//check for auth indicator
	if (!header?.startsWith("Bearer ")) {
		return res.status(401).json({ error: "Login required." });
	}

	try {
		//Check the JWT token sent agains the JWT secret
		req.user = jwt.verify(
		header.slice("Bearer ".length),
		JWT_SECRET
	);

	//do action...
	next();
	}
	catch {
		return res.status(401).json({ error: "Invalid token." });
	}
}

function blockPeripheral(req, res, next) {
	if (req.user?.scope === "chess:play") {
		return res.status(403).json({
			error: "Peripheral tokens can only view, create, and play in games.",
		});
	}
	next();
}

const limit = rateLimit({
	windowMs: 60 * 1000, // 1min
	max: 120, //120 requests
	standardHeaders: true,
	legacyHeaders: false,
	message: {error: "Too many requests!!!"},
});

const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000, // 15 min
        max: 15, //15 requests
        standardHeaders: true,
        legacyHeaders: false,
        message: {error: "Too many login attempts. Please try again in 15 minutes."},
});

app.use("/api", limit); //limit ALL APIs to 120 requests a min to minimalize flooding damage

//This API route updates a already created game
//Auth IS required
app.put("/api/updateGame", requireAuth, async (req, res) => {
	try {
		//get new data
		const {newMoveData} = req.body;
		const gameid = Number(req.body.gameid);

		//basic board validity check (NOT MOVE CHECK)
		const validBoard =
			Array.isArray(newMoveData) && 
			newMoveData.length === 64 &&
			newMoveData.every((value) => Number.isInteger(value) &&value >= 0 && value <= 255);

	if (!Number.isInteger(gameid) || !validBoard) {
		return res.status(400).json({error: "Expected a game ID and a 64-square board.",});
	}

	//query the game by these two players
	const { rows } = await pool.query(
	`SELECT state, player1id, player2id, turn_player_id, status
	FROM gamestate
	WHERE gameid = $1`,
	[gameid]
	);

	if (rows.length === 0) {
		return res.status(404).json({error: "Game was not found.",});
	}

	const game = rows[0];

	//ONLY if the game isnt done should we update it
	if (game.status !== "in_progress") {
	  return res.status(400).json({ error: "This game has already ended.",});
	}

	//check if requester is player1/2 and is their turn
	const requesterId = Number(req.user.id);

	const player1id = Number(game.player1id);
	const player2id = Number(game.player2id);
	const turnPlayerId = Number(game.turn_player_id);

	if (requesterId !== player1id && requesterId !== player2id) {
		return res.status(403).json({error: "You are not a player in this game.",});
	}

	if (requesterId !== turnPlayerId) {
		return res.status(403).json({error: "It is not your turn.",});
	}

	const oldBoard = Uint8Array.from(game.state);
	const proposedBoard = Uint8Array.from(newMoveData);

	//get the square the piece moved from (square where old is populated and new is empty)
	const fromSquare = Array.from({ length: 64 }, (_, i) => i).find((square) =>
    		oldBoard[square] !== 255 &&
    		proposedBoard[square] === 255
	);

	if (fromSquare === undefined) {
		return res.status(400).json({ error: "Invalid move." });
	}

	//get piece id
	const movedPiece = oldBoard[fromSquare];
	const movedWhitePiece = movedPiece >= 0x10 && movedPiece <= 0x1F;
	const requesterIsWhite = requesterId === player1id;

	if (movedWhitePiece !== requesterIsWhite) {
		return res.status(403).json({error: "You may only move your own pieces.",});
	}

	//THIS is where the actual move is validated with the middleware
	if (!validateMove(rows[0].state, newMoveData)) {
		return res.status(400).json({error: "Invalid move.",});
	}

	const nextPlayerId = turnPlayerId === player1id ? player2id : player1id;
	
	const opponentIsWhite = !requesterIsWhite;

	//checks if the game should end (check and no other moves)
	const opponentInCheck = isKingInCheck(
	  proposedBoard,
	  opponentIsWhite
	);
	
	const opponentHasLegalMove = hasAnyLegalMove(
	  proposedBoard,
	  opponentIsWhite
	);
	
	let nextStatus = "in_progress";
	let winnerId = null;
	let playerForNextTurn = nextPlayerId;
	
	//game over?
	if (opponentInCheck && !opponentHasLegalMove) {
	  nextStatus = "completed";
	  winnerId = requesterId;
	  playerForNextTurn = null;
	}
	
	//game draw?
	if (!opponentInCheck && !opponentHasLegalMove) {
	  nextStatus = "draw";
		playerForNextTurn = null;
	}

	//otherwise update the game
	const { rows: updatedRows } = await pool.query(
	  `UPDATE gamestate
	   SET
	     state = $1,
	     turn_player_id = $2,
	     status = $3,
	     winnerid = $4
	   WHERE gameid = $5
	   RETURNING *`,
	  [
	    Buffer.from(newMoveData),
	    playerForNextTurn,
	    nextStatus,
	    winnerId,
	    gameid,
	  ]
	);

	//if the game is over determine winner and loser
	if (nextStatus === "completed") {
  		const loserId = winnerId === player1id ? player2id : player1id;
	
  	// Simple rating system: +16 winner, -16 loser.
	await pool.query(
	    `INSERT INTO user_stats (user_id, wins, games_played, rating)
	     VALUES ($1, 1, 1, 1216)
	     ON CONFLICT (user_id)
	     DO UPDATE SET
	     wins = user_stats.wins + 1,
	     games_played = user_stats.games_played + 1,
	     rating = user_stats.rating + 16`,
	    [winnerId]
	  );

	await pool.query(
	    `INSERT INTO user_stats (user_id, losses, games_played, rating)
	     VALUES ($1, 1, 1, 1184)
	     ON CONFLICT (user_id)
	     DO UPDATE SET
	     losses = user_stats.losses + 1,
	     games_played = user_stats.games_played + 1,
	     rating = GREATEST(0, user_stats.rating - 16)`,
	    [loserId]
	  );
	}

	if (nextStatus === "draw") {
	  for (const playerId of [player1id, player2id]) {
	    await pool.query(
	      `INSERT INTO user_stats (user_id, draws, games_played, rating)
	       VALUES ($1, 1, 1, 1200)
	       ON CONFLICT (user_id)
	       DO UPDATE SET
	       draws = user_stats.draws + 1,
	       games_played = user_stats.games_played + 1`,
	      [playerId]
	    );
	  }
	}

	return res.json({
		success: true,
		data: updatedRows[0],
	});
	}
	catch (err) {
		console.error(err);
		return res.status(500).json({error: "Game update failed.",});
  	}
});

//get a specific game from an id (example /api/getGame/52)
app.get("/api/getGame/:gameid", requireAuth, async (req, res) => {
	try {
		const gameid = Number(req.params.gameid);

		if (!Number.isInteger(gameid)) {
			return res.status(400).json({ error: "Invalid game ID." });
		}
	
		//try to pull the game from db
		const { rows } = await pool.query(`SELECT * FROM gamestate WHERE gameid = $1`, [gameid]);
	
		if (rows.length === 0) {
			return res.status(404).json({ error: "Game was not found." });
		}

		const game = rows[0];
		const requesterId = Number(req.user.id);
	
		//require the game to be for this user (or opponent)
		if (requesterId !== Number(game.player1id) && requesterId !== Number(game.player2id)) {
  			return res.status(403).json({error: "You are not a player in this game.",});
		}

		return res.json({success: true, data: rows[0],});
	
	} 
	catch (err) {console.error(err);
		return res.status(500).json({error: "Game request failed.",});
	}
});

/*
//>>DEPRECATED<<
//Creates a new game entry in the DB
app.get("/api/newGame", async (req, res) => {
	try {
		//get the fake starting pos game from the db 
		const query = 'SELECT * FROM "gamestate" WHERE "gameid" = 0';
		const { rows } = await pool.query(query);
	
	if (rows.length === 0) {
  		return res.status(404).json({ error: "Game was not found" });
	}

	return res.json({
		success: true,
		data: rows
	});
	}
	catch (err) {
   	 console.error(err);
    	 res.status(500).json({ error: 'New Game Request Failed!' });
  	}
});
*/

//obtains the public user information like username and user_id
app.get("/api/users", async (req, res) => {
	try{
		const uidx = req.body; 
		const query = `SELECT 1 FROM "users" WHERE "user_id" = ${uidx}`;
		const ret = await pool.query(query);

		if(ret.length === 0) {
			return res.status(404).json({ error: "User not Found!" });
		}

		return res.json({
			success: true,
			data: ret
		});
	}
	catch(err) {
		console.error(err);
		res.status(500).json({ error: 'User Requst Failed!' });
	}
});

//gets public user stat information like, win/loss, rating, etc
app.get("/api/user_stats", async (req, res) => {
	try{
		const uidx = req.body;
		const query = `SELECT 1 FROM "user_stats" WHERE "user_id" = ${uidx}`;
		const ret = await pool.query(query);

		if(ret.length === 0){
			return res.status(404).json({ error: 'User Stats Not Found!' });
		}
		
		return res.json({
			success: true,
			data: ret
		})
	}
	catch(err){
		console.error(err);
		res.status(500).json({ error: 'User Stats Request Failed!'});

	}
});

//Creates a new user in the DB
app.post("/api/adduser", authLimiter, async (req, res) => {
	try {
		//user will need to provide a username, a password, and an email
		const { username, password, email } = req.body;

		//ONLY TIME PASSWORD SHOULD BE HASHED IS BEFORE ITS HASHED IN THIS FUNC
		const passHash = await bcrypt.hash(password, 12);
		const formatedEmail = email.trim().toLowerCase(); //format

		//set public information for users table
		const publicQuery = `INSERT INTO users (username)
		VALUES ($1) RETURNING user_id, username`;
		
		const users = await pool.query(publicQuery, [username]);
		const user = users.rows[0];
		if(!user){
			return res.status(404).json({ error: 'User Add Failed!'});
		}

		//set private user info like password hash
		const privateQuery = `INSERT INTO private_user_info (user_id, email, password_hash) VALUES ($1, $2, $3)`;
		
		const privateResponse = await pool.query(privateQuery, [user.user_id, formatedEmail, passHash]);

		if(privateResponse.length === 0){
			return res.status(404).json({ error: 'User Add Failed!'});
		}
		
		//set JWT token (expires in 1 hour)
		const token = jwt.sign(
			{id: user.user_id, username: user.username},
			JWT_SECRET,
			{expiresIn: "1h"}
		);
		
		//send back their username and the token to store in local storage
		return res.status(201).json({ 
			token,
			user: {
				id: user.user_id,
				username: user.username
			},
		});

	}
	catch (err){
		console.error(err);
		res.status(500).json({ error: 'Add User Request Failed!'});
	}
});

//Gets leaderboard information
app.get("/api/getLeaderboard", async (req, res) => {
	try {
		const { rows } = await pool.query(
		`SELECT
		u.username,
		s.wins,
		s.losses,
		s.draws,
		s.rating
		FROM user_stats s
		JOIN users u ON u.user_id = s.user_id
		ORDER BY s.rating DESC, s.wins DESC
		LIMIT 10`
    		);

		return res.json({
			success: true,
			data: rows,
		});
	} 
	catch (err) {
	console.error(err);
	 
	return res.status(500).json({error: "Could not load leaderboard.",});
  	}
});

//logs a user into an already created account
app.post("/api/login", authLimiter, async (req, res) => {
	try {
		const { username, password } = req.body;

		if (!username || !password) {
			return res.status(400).json({error: "Username and password are required.",});
		}
		
		//get user they claim to be 
		const { rows } = await pool.query(
		`SELECT
		u.user_id,
		u.username,
		p.password_hash
		FROM users u
		JOIN private_user_info p ON p.user_id = u.user_id
		WHERE lower(u.username) = lower($1)`, [username.trim()]);

		const user = rows[0];

		// Use the same response for nonexistent users and bad passwords
		if (!user) {
			return res.status(401).json({error: "Invalid username or password.",});
		}

	//check if its actually the user (or at least has their password)
	const isMatch = await bcrypt.compare(password, user.password_hash);

	if (!isMatch) {
		return res.status(401).json({error: "Invalid username or password.",});
	}

	//if they are valid, assign 1 hour JWT token
	const token = jwt.sign({id: user.user_id, username: user.username,}, JWT_SECRET, { expiresIn: "1h" });

	return res.json({
		token,
		user: {
			id: user.user_id,
			username: user.username,
      		},});
	}
	catch (err) {
		console.error("Login failed:", err);

		return res.status(500).json({error: "Login failed.",});
	}
});

//route to validate a user
app.get("/api/validate", requireAuth, (req, res) => {
	return res.json({
		user: {
			id: req.user.id,
			username: req.user.username ?? null,
		}
	});

});

//POST games is for creating a new game
app.post("/api/games", requireAuth, async (req, res) => {
	try {
		//get other user
		const { opponentUsername } = req.body;

		if (!opponentUsername?.trim()) {
			return res.status(400).json({error: "Opponent username is required.",});
		}

		//get other user info
		const { rows: opponentRows } = await pool.query(
		`SELECT user_id, username
		FROM users
		WHERE lower(username) = lower($1)`,
		[opponentUsername.trim()]
		);

		const opponent = opponentRows[0];
	
		if (!opponent) {
			return res.status(404).json({error: "Opponent was not found.",});
		}

		if (opponent.user_id === req.user.id) {
			return res.status(400).json({error: "You cannot start a game against yourself.",});
		}
	
		//create a new game with both players on a new INITIAL_STATE board
		const { rows } = await pool.query(
		`INSERT INTO gamestate (player1id, player2id, turn_player_id, state)
		VALUES ($1, $2, $1, $3) RETURNING *`,
		[req.user.id, opponent.user_id, INITIAL_STATE,]
		);
	
		return res.status(201).json({
			success: true,
			data: rows[0],
		});
	}
	catch (err) {
		console.error(err);
	
		return res.status(500).json({error: "Could not create game.",});
	}
});

//GET games retrieves a game rather than creating one
app.get("/api/games", requireAuth, async (req, res) => {
	try {
		//select game where player is playing and game is still going
		const { rows } = await pool.query(
		`SELECT
		gameid,
		player1id,
        	player2id,
        	turn_player_id,
        	status,
        	created_at
        	FROM gamestate
        	WHERE (player1id = $1 OR player2id = $1) AND status = 'in_progress'
        	ORDER BY created_at DESC`,
        	[req.user.id]
        	);

		return res.json({
 			success: true,
			data: rows,
		});
	}
	catch (err) {
		console.error("Could not load games:", err);

		return res.status(500).json({error: "Could not load games.",});
  	}
});

//Generate peripheral tokens
app.post("/api/peripheral-tokens", authLimiter, requireAuth, blockPeripheral, (req, res) => {
  const { deviceName = "Peripheral" } = req.body;

  const token = jwt.sign(
    {
      id: req.user.id,
      device: deviceName,
      scope: "chess:play",
    },
    JWT_SECRET,
    { expiresIn: "30d" }
  );

  return res.json({
    token,
    expiresIn: "30 days",
  });
});

app.listen(port, "0.0.0.0" , () => {
	console.log(
		'Open Chess is listening at localhost:8080'
	);
});


