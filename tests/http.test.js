import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,rmSync} from 'node:fs'
import {init} from '../web/engine.js'

test('HTTP startup, browser assets, account cookie and persisted settings',async t=>{
 const temp=mkdtempSync(join(tmpdir(),'wf-http-'))
 process.env.WORDFOLD_TEST='1'
 process.env.DATA_DIR=temp
 delete process.env.PUBLIC_ORIGIN
 delete process.env.HTTPS
 const {server}=await import('../server.mjs')
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(async()=>{
  server.closeAllConnections()
  await new Promise(resolve=>server.close(resolve))
  rmSync(temp,{recursive:true,force:true,maxRetries:3,retryDelay:100})
 })
 const base='http://127.0.0.1:'+server.address().port
 for(const path of ['/','/app.js','/engine.js','/art.js','/mark.svg','/app.css','/vocab.json']){
  const res=await fetch(base+path)
  assert.equal(res.status,200)
  const text=await res.text()
  if(path==='/vocab.json')assert.equal(JSON.parse(text).length,1700)
  if(path==='/')assert.match(text,/Wordfold/)
 }
 for(const path of ['/server.mjs','/.runtime/wordfold.sqlite','/.env'])assert.equal((await fetch(base+path)).status,404)
 const post=(key,data,cookie='')=>fetch(base+'/api/'+key,{method:'POST',headers:{origin:base,cookie,'content-type':'application/json'},body:JSON.stringify(data)})
 const credentials={username:'learner_'+randomBytes(4).toString('hex'),password:randomBytes(22).toString('hex')}
 const registration=await post('register',credentials)
 assert.equal(registration.status,200)
 const cookie=registration.headers.get('set-cookie').split(';')[0]
 const account=await registration.json()
 const state=init()
 state.goal=23;state.stars=[17,219]
 assert.equal((await post('save',{id:account.id,rev:0,state},cookie)).status,200)
 const res=await fetch(base+'/api/me',{headers:{cookie}})
 assert.deepEqual((await res.json()).state,state)
 assert.equal((await post('logout',{},cookie)).status,200)
 assert.equal((await (await fetch(base+'/api/me',{headers:{cookie}})).json()).name,null)
 const login=await post('login',credentials)
 assert.equal((await login.json()).state.goal,23)
})

