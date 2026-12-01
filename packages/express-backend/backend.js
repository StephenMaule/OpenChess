import 'dotenv/config';
import express from "express";
import pg from 'pg'
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"
import './validateMove.js'

const port = 8080;

const JWT_SECRET = process.env.JWT_SECRET;

const conStr = process.env.CONNECTION_URL;
const { Pool } = pg;
const pool = new Pool({
	connectionString: conStr,
});

const app = express();

app.use(express.json());
app.use(cors());


app.put("/api/updateGame", async (req, res) => {
	try{
		//Expecting new move state, need to query database for old state
		//then can pass off to a validation middleware and if passes can
		//then make an update query to the PSQL DB

		const { gameid, newMoveData} = req.body;

		const oldGameQuery = `SELECT * FROM "gamestate" WHERE "gameid" = ${gameid}`;
		const { rows } = await pool.query(oldGameQuery);
		
		if (rows.length === 0) {
  			return res.status(404).json({ error: "Game was not found" });
		}

		//Game was found, now check old state vs new state

		if(validateMove(rows[0].state, newMoveData) === 1){
			//valid move
			const updateQuery = `UPDATE "gamestate" SET state=${newMoveData} WHERE "gameid" = ${gameid}`;	
			const { retRows } = await pool.query(updateQuery);
			
			return res.json({
				success: true
			});
		}
		else{ 
			//invalid move
			res.status(400).json({ error: "Invalid Move!"});
		}


		

	}
	catch (err) {
         console.error(err);
         res.status(500).json({ error: 'Game Update Failed!' });
        }

});

app.get("/api/getGame", async (req, res) => {
	try {

	const gameid = req.body;
	const query = `SELECT * FROM "gamestate" WHERE "gameid" = ${gameid}`;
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
    	 res.status(500).json({ error: 'Game Request Failed!' });
  	}
});

app.get("/api/newGame", async (req, res) => {
	try {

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

app.post("/api/adduser", async (req, res) => {
	try {
		//user will need to provide a username, a password, and an email
		const { username, password, email } = req.body;

		//ONLY TIME PASSWORD SHOULD BE HASHED IS BEFORE ITS HASHED IN THIS FUNC
		const passHash = await bcrypt.hash(password, 12);
		const formatedEmail = email.trim().toLowerCase(); //format

		const publicQuery = `INSERT INTO users (username)
		VALUES ($1) RETURNING user_id, username`;
		
		const users = await pool.query(publicQuery, [username]);
		const user = users.rows[0];
		if(!user){
			return res.status(404).json({ error: 'User Add Failed!'});
		}

		const privateQuery = `INSERT INTO private_user_info (user_id, email, password_hash) VALUES ($1, $2, $3)`;
		

		const privateResponse = await pool.query(privateQuery, [user.user_id, formatedEmail, passHash]);

		if(privateResponse.length === 0){
			return res.status(404).json({ error: 'User Add Failed!'});
		}
		
		const token = jwt.sign(
			{id: user.user_id, username: user.username},
			JWT_SECRET,
			{expiresIn: "1h"}
		);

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


app.get("/api/getLeaderboard", async (req, res) => {
	try{
		 const leaderboardQuery = `SELECT 10 FROM "user_stats" VALUES ()`
	}
	catch (err) {
		console.error(err);
		res.status(500).json({errpr: 'Get Leaderboard failed!'});
	}

});

app.post("/api/login", (req, res) => {
        try {
		//get the submitted username and password
	        const {username, password} = req.body;
	
	        const findUserQuery = `SELECT 1 FROM "users" WHERE "username" = ${username}`;
	
       		const user = pool.query(findUserQuery);
		if(user.length === 0){
			return res.status(401).json({ error: 'Invalid Credentials'});
		}

		bcrypt.compare(password, user.password, (err, isMatch) => {
			if(isMatch) {
				//limiting JWT tokens to 1 hour
				const token = jwt.sign({ id: user.user_id, username: user.username}, JWT_SECRET, {expiresIn: '1h'});
				return res.json({token});
			}
			else {
				return res.status(401).json({error: 'Invalid Credentials'})
			}
		});
	}
	catch (err) {
		console.error(err);
		return res.status(500).json({ error:'Error logging in!'});
	}

});

app.get("/api/Validate", (req, res) => {
	try{
		const token = req.header('Authorization').replace('Bearer ', '');

		if(!token) {
			return res.status(401).json({ error: 'No User Token Provided' });
		}
		
		try{
			const decoded = jwt.verify(token, JWT_SECRET);
			res.json({user: {id : decoded.id, username: decoded.username}});
		}
		catch (er) {
			res.status(401).json({error: 'Invalid Token!'});
		}
	}
	catch (err) {
		console.error(err);
		return res.status(500).json({error: 'Error Validating User!'});
	}
});

app.listen(port, () => {
	console.log(
		'Open Chess is listening at localhost:8080'
	);
});


