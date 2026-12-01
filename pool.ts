import pg from 'pg';import {config} from '../config.js';
export const pool=new pg.Pool({connectionString:config.db,ssl:process.env.NODE_ENV==='production'?{rejectUnauthorized:false}:undefined});
