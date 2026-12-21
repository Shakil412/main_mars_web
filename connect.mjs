import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {createInterface} from 'node:readline/promises'
import {setTimeout as delay} from 'node:timers/promises'
const rl=createInterface({input:process.stdin,output:process.stdout})
const ask=async q=>(await rl.question(q+' Type YES to continue: ')).trim()==='YES'
const state='connection.local.json'
const cfg=fs.existsSync(state)?JSON.parse(fs.readFileSync(state)):{name:'mars-shop-'+randomBytes(4).toString('hex')}
function save(){fs.writeFileSync(state,JSON.stringify(cfg,null,2))}
function run(args,capture=false,input){
 const cmd='npx --yes wrangler@4 '+args
 console.log('> '+cmd)
 const r=spawnSync(cmd,{shell:true,encoding:'utf8',env:{...process.env,NO_COLOR:'1'},input,stdio:[input?'pipe':'inherit',capture?'pipe':'inherit','inherit']})
 if(capture)console.log(r.stdout)
 if(r.status!==0)throw Error('Wrangler failed. Fix the message above and rerun in this folder.')
 return r.stdout||''
}
async function api(path,body){
 const r=await fetch(cfg.url+'/api/'+path,{method:'POST',headers:{Authorization:'Bearer '+key},body})
 if(!r.ok)throw Error('API '+path+' returned '+r.status)
 return r.json()
}
let key
async function main(){
 if(!/^mars-shop-[a-f0-9]{8}$/.test(cfg.name))throw Error('Invalid project name')
 console.log('Cloudflare D1 + public storefront and admin: '+cfg.name)
 if(!await ask('Deploy this catalogue to Cloudflare?'))return
 save()
 run('login')
 if(!cfg.id){
 if(!cfg.started){
 cfg.started=true;save()
 const out=run('d1 create '+cfg.name,true)
 cfg.id=out.match(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/i)?.[0]
 }
 if(!cfg.id){
 const out=run('d1 list',true)
 cfg.id=out.split('\n').find(x=>x.includes(cfg.name))?.match(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/i)?.[0]
 if(!cfg.id){cfg.started=false;save();throw Error('Database not found. Check account and retry.')}
 }
 save()
 }
 if(!/^[a-f0-9-]{36}$/i.test(cfg.id))throw Error('Invalid database ID')
 fs.writeFileSync('wrangler.toml',`name = "${cfg.name}"
main = "catalogue.mjs"
compatibility_date = "2025-06-01"
workers_dev = true
[assets]
directory = "./public"
[[d1_databases]]
binding = "DB"
database_name = "${cfg.name}"
database_id = "${cfg.id}"
`)
 run('d1 execute '+cfg.name+' --remote --file=schema.sql --yes')
 const out=run('deploy',true)
 cfg.url=out.match(new RegExp('https://'+cfg.name+'[.][a-z0-9-]+[.]workers[.]dev','i'))?.[0]||cfg.url
 if(!cfg.url||!new RegExp('^https://'+cfg.name+'[.][a-z0-9-]+[.]workers[.]dev$','i').test(cfg.url))throw Error('Check workers.dev address in Cloudflare and retry.')
 save()
 if(!fs.existsSync('ADMIN-KEY.private.txt'))fs.writeFileSync('ADMIN-KEY.private.txt',randomBytes(24).toString('hex'),{mode:0o600})
 key=fs.readFileSync('ADMIN-KEY.private.txt','utf8').trim()
 if(!/^[a-f0-9]{48}$/.test(key))throw Error('Invalid local admin key file.')
 run('secret put ADMIN_KEY',false,key+'\n')
 let list
 for(let i=0;i<12;i++){
 try{list=await api('list');if(Array.isArray(list))break}catch{}
 await delay(3000)
 }
 if(!Array.isArray(list))throw Error('Could not verify D1. Check Workers URL and retry.')
 const links='Shop: '+cfg.url+'/\nAdmin: '+cfg.url+'/admin.html\n'
 console.log(links+'Verified D1. Keep ADMIN-KEY.private.txt private.')
 fs.writeFileSync('LIVE-LINKS.txt',links)
 if(fs.existsSync('preview.sqlite')&&!cfg.copied&&await ask('Copy local products including hidden items and photos? Matching live SKUs will be replaced. Visible products will be public.')){
 const db=new DatabaseSync('preview.sqlite',{readOnly:true})
 const rows=db.prepare('SELECT data FROM products').all().map(r=>JSON.parse(r.data))
 for(const p of rows){
 if(p.image.startsWith('/api/photo/')){
 const photo=db.prepare('SELECT photo FROM images WHERE id=?').get(p.image.slice(11))?.photo
 if(!photo)throw Error('Missing photo for '+p.sku)
 p.image=(await api('upload',photo)).url
 }
 }
 for(let i=0;i<rows.length;i+=50)await api('save',JSON.stringify(rows.slice(i,i+50)))
 db.close();cfg.copied=true;save()
 }
 const live=await (await fetch(cfg.url+'/api/products')).json()
 if(!Array.isArray(live))throw Error('Check public catalogue')
 console.log('Connected. Live products: '+live.length+'\n'+links)
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>rl.close())
