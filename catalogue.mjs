const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const digest=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
function product(p){
 const {sku,name,category,brand='',description='',image,price,active}=p
 if(!/^[A-Za-z0-9_-]{1,40}$/.test(sku)||typeof sku!=='string'||![name,category,brand,description,image].every(v=>typeof v==='string'&&v.length<=1500)||!name.trim()||!category.trim()||typeof active!=='boolean')throw Error()
 if(!/^\/api\/photo\/[a-f0-9-]{36}$/.test(image)&&new URL(image).protocol!=='https:')throw Error()
 if(price!==null&&(!Number.isFinite(price)||price<0||price>1e10))throw Error()
 return {sku,name,category,brand,description,image,price,active}
}
export default {async fetch(r,{DB,ADMIN_KEY}){
 const {pathname:path,origin}=new URL(r.url)
 const sql=(q,...args)=>args.length?DB.prepare(q).bind(...args):DB.prepare(q)
 try{
 if(path.startsWith('/api/photo/')&&r.method==='GET'){
 const row=await sql('SELECT photo FROM images WHERE id=?',path.slice(11)).first()
 return row?new Response(new Uint8Array(row.photo),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff'}}):new Response(null,{status:404})
 }
 const pub=path==='/api/products'&&r.method==='GET'
 if(!pub){
 if(!ADMIN_KEY||ADMIN_KEY.length<24)return reply({error:'Set ADMIN_KEY first (24+ characters).'},503)
 if(r.method!=='POST'||(r.headers.has('Origin')&&r.headers.get('Origin')!==origin))return reply({error:'Forbidden'},403)
 const a=await digest(r.headers.get('Authorization')||''),b=await digest('Bearer '+ADMIN_KEY)
 if(a.reduce((n,v,i)=>n|(v^b[i]),0))return reply({error:'Invalid admin key.'},401)
 }
 if(pub||path==='/api/list'){
 const rows=await sql("SELECT data FROM products "+(pub?"WHERE json_extract(data,'$.active')=1 ":"")+"ORDER BY updated DESC,sku").all()
 return reply(rows.results.map(x=>JSON.parse(x.data)))
 }
 if(path==='/api/upload'){
 const photo=await r.arrayBuffer(),id=crypto.randomUUID()
 if(photo.byteLength>1000000||new Uint8Array(photo)[0]!==255||new Uint8Array(photo)[1]!==216)return reply({error:'Choose a smaller JPEG.'},400)
 await sql('INSERT INTO images VALUES(?,?)',id,photo).run()
 return reply({url:'/api/photo/'+id})
 }
 if(path==='/api/save'){
 let rows
 try{
 const body=await r.json()
 if(!Array.isArray(body)||!body.length||body.length>100)throw Error()
 rows=body.map(product)
 if(new Set(rows.map(x=>x.sku)).size!==rows.length)throw Error()
 }catch{return reply({error:'Check SKU, name, category, image URL and price. Use 1–100 distinct SKUs.'},400)}
 await DB.batch(rows.map(p=>sql('INSERT OR REPLACE INTO products VALUES(?,?,?)',p.sku,JSON.stringify(p),Date.now())))
 return reply({saved:rows.length})
 }
 return reply({error:'Unknown request'},404)
 }catch{return reply({error:'Database unavailable. Check D1 binding and schema.'},500)}
}}
