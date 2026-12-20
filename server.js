import http from 'node:http'
import fs from 'node:fs'
import {wallet,pay,request} from './ledger.js'
import {decide} from './policy.js'
const vendor=fs.readFileSync('vendor','utf8').trim()
const rows=fs.existsSync('.history')?JSON.parse(fs.readFileSync('.history')):[]
function save(){fs.writeFileSync('.next',JSON.stringify(rows));fs.renameSync('.next','.history')}
let busy=false
// Unknown outcomes remain reserved; only confirmed ledger results change status.
async function reconcile(){
 for(const r of rows.filter(r=>r.status==='Pending'&&/^[a-f0-9]{64}$/.test(r.hash))){
  try{
   const tx=await request('https://horizon-testnet.stellar.org/transactions/'+r.hash)
   if(tx.hash!==r.hash||typeof tx.successful!=='boolean')continue
   if(!tx.successful){r.status='Failed';r.ledger=tx.ledger;r.report='Ledger confirmed failure; purchase budget released.';save();continue}
   r.status='Paid';r.ledger=tx.ledger
   r.report='Payment reconciled; original feed not recovered.'
   save()
  }catch{/* A missing transaction or network error is not proof of failure. */}
 }
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 const send=obj=>res.end(JSON.stringify(obj))
 try{
 if(req.url==='/'||req.url==='/logo.svg'){
 res.setHeader('Content-Type',req.url==='/'?'text/html; charset=utf-8':'image/svg+xml')
 return res.end(fs.readFileSync(req.url==='/'?'index.html':'logo.svg'))
 }
 if(req.url==='/state'){
 if(!busy){busy=true;try{await reconcile()}finally{busy=false}}
   const {address,balance}=await wallet()
 return send({address,balance,vendor,rows})
 }
 if(req.method!=='POST'||req.url!='/run'||req.headers['x-agent']!=='demo'||busy)throw Error('Unavailable or busy')
 busy=true
 try{
 await reconcile()
 if(rows.some(r=>r.status==='Pending'))throw Error('Pending payment: verify status before ordering')
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>512)throw Error('Oversize')}
 const {task,cap,id}=JSON.parse(body)
 if(typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id)||rows.some(r=>r.id===id))throw Error('Invalid or repeated order')
 const r={...decide(task,cap,rows),id,status:'Blocked'}
 if(r.reason){rows.unshift(r);save();return send(r)}
 const w=await wallet()
 r.ledger=await pay(w,vendor,r.price,id,hash=>{
 Object.assign(r,{hash,status:'Pending'});rows.unshift(r);save()
 })
 r.status='Paid';save()
 try{
 const data=await request('https://horizon-testnet.stellar.org/ledgers?order=desc&limit='+(task==='archive'?10:1))
 const records=data._embedded.records
 r.report=records.reduce((s,l)=>s+l.successful_transaction_count,0)+' successful transactions across '+records.length+' ledger(s) ending at #'+records[0].sequence
 }catch{r.report='Feed unavailable. Payment settled.'}
 save();send(r)
 }finally{busy=false}
 }catch(e){res.statusCode=400;send({error:e.message})}
}).listen(3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'))
