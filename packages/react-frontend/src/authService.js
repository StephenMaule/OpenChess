import {setStoreValue} from 'pulsy';
import axios from 'axios';

const API_URL = ;

export const login = async (username, password) => {
	try{
		const response = await axios.post(`${API_URL}/login`, {username, password});
		const {token} = response.data;

		setStoreValue('auth', {token, user: {username}});

		return true;
	}	
	catch (err){
		console.error(err);
		return false;
	}
};

export const validateToken = async() => {
	try{
		const response = await axios.get(`${API_URL}/validate`);
		const user= response.data.user;

		setStoreValue('auth', {user, token: localStorage.getItem('auth_token')});
		return true;
	}
	catch(err){
		console.error('Token vlaidation failed' err);
		return false;
	}
};

export const logout = () => {
	setStoreValue('auth', {user: null, token: null});
	localStorage.removeItem('pulsy_auth');
};
