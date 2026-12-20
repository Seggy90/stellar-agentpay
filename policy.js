export const offers={pulse:[35,55],archive:[80,95],premium:[150,180]}
export function decide(task,cap,history){
 if(!Object.hasOwn(offers,task)||!Number.isInteger(cap)||cap<1||cap>100)throw Error('Invalid task or limit')
 const price=Math.min(...offers[task])
 const spent=history.reduce((s,r)=>s+(['Blocked','Failed'].includes(r.status)?0:r.price),0)
 return {task,price,cap,reason:price>cap?'Above purchase limit':spent+price>500?'Wallet budget exhausted':''}
}
