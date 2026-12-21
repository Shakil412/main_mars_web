// Run with Node 22.13+ (built-in SQLite). No live database is touched.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const worker = (await import('data:text/javascript;base64,'+readFileSync(new URL('./worker.js',import.meta.url)).toString('base64'))).default;
const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE customers (
id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id TEXT NOT NULL UNIQUE,
name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, email TEXT NOT NULL COLLATE NOCASE UNIQUE,
birth_date TEXT, password_hash TEXT NOT NULL, email_verified INTEGER DEFAULT 0,
status TEXT NOT NULL DEFAULT 'active', created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,last_login DATETIME);
CREATE TABLE sessions(id INTEGER PRIMARY KEY AUTOINCREMENT,customer_id INTEGER NOT NULL,
token_hash TEXT NOT NULL UNIQUE,created_at DATETIME DEFAULT CURRENT_TIMESTAMP,expires_at DATETIME NOT NULL,
FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE CASCADE);
`);
db.exec(readFileSync(new URL('./auth-migration.sql',import.meta.url),'utf8'));
const binding={
 prepare(sql){const stmt=db.prepare(sql);let params=[];return {
   bind(...values){params=values;return this;},
   async first(){return stmt.get(...params)||null;},
   async run(){return stmt.run(...params);}
 };},
 async batch(stmts){db.exec('BEGIN');try{const results=[];for(const stmt of stmts)results.push(await stmt.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}
};
const env={DB:binding,AUTH_PEPPER:'test-only-secret-not-for-deployment-'+'x'.repeat(32)};
const ctx={waitUntil(p){p.catch(()=>{});}};
async function req(path,method='GET',data,token,origin='https://shakil412.github.io'){
 const response=await worker.fetch(new Request('https://local.test'+path,{method,headers:{Origin:origin,'CF-Connecting-IP':'192.0.2.1',...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(data?{body:JSON.stringify(data)}:{})}),env,ctx);
 return {status:response.status,body:response.status===204?null:await response.json(),headers:response.headers};
}
const customer={name:'Test Customer',phone:'01700000001',email:'TEST@example.com',birth_date:'1998-02-28',password:'test-long-password-123'};
assert.equal((await req('/api/health')).body.authentication_configured,true);
assert.equal((await req('/api/register','OPTIONS')).status,204);
assert.equal((await req('/api/health','GET',null,null,'https://other.test')).status,403);
assert.equal((await req('/api/register','POST',{...customer,birth_date:'1998-02-30'})).status,400);
const reg=await req('/api/register','POST',customer);
assert.equal(reg.status,201);
assert.match(reg.body.customer_id,/^MARS-/);
assert.equal((await req('/api/register','POST',customer)).status,409);
assert.equal((await req('/api/register','POST',{...customer,email:'other@example.com',phone:'+8801700000001'})).status,409);
const row=db.prepare('SELECT * FROM customers').get();
assert.equal(row.email,'test@example.com');
assert.notEqual(row.password_hash,customer.password);
assert.equal((await req('/api/login','POST',{email:customer.email,password:'bad-password'})).status,401);
const login=await req('/api/login','POST',{email:customer.email,password:customer.password});
assert.equal(login.status,200);
assert.equal(login.body.customer.name,customer.name);
assert.equal(login.body.customer.password_hash,undefined);
const token=login.body.token;
assert.notEqual(db.prepare('SELECT token_hash FROM sessions').get().token_hash,token);
assert.equal((await req('/api/me','GET',null,token)).status,200);
assert.equal((await req('/api/me')).status,401);
db.prepare("UPDATE customers SET status='suspended'").run();
assert.equal((await req('/api/me','GET',null,token)).status,401);
db.prepare("UPDATE customers SET status='active'").run();
assert.equal((await req('/api/logout','POST',null,token)).status,200);
assert.equal((await req('/api/me','GET',null,token)).status,401);
for(let i=0;i<6;i++) assert.equal((await req('/api/login','POST',{email:customer.email,password:'wrong'})).status,401);
assert.equal((await req('/api/login','POST',{email:customer.email,password:'wrong'})).status,429);
console.log('PASS: health, CORS, validation, registration, duplicates, password hash, login, profile, suspension, logout, rate limit');
