import test from 'node:test'
import assert from 'node:assert/strict'
import {request} from './ledger.js'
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
