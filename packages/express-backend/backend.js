import 'dotenv/config';
import express from "express";
import pg from 'pg'
import cors from "cors";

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

app.get("/api/newGame", async (req, res) => {
	try {

	const query = 'SELECT * FROM "gamestate" WHERE "gameid" = 0';
	const { rows } = await pool.query(query);
	
	if (rows.length === 0) {
  		return res.status(404).json({ error: "Game was not found" });
	}

	res.json({
		success: true,
		data: rows
	});
	}
	catch (err) {
   	 console.error(err);
    	 res.status(500).json({ error: 'Database query failed' });
  	}
});

app.listen(port, () => {
	console.log(
		'Open Chess is listening at localhost:8080'
	);
});


