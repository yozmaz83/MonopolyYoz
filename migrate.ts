import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {pool} from './pool.js';
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../migrations');
await pool.query('create table if not exists _migrations(name text primary key, at timestamptz default now())');
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()){
 const {rowCount}=await pool.query('select 1 from _migrations where name=$1',[f]); if(rowCount)continue;
 const c=await pool.connect();try{await c.query('begin');await c.query(fs.readFileSync(path.join(dir,f),'utf8'));await c.query('insert into _migrations(name) values($1)',[f]);await c.query('commit');console.log('applied',f)}catch(e){await c.query('rollback');throw e}finally{c.release()}}
await pool.end();
