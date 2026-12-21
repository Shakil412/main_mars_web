// Static Netlify output. No credentials are required or copied.
// Optional CATALOGUE_API_ORIGIN must be the existing public catalogue Worker origin.
import {cpSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
const dir='netlify-public'
rmSync(dir,{recursive:true,force:true})
cpSync('public',dir,{recursive:true})
for(const file of ['admin.html','admin.js','sample.csv'])rmSync(dir+'/'+file,{force:true})
const origin=(process.env.CATALOGUE_API_ORIGIN||'').trim()
if(origin){
 const u=new URL(origin)
 if(u.protocol!=='https:'||u.pathname!=='/'||u.username||u.password||u.search||u.hash)throw Error('CATALOGUE_API_ORIGIN must be an HTTPS origin without path or credentials')
 writeFileSync(dir+'/_redirects','/api/products '+u.origin+'/api/products 200\n/api/photo/* '+u.origin+'/api/photo/:splat 200\n')
 console.log('Netlify will proxy public catalogue reads to '+u.origin)
}else{
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('schema.sql','utf8'))
 const products=db.prepare("SELECT data FROM products WHERE json_extract(data,'$.active')=1 ORDER BY updated DESC,sku").all().map(x=>JSON.parse(x.data))
 db.close()
 writeFileSync(dir+'/catalogue.json',JSON.stringify(products,null,2))
 writeFileSync(dir+'/assets/js/catalogue-config.js','// Static collection examples, not live stock.\nwindow.MARS_CATALOGUE_URL = "/catalogue.json";\n')
 console.log('Static collection mode: original nine collection examples. No D1 writes or live sync.')
}
writeFileSync(dir+'/_headers','/catalogue.json\n  Content-Type: application/json; charset=utf-8\n/sitemap.xml\n  Content-Type: application/xml; charset=utf-8\n/robots.txt\n  Content-Type: text/plain; charset=utf-8\n')
console.log('Built '+dir)
