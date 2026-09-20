import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const { MONGODB_URI } = process.env;

mongoose.set("debug", true);
mongoose.connect( MONGODB_URI + "users").catch((error) => console.log(error));

const app = express();
const port = 8000;

app.use(express.json());

app.get("/", (req, res) => {
	res.send("Open Chess!!!");
});

app.listen(port, () => {
	console.log(
		'Open Chess is listening at http://localhost:${port}'
	);
});


