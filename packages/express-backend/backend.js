import 'dotenv/config';
import express from "express";
import pg from 'pg'
import cors from "cors";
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

app.listen(port, () => {
	console.log(
		'Open Chess is listening at localhost:8080'
	);
});


