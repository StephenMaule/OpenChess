
const bcrypt = require(`bcrypt`);
const jwt = require(`jsonwebtoken`);

function login(req, res){
	//get the submitted username and password
	const {username, password} = req.body;

	//get user from db
	const findUserQuery = `SELECT 1 FROM "users" WHERE "username" = ${username}`;

	const user = pool.query 
};

export default login
