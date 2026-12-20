import assert from 'node:assert/strict'
import {Keypair} from '@stellar/stellar-sdk'
import {wallet,pay,request} from '../ledger.js'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const original=process.cwd(),dir=mkdtempSync(join(tmpdir(),'agentpay-ci-'))
try{
 process.chdir(dir)
 const w=await wallet()
 const destination=Keypair.random().publicKey()
 await request('https://friendbot.stellar.org/?addr='+destination)
 let hash
 const ledger=await pay(w,destination,1,'ci-live',h=>{hash=h})
 const tx=await request('https://horizon-testnet.stellar.org/transactions/'+hash)
 assert.equal(tx.successful,true)
 assert.equal(tx.hash,hash)
 assert.equal(tx.ledger,ledger)
 const ops=await request('https://horizon-testnet.stellar.org/transactions/'+hash+'/operations')
 assert.ok(ops._embedded.records.some(op=>op.type==='payment'&&op.to===destination&&op.from===w.address&&Number(op.amount)===0.01))
 console.log('Confirmed Testnet payment:',hash,'ledger:',ledger)
}finally{process.chdir(original);rmSync(dir,{recursive:true,force:true})}
