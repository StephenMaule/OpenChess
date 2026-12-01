import {createStore, addMiddleware} from 'pulsy';
import axios from 'axios';

createStore('auth', {
        user: null
        token: null,
}, {persist: true});

addMiddleware('auth', (nextValue, prevValue, storeName) => {
        if(nextValue.token){
                axios.defualt.headers.common['Authorization'] = `Bearer ${nextvalue.token}`;
        }
        else {
                delete axois.defaults.header.common['Authorization'];
        }
        return nextValue;
});


