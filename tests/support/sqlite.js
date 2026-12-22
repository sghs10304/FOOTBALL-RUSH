import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../../server/worker.js';
import {origin} from '../../server/api.js';
// Exercise the shipped SQL and trigger against SQLite, emulating only D1's JS envelope.
export function setup(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../../server/migrations/0001_club.sql',import.meta.url),'utf8'));
 const DB={
  prepare(query){return {bind(...values){
   const st=sql.prepare(query);
   return {
    first(){return st.get(...values)||null;},
    run(){return st.run(...values);},
    execute(){
     const results=st.all(...values);
     return {results,meta:sql.prepare('SELECT changes() as changes').get()};
    }
   };
  }};},
  async batch(stmts){
   sql.exec('BEGIN');
   try{const result=stmts.map(st=>st.execute());sql.exec('COMMIT');return result;}
   catch(e){sql.exec('ROLLBACK');throw e;}
  }
 };
 const env={DB};
 async function post(path,token,data={},expected=200){
  const headers={Origin:origin,'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const res=await worker.fetch(new Request('https://local/api/'+path,{method:'POST',headers,body:JSON.stringify(data)}),env);
  const value=await res.json();
  assert.equal(res.status,expected,path+': '+(value.error||'unexpected success'));
  return value;
 }
 return {sql,env,post};
}
