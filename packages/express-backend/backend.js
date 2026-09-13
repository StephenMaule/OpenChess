import express from "express";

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
