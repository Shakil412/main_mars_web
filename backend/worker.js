// MARS Express customer API. Bind D1 as DB and set AUTH_PEPPER as a secret.
const DEFAULT_ORIGINS = 'https://shakil412.github.io';
const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
const random = count => hex(crypto.getRandomValues(new Uint8Array(count)));
const sha = async value => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail = (message,status=400) => json({success:false,message},status);
const publicFields = 'customer_id,name,phone,email,birth_date,status,created_at,last_login';
const pepperOK = env => typeof env.AUTH_PEPPER === 'string' && env.AUTH_PEPPER.length >= 32;
async function passwordHash(password,salt,pepper) {
  const secretKey = await crypto.subtle.importKey('raw',encoder.encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const prehash = await crypto.subtle.sign('HMAC',secretKey,encoder.encode(password));
  const key = await crypto.subtle.importKey('raw',prehash,'PBKDF2',false,['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256);
  return hex(bits);
}
function equal(a,b) {
  if (a.length !== b.length) return false;
  let diff=0;
  for(let i=0;i<a.length;i++) diff |= a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
function emailOf(value){return typeof value==='string'?value.trim().toLowerCase():'';}
function validEmail(email){return email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);}
function validPassword(p){return typeof p==='string' && p.length>=12 && p.length<=128;}
function phoneOf(value){
  if(typeof value!=='string'||!/^[+\d\s().-]+$/.test(value)) return '';
  let phone=value.replace(/[^\d+]/g,'');
  if(phone.startsWith('00')) phone='+'+phone.slice(2);
  if(/^01\d{9}$/.test(phone)) phone='+88'+phone;
  if(/^8801\d{9}$/.test(phone)) phone='+'+phone;
  return /^\+?[1-9]\d{6,14}$/.test(phone)?'+'+phone.replace(/^\+/,''):'';
}
function validBirth(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date=new Date(value+'T00:00:00Z');
  return !isNaN(date)&&date.toISOString().slice(0,10)===value&&value>='1900-01-01'&&value<=new Date().toISOString().slice(0,10);
}
async function limit(env,key,max,seconds){
  const now=Math.floor(Date.now()/1000);
  const rateKey=await sha(key);
  const row=await env.DB.prepare(`INSERT INTO auth_rate_limits(rate_key,hits,expires_at)
  VALUES (?,1,?) ON CONFLICT(rate_key) DO UPDATE SET
  hits=CASE WHEN expires_at<=? THEN 1 ELSE hits+1 END,
  expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
  RETURNING hits`).bind(rateKey,now+seconds,now,now).first();
  return row.hits<=max;
}
async function readBody(request){
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||'')) return null;
  if(Number(request.headers.get('Content-Length'))>8192) return null;
  const reader=request.body?.getReader();
  if(!reader) return null;
  let size=0;const decoder=new TextDecoder();let raw='';
  try {
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return null;}raw+=decoder.decode(value,{stream:true});}
    raw+=decoder.decode();
    const obj=JSON.parse(raw);return obj && typeof obj==='object'&&!Array.isArray(obj)?obj:null;
  }catch{return null;}
}
async function tokenHash(request){
  const token=(request.headers.get('Authorization')||'').match(/^Bearer ([a-f0-9]{64})$/);
  return token?sha(token[1]):null;
}
async function authenticate(request,env){
  const hash=await tokenHash(request);
  if(!hash)return null;
  return env.DB.prepare(`SELECT c.customer_id,c.name,c.phone,c.email,c.birth_date,c.status,c.created_at,c.last_login
    FROM sessions s JOIN customers c ON s.customer_id=c.id
    WHERE s.token_hash=? AND s.expires_at>CURRENT_TIMESTAMP AND c.status='active'`).bind(hash).first();
}
async function route(request,env,ctx){
  const path=new URL(request.url).pathname;
  const method=request.method;
  if(method==='GET'&&path==='/api/health'){
    await env.DB.prepare('SELECT 1 FROM customers LIMIT 1').first();
    await env.DB.prepare('SELECT 1 FROM sessions LIMIT 1').first();
    await env.DB.prepare('SELECT 1 FROM auth_rate_limits LIMIT 1').first();
    return json({success:true,message:'MARS Express API is running',database:'Connected',authentication_configured:pepperOK(env)});
  }
  if(method==='GET'&&path==='/')return json({success:true,message:'MARS Express Backend API'});
  if(!pepperOK(env))return fail('Account service is not configured.',503);
  if(method==='GET'&&path==='/api/me'){
    const customer=await authenticate(request,env);
    return customer?json({success:true,customer}):fail('Please log in again.',401);
  }
  if(method==='POST'&&path==='/api/logout'){
    const hash=await tokenHash(request);
    if(hash)await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(hash).run();
    return json({success:true,message:'Logged out.'});
  }
  if(method!=='POST'||!['/api/register','/api/login'].includes(path))return fail('Endpoint not found.',404);
  const body=await readBody(request);
  if(!body)return fail('Invalid request.');
  const ip=request.headers.get('CF-Connecting-IP')||'unknown';
  const email=emailOf(body.email);
  const password=body.password;
  if(!validEmail(email)||typeof password!=='string'||password.length>128||!password.length)return fail('Enter a valid email and password.');
  if(!await limit(env,path+':ip:'+ip,path==='/api/register'?8:30,900))return fail('Too many attempts. Try again in 15 minutes.',429);
  if(!await limit(env,path+':email:'+email,path==='/api/register'?4:8,900))return fail('Too many attempts. Try again in 15 minutes.',429);
  // Opportunistic cleanup; errors do not affect the current request.
  if(crypto.getRandomValues(new Uint8Array(1))[0]<8)ctx.waitUntil(env.DB.batch([
    env.DB.prepare('DELETE FROM auth_rate_limits WHERE expires_at<=?').bind(Math.floor(Date.now()/1000)),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at<=CURRENT_TIMESTAMP')
  ]).catch(()=>{}));
  if(path==='/api/register'){
    const name=typeof body.name==='string'?body.name.trim():'';
    const phone=phoneOf(body.phone);
    if(name.length<2||name.length>100||!phone||!validBirth(body.birth_date)||!validPassword(password))return fail('Enter valid details and a password of 12–128 characters. Use an international phone number.');
    const salt=random(16);
    const hash=await passwordHash(password,salt,env.AUTH_PEPPER);
    const id='MARS-'+random(8).toUpperCase();
    try{
      await env.DB.prepare('INSERT INTO customers(customer_id,name,phone,email,birth_date,password_hash) VALUES(?,?,?,?,?,?)')
        .bind(id,name,phone,email,body.birth_date,'pbkdf2-sha256-v1$'+salt+'$'+hash).run();
    }catch(error){
      if(/unique constraint/i.test(String(error)))return fail('An account may already exist with these details. Try logging in or contact support.',409);
      throw error;
    }
    return json({success:true,message:'Membership created. Please log in.',customer_id:id},201);
  }
  const row=await env.DB.prepare('SELECT id,password_hash,status FROM customers WHERE email=?').bind(email).first();
  const parts=(row?.password_hash||'').split('$');
  const formatOK=parts[0]==='pbkdf2-sha256-v1'&&/^[a-f0-9]{32}$/.test(parts[1]||'')&&/^[a-f0-9]{64}$/.test(parts[2]||'');
  const computed=await passwordHash(password,formatOK?parts[1]:'00000000000000000000000000000000',env.AUTH_PEPPER);
  const matches=equal(computed,formatOK?parts[2]:'0'.repeat(64));
  if(!row||!formatOK||!matches||row.status!=='active')return fail('Invalid email or password, or account unavailable.',401);
  const token=random(32);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions(customer_id,token_hash,expires_at) VALUES(?,?,datetime('now','+2 hours'))").bind(row.id,await sha(token)),
    env.DB.prepare('UPDATE customers SET last_login=CURRENT_TIMESTAMP WHERE id=?').bind(row.id)
  ]);
  const customer=await env.DB.prepare('SELECT '+publicFields+' FROM customers WHERE id=?').bind(row.id).first();
  return json({success:true,message:'Logged in.',token,customer});
}
export default {
  async fetch(request,env,ctx){
    const origin=request.headers.get('Origin');
    const allowed=(env.ALLOWED_ORIGINS||DEFAULT_ORIGINS).split(',').map(s=>s.trim());
    if(origin&&!allowed.includes(origin))return fail('Website origin not allowed.',403);
    let response;
    try{
      if(request.method==='OPTIONS')response=new Response(null,{status:204});
      else response=await route(request,env,ctx);
    }catch(e){
      console.error('Account API error',e?.name||'Error');
      response=fail('Account service temporarily unavailable.',500);
    }
    const headers=new Headers(response.headers);
    if(origin){headers.set('Access-Control-Allow-Origin',origin);headers.set('Vary','Origin');}
    headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization');
    headers.set('Cache-Control','no-store');
    return new Response(response.body,{status:response.status,headers});
  }
};
