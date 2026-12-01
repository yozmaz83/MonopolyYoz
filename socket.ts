import {io} from 'socket.io-client';
export const connect=(token:string)=>io({auth:{token},reconnection:true,reconnectionDelayMax:4000});
