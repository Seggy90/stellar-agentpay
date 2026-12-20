import {Account,Asset,Keypair,Memo,Networks,Operation,TransactionBuilder} from '@stellar/stellar-sdk'
import fs from 'node:fs'
const horizon='https://horizon-testnet.stellar.org'
export async function request(url,options={}){
 const res=await fetch(url,{signal:AbortSignal.timeout(30000),...options})
 const data=await res.json()
 if(!res.ok){
  const error=Error(JSON.stringify(data.extras?.result_codes||data.detail||res.status))
  error.status=res.status
  throw error
 }
 return data
}
export async function wallet(){
 if(!fs.existsSync('.seed')) fs.writeFileSync('.seed',Keypair.random().secret(),{mode:0o600,flag:'wx'})
 const key=Keypair.fromSecret(fs.readFileSync('.seed','utf8').trim())
 const address=key.publicKey()
 const url=horizon+'/accounts/'+address
 let data
 try{data=await request(url)}catch(e){
 if(e.status!==404)throw e
 await request('https://friendbot.stellar.org/?addr='+address)
 data=await request(url)
 }
 return {address,key,balance:data.balances.find(b=>b.asset_type==='native').balance,sequence:data.sequence}
}
export async function pay(w,destination,cents,id,record){
 const tx=new TransactionBuilder(new Account(w.address,w.sequence),{fee:'1000',networkPassphrase:Networks.TESTNET})
 .addOperation(Operation.payment({destination,asset:Asset.native(),amount:(cents/100).toFixed(2)}))
 .addMemo(Memo.text(id)).setTimeout(120).build()
 tx.sign(w.key)
 const hash=Array.from(tx.hash(), byte => byte.toString(16).padStart(2, '0')).join('')
 record(hash)
 const result=await request(horizon+'/transactions',{method:'POST',body:new URLSearchParams({tx:tx.toXDR()})})
 if(!result.successful||result.hash!==hash)throw Error('Check transaction status')
 return result.ledger
}
