import express from 'express';import http from 'http';import path from 'path';import helmet from 'helmet';import rateLimit from 'express-rate-limit';import cookieParser from 'cookie-parser';import {Server} from 'socket.io';import {fileURLToPath} from 'url';
import {config} from './config.js';import {attachSockets} from './sockets/index.js';
const app=express();app.set('trust proxy',1);app.use(helmet({contentSecurityPolicy:false}),express.json({limit:'50kb'}),cookieParser());
app.use('/api',rateLimit({windowMs:60_000,limit:120}));
app.get('/health',(_q,r)=>{r.json({ok:true})});
// TODO routes: /api/auth (guest, register, login), /api/rooms (create, search, join by code), /api/profile, /api/stats, /api/matches
const dist=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../client/dist');
app.use(express.static(dist));app.get('*',(_q,r)=>r.sendFile(path.join(dist,'index.html')));
const server=http.createServer(app);const io=new Server(server,{cors:{origin:config.origin}});attachSockets(io);
server.listen(config.port,()=>console.log('listening',config.port));
