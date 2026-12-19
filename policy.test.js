import test from 'node:test'
import assert from 'node:assert/strict'
import {decide} from './policy.js'
test('cheapest quote and exact cap',()=>assert.deepEqual(decide('pulse',35,[]),{task:'pulse',cap:35,price:35,reason:''}))
test('blocks premium',()=>assert.ok(decide('premium',100,[]).reason))
test('pending reserves budget',()=>assert.ok(decide('pulse',50,[{price:470,status:'Pending'}]).reason))
test('blocked costs zero',()=>assert.equal(decide('archive',90,[{price:450,status:'Blocked'}]).reason,''))
test('rejects invalid orders',()=>{
 for(const cap of [0,101,1.2,'50',null])assert.throws(()=>decide('pulse',cap,[]))
 assert.throws(()=>decide('other',50,[]))
})
