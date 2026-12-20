import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('https://horizon-testnet.stellar.org/**',route=>route.fulfill({status:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({detail:'not found'})}))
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
 assert.deepEqual(errors,[])
 console.log('Browser: policy blocking, wallet/history persistence and budget passed')
}finally{await browser.close()}
