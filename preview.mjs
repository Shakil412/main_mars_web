import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import worker from './catalogue.mjs'
const db=new DatabaseSync('preview.sqlite')
db.exec(readFileSync('schema.sql','utf8'))
const DB={
 prepare(q){const s=db.prepare(q);let args=[]
 return {bind(...a){args=a;return this},run(){return s.run(...args)},first(){return s.get(...args)},all(){return {results:s.all(...args)}}}},
 batch(arr){db.exec('BEGIN');try{arr.forEach(s=>s.run());db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
}
const ADMIN_KEY=randomBytes(24).toString('hex')
createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://127.0.0.1:8787')
 if(url.pathname.startsWith('/api/')){
 const chunks=[];for await(const chunk of req)chunks.push(chunk)
 const result=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}),{DB,ADMIN_KEY})
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));return
 }
 const path=url.pathname==='/'?'/index.html':url.pathname
 if(!/^\/[\w./-]+$/.test(path)||path.includes('..'))throw Error()
 const data=readFileSync('public'+path)
 res.setHeader('Content-Type',({js:'text/javascript',html:'text/html',css:'text/css',csv:'text/csv',txt:'text/plain; charset=utf-8',xml:'application/xml; charset=utf-8',json:'application/json'})[path.split('.').pop()]||'application/octet-stream')
 res.end(data)
 }catch{res.writeHead(404);res.end()}
}).listen(8787,'127.0.0.1',()=>console.log('http://127.0.0.1:8787/admin.html\n'+ADMIN_KEY))
