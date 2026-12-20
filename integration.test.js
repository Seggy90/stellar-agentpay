import test from 'node:test'
import assert from 'node:assert/strict'
import {request,pay} from './ledger.js'
import {Keypair,Networks,TransactionBuilder} from '@stellar/stellar-sdk'
import {decide} from './policy.js'
import {decide as browserDecide} from './web/policy.js'

test('Horizon HTTP integration contract (mocked transport)',async t=>{
 const original=globalThis.fetch
 t.after(()=>{globalThis.fetch=original})
 globalThis.fetch=async()=>new Response(JSON.stringify({detail:'missing'}),{status:404})
 await assert.rejects(request('https://horizon-testnet.stellar.org/accounts/example'),e=>e.status===404)
 globalThis.fetch=async()=>new Response(JSON.stringify({successful:false,ledger:123}),{status:200})
 assert.deepEqual(await request('https://horizon-testnet.stellar.org/transactions/example'),{successful:false,ledger:123})
})
test('browser and server agree after persisted history reload',()=>{
 const history=JSON.parse(JSON.stringify([{status:'Paid',price:450},{status:'Failed',price:80},{status:'Pending',price:35}]))
 assert.deepEqual(browserDecide('pulse',50,history),decide('pulse',50,history))
 assert.ok(decide('pulse',50,history).reason)
 history[2].status='Failed'
 assert.equal(decide('pulse',50,history).reason,'')
})

test('SDK signed payment records canonical hexadecimal hash before submission',async t=>{
 const original=globalThis.fetch
 t.after(()=>{globalThis.fetch=original})
 const key=Keypair.random(),destination=Keypair.random().publicKey()
 const w={key,address:key.publicKey(),sequence:'123'}
 let recorded,submitted=false
 globalThis.fetch=async (url,options)=>{
  assert.equal(url,'https://horizon-testnet.stellar.org/transactions')
  assert.equal(options.method,'POST')
  const tx=TransactionBuilder.fromXDR(options.body.get('tx'),Networks.TESTNET)
  assert.match(recorded,/^[a-f0-9]{64}$/)
  assert.equal(recorded,Buffer.from(tx.hash()).toString('hex'))
  assert.equal(tx.source,w.address)
  assert.equal(tx.operations[0].destination,destination)
  assert.equal(Number(tx.operations[0].amount),0.01)
  assert.equal(tx.signatures.length,1)
  assert.ok(key.verify(tx.hash(),tx.signatures[0].signature))
  submitted=true
  return new Response(JSON.stringify({successful:true,hash:recorded,ledger:123}))
 }
 assert.equal(await pay(w,destination,1,'ci-test',hash=>{assert.equal(submitted,false);recorded=hash}),123)
 assert.equal(submitted,true)
})
