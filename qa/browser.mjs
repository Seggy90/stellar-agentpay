import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import {Keypair,Networks,TransactionBuilder} from '@stellar/stellar-sdk'
const browser=await chromium.launch({headless:true})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 let submittedHash,submissionError
 await page.route('https://horizon-testnet.stellar.org/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  const respond=(data,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)})
  if(path.startsWith('/accounts/'))return respond({sequence:'123',balances:[{asset_type:'native',balance:'100.0'}]})
  if(path==='/transactions'&&req.method()==='POST'){
   try{
    const tx=TransactionBuilder.fromXDR(new URLSearchParams(req.postData()).get('tx'),Networks.TESTNET)
    submittedHash=Buffer.from(tx.hash()).toString('hex')
    assert.equal(Number(tx.operations[0].amount),0.35)
    assert.equal(tx.signatures.length,1)
    assert.ok(Keypair.fromPublicKey(tx.source).verify(tx.hash(),tx.signatures[0].signature))
    return respond({successful:true,hash:submittedHash,ledger:456})
   }catch(e){submissionError=e;return respond({detail:'Invalid transaction'},400)}
  }
  if(path==='/ledgers')return respond({_embedded:{records:[{successful_transaction_count:2,sequence:456}]}})
  return respond({detail:'not found'},404)
 })
 await page.goto('http://127.0.0.1:8080/')
 await page.locator('#run').waitFor()
 await page.waitForFunction(()=>!document.querySelector('#run').disabled)
 await page.selectOption('#task','premium')
 await page.click('#run')
 await page.waitForFunction(()=>document.querySelector('#history').textContent.includes('Blocked'))
 const account=await page.locator('#account').textContent()
 await page.reload()
 await page.waitForFunction(()=>document.querySelector('#history').textContent.includes('Blocked'))
 assert.equal(await page.locator('#account').textContent(),account)
 assert.equal(await page.locator('#left').textContent(),'5.00 XLM')
 await page.selectOption('#task','pulse')
 await page.click('#run')
 await page.waitForFunction(()=>document.querySelector('#history').textContent.includes('Paid'))
 assert.ifError(submissionError)
 assert.match(submittedHash,/^[a-f0-9]{64}$/)
 assert.equal(await page.locator('#history a').getAttribute('href'),'https://horizon-testnet.stellar.org/transactions/'+submittedHash)
 await page.reload()
 await page.waitForFunction(()=>document.querySelector('#history').textContent.includes('Paid'))
 assert.equal(await page.locator('#left').textContent(),'4.65 XLM')
 assert.deepEqual(errors,[])
 console.log('Browser: blocking, signed payment and receipt, wallet/history persistence and budget passed')
}finally{await browser.close()}
