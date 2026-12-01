import type {Server} from 'socket.io';import jwt from 'jsonwebtoken';import {config} from '../config.js';import {apply} from '../game/engine.js';import type {Action,GameState} from '../game/types.js';
const games=new Map<string,GameState>(); // TODO: persist to game_states; Redis adapter for multi-instance
export function attachSockets(io:Server){
 io.use((s,next)=>{try{s.data.uid=(jwt.verify(String(s.handshake.auth?.token),config.secret) as any).uid;next()}catch{next(new Error('unauthorized'))}});
 io.on('connection',sock=>{
  sock.on('room:join',(code:string,ack)=>{ /* TODO: verify membership/password, then send full snapshot (reconnect) */ sock.join(code);ack?.({ok:true,state:games.get(code)??null})});
  sock.on('game:action',({room,action}:{room:string;action:Action;key:string},ack)=>{
   // TODO: dedupe by idempotency key, per-room mutex, rate limit, persist event
   try{const next=apply(games.get(room)!,sock.data.uid,action);games.set(room,next);io.to(room).emit('game:state',next);ack?.({ok:true})}catch(e:any){ack?.({ok:false,error:e.message})}});
  sock.on('chat:send',(_m:{room:string;text:string})=>{ /* TODO: rate limit + moderation, broadcast */ });
 });
}
