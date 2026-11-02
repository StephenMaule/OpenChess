import 'dotenv/config';
import express from "express";
import pg from 'pg'
import cors from "cors";
import bcrypt from "bcrypt";
import './validateMove.js'

//console.log(process.env.CONNECTION_URL);
const port = 8080;


const conStr = "postgresql://postgres:OpenChess73@localhost:5432/OpenChessDB";
const { Pool } = pg;
const pool = new Pool({
	connectionString: conStr,
});

//connectionString:/*process.env.CONNECTION_URL,*/
const app = express();

//app.use(cors({origin: "http://localhost:5173",}));
app.use(cors());

app.use(express.json());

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
			success:true
			data:ret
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
			return res.status.(404).json({ error: 'User Stats Not Found!' });
		}
		
		return res.json({
			success: true
			data: ret
		})
	}
	catch(err){
		console.error(err);
		res.status(500).json({ error: 'User Stats Request Failed!'});

	}
});

api.post("/api/adduser", async (req, res) =>
	try {
		//user will need to provide a username, a password, and an email
		const { username, password, email } = req.body;

		//ONLY TIME PASSWORD SHOULD BE HASHED IS BEFORE ITS HASHED IN THIS FUNC
		const passHash = await bcrypt.hash(password, 12);
		const formatedEmail = email.trim().tolower(); //format

		const publicQuery = `INSERT INTO "users" (user_id, username, created_at) VALUES (DEFUALT,  ${username}, DEFUALT ) RETURNING "user_id"`;
		
		const user_id = pool.query(publicQuery);
		if(user_id.length === 0){
			return res.status(404).json({ error: 'User Add Failed!'});
		}

		const privateQuery = `INSERT INTO "private_user_info" (user_id, email, password_hash) VALUES (${user_id},  ${formatedEmail}, ${passHash})`;


		const privateResponse = pool.query(privateQuery);
		if(privateResponse.length === 0){
			return res.status(404).json({ error: 'User Add Failed!'});
		}

		return res.json({ 
			success: true
			data: 'User Created!'
		});

	}
	catch (err){
		console.error(err);
		res.status(500).json({ error: 'Add User Request Failed!'});
	}
});

app.listen(port, () => {
	console.log(
		'Open Chess is listening at localhost:8080'
	);
});


