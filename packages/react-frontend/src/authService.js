import {setStoreValue} from 'pulsy';
import axios from 'axios';

const API_URL = import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080/api";


export const login = async (username, password) => {
	try{
		//set formated json with username and password to the login route
		const response = await axios.post(`${API_URL}/login`, {username, password});
		const {token} = response.data;

		//retrieve and store the auth_token
		localStorage.setItem("auth_token", token);

		setStoreValue('auth', {token, user: {username}});

		return true;
	}	
	catch (err){
		console.error(err);
		return false;
	}
};

//puhes the front ends validation request to the backend
export const validateToken = async() => {
	try{
		const response = await axios.get(`${API_URL}/validate`);
		const user= response.data.user;

		setStoreValue('auth', {user, token: localStorage.getItem('auth_token')});
		return true;
	}
	catch(err){
		console.error('Token vlaidation failed', err);
		return false;
	}
};

//logs out the user by removing auth
export const logout = () => {
	setStoreValue('auth', {user: null, token: null});
	localStorage.removeItem('pulsy_auth');
};
