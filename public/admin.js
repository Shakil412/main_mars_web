const el=id=>document.getElementById(id), form=el('editor'), fields=form.elements
let token='',items=[]
async function api(path,data){
 const res=await fetch('/api/'+path,{method:'POST',headers:{Authorization:'Bearer '+token},body:data instanceof Blob?data:JSON.stringify(data)})
 const result=await res.json()
 if(!res.ok)throw Error(result.error)
 return result
}
function node(tag,label){const n=document.createElement(tag);n.textContent=label;return n}
function draw(){
 const term=el('search').value.trim().toLowerCase()
 el('count').textContent='Products · '+items.filter(p=>p.active).length+' live / '+items.length
 el('rows').replaceChildren()
 el('cats').replaceChildren(...Array.from(new Set(items.map(p=>p.category)),c=>node('option',c)))
 for(const p of items){
 if(![p.sku,p.name,p.category,p.brand].join(' ').toLowerCase().includes(term))continue
 const row=node('article',''),img=new Image(),info=node('div',''),edit=node('button','Edit'),toggle=node('button',p.active?'Hide':'Publish')
 img.loading='lazy';img.src=p.image
 info.append(node('strong',p.name),node('br',''),node('small',[p.sku,p.brand,p.category].filter(Boolean).join(' · ')),node('br',''),node(p.active?'b':'i',(p.active?'Live':'Hidden')+' · '+(p.price===null?'Enquiry':'BDT '+p.price)))
 edit.onclick=()=>openForm(p)
 toggle.onclick=()=>commit([{...p,active:!p.active}]).catch(report)
 row.append(img,info,toggle,edit);el('rows').append(row)
 }
 if(!el('rows').children.length)el('rows').textContent='No products found.'
}
function report(e){el('msg').textContent=e.message}
async function refresh(){items=await api('list');draw()}
async function commit(data){
 await api('save',data)
 el('search').value=''
 await refresh()
 el('msg').textContent=data.length+' product(s) saved.'
}
el('login').onsubmit=async e=>{
 e.preventDefault();token=el('key').value.trim()
 try{await refresh();el('key').value='';el('login').hidden=true;el('desk').hidden=el('exit').hidden=false;el('msg').textContent=''}catch(e){report(e)}
}
el('exit').onclick=()=>location.reload()
el('refresh').onclick=()=>refresh().catch(report)
el('search').oninput=draw
el('add').onclick=()=>openForm()
el('cancel').onclick=()=>el('modal').close()
function openForm(p){
 form.reset();el('err').textContent=''
 el('heading').textContent=p?'Edit product':'Add product'
 fields.sku.readOnly=!!p
 if(p)for(const [k,v] of Object.entries(p)){
 if(k==='active')fields.active.checked=v
 else fields.namedItem(k).value=v??''
 }
 el('modal').showModal()
}
async function upload(file){
 const img=await createImageBitmap(file),canvas=document.createElement('canvas')
 const scale=Math.min(1,1400/Math.max(img.width,img.height))
 canvas.width=img.width*scale;canvas.height=img.height*scale
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height)
 const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.82))
 return (await api('upload',blob)).url
}
function parseProduct(p){
 for(const k in p)p[k]=p[k].trim()
 p.price=p.price===''?null:Number(p.price)
 if(p.price!==null&&!Number.isFinite(p.price))throw Error('Invalid price')
 if(!p.image)throw Error('Choose a photo or enter an image URL.')
 return p
}
form.onsubmit=async e=>{
 e.preventDefault();el('save').disabled=true
 try{
 const p=Object.fromEntries(new FormData(form));p.active=fields.active.checked
 if(!fields.sku.readOnly&&items.some(x=>x.sku===p.sku.trim()))throw Error('SKU already exists. Edit the existing product.')
 if(el('file').files.length)p.image=await upload(el('file').files[0])
 const active=p.active;delete p.active
 await commit([{...parseProduct(p),active}]);el('modal').close()
 }catch(e){el('err').textContent=e.message}finally{el('save').disabled=false}
}
function csv(text){
 const rows=[];let row=[],value='',quoted=false
 for(let i=0;i<text.length;i++){
 const c=text[i]
 if(c==='"'){
 if(quoted&&text[i+1]==='"'){value+='"';i++}else quoted=!quoted
 }else if(!quoted&&(c===','||c==='\n')){
 row.push(value);value=''
 if(c==='\n'){if(row.some(x=>x.trim()))rows.push(row);row=[]}
 }else value+=c
 }
 if(quoted)throw Error('Unclosed quote')
 return rows
}
el('load').onclick=async()=>{
 try{
 const file=el('csv').files[0]
 if(!file)throw Error('Choose a CSV file first.')
 const [keys,...rows]=csv((await file.text()).replace(/\r\n?/g,'\n')+'\n')
 if(keys?.join()!=='sku,name,brand,category,price,image,description,active')throw Error('Use the template headers.')
 const data=rows.map((r,i)=>{
 if(r.length!==8||!/^true$|^false$/i.test(r[7].trim()))throw Error('Check row '+(i+2))
 const p=parseProduct(Object.fromEntries(keys.map((k,j)=>[k,r[j]])))
 p.active=p.active.toLowerCase()==='true';return p
 })
 const matches=data.filter(p=>items.some(x=>x.sku===p.sku))
 if(confirm('Import '+data.length+' products? '+matches.length+' replacements. '+data.filter(x=>x.active).length+' marked live.\n'+matches.map(p=>p.sku).join(', ')))await commit(data)
 }catch(e){report(e)}
}
