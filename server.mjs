import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {mkdirSync,readFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=dirname(fileURLToPath(import.meta.url)), storage=resolve(process.env.DATA_DIR||join(root,'.runtime'))
mkdirSync(storage,{recursive:true})
const db=new DatabaseSync(join(storage,'wordfold.sqlite'))
db.exec(readFileSync(join(root,'drizzle/0000_wordfold.sql'),'utf8'))
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, salt BLOB NOT NULL, hash BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);`)
const secure=process.env.HTTPS==='1', cookieName=secure?'__Host-wordfold':'wordfold', lifetime=14*86400
const sign=t=>createHash('sha256').update(t).digest('hex')
const derive=(pw,salt)=>promisify(scrypt)(pw,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024})
const rates=new Map()
let busy=0
function allowed(key){
  const now=Date.now()
  for(const [k,v] of rates) if(v.until<now)rates.delete(k)
  if(!rates.has(key)) rates.set(key,{until:now+600000,n:0})
  return ++rates.get(key).n<=18
}
const mime={'.html':'text/html', '.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.json':'application/json'}
export const server=createServer(async(req,res)=>{
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
  const fail=(code,error)=>send(code,{error})
  try{
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'")
    res.setHeader('Referrer-Policy','no-referrer')
    const url=new URL(req.url,'http://localhost'), path=url.pathname
    const origin=process.env.PUBLIC_ORIGIN||(secure?'https':'http')+'://'+req.headers.host
    if(!process.env.PUBLIC_ORIGIN&&!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host||''))return fail(403,'Set PUBLIC_ORIGIN for your deployment.')
    if(req.method==='GET'&&!path.startsWith('/api/')){
      const asset=path==='/'?'index.html':path.slice(1)
      if(!/^[A-Za-z0-9_.-]+\.(html|css|svg|js|json)$/.test(asset))return fail(404,'Not found')
      try{
        const file=readFileSync(join(root,'web',asset))
        res.writeHead(200,{'Content-Type':mime[asset.slice(asset.lastIndexOf('.'))]+'; charset=utf-8'});res.end(file)
      }catch{fail(404,'Asset missing')}
      return
    }
    const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(x=>x.startsWith(cookieName+'='))?.split('=')[1]
    const session=sign(token||'')
    const user=token&&db.prepare('SELECT accounts.id,username FROM sessions JOIN accounts ON accounts.id=sessions.account WHERE key=? AND expires>?').get(session,Date.now())
    const state=u=>{const rec=db.prepare('SELECT state,revision FROM learners WHERE id=?').get(u.id);return {name:u.username,id:u.id,state:rec?JSON.parse(rec.state):null,rev:rec?.revision||0}}
    if(req.method==='GET'&&path==='/api/me')return send(200,user?state(user):{name:null})
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return fail(403,'Invalid request origin or format.')
    const chunks=[];let size=0
    for await(const chunk of req){size+=chunk.length;if(size>1500000)return fail(413,'Data too large.');chunks.push(chunk)}
    let data;try{data=JSON.parse(Buffer.concat(chunks))}catch{return fail(400,'Invalid data')}
    const cookie=(token,ttl)=>res.setHeader('Set-Cookie',cookieName+'='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+ttl+(secure?'; Secure':''))
    if(path==='/api/logout'){db.prepare('DELETE FROM sessions WHERE key=?').run(session);cookie('',0);return send(200,{})}
    if(path==='/api/register'||path==='/api/login'){
      const {username,password}=data||{}
      if(typeof username!=='string'||!/^[a-zA-Z0-9_-]{3,28}$/.test(username)||typeof password!=='string'||password.length<12||password.length>128)return fail(400,'Use 3–28 letters, digits, underscores or dashes and a 12–128 character password.')
      if(busy>=2||!allowed('ip:'+req.socket.remoteAddress)||!allowed('name:'+username.toLowerCase()))return fail(429,'Too many attempts. Try again in a few minutes.')
      const create=path==='/api/register'
      let row=db.prepare('SELECT * FROM accounts WHERE username=?').get(username)
      const salt=!create&&row?row.salt:randomBytes(16)
      busy++
      let hash;try{hash=await derive(password,salt)}finally{busy--}
      if(create){
        const id=randomBytes(16).toString('hex')
        if(!db.prepare('INSERT OR IGNORE INTO accounts VALUES (?,?,?,?)').run(id,username,salt,hash).changes)return fail(409,'That username is taken.')
        row={id,username}
      }else if(!row||!timingSafeEqual(row.hash,hash))return fail(401,'Check your username and password.')
      const newToken=randomBytes(32).toString('hex')
      db.prepare('DELETE FROM sessions WHERE key=? OR expires<=?').run(session,Date.now())
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sign(newToken),row.id,Date.now()+lifetime*1000)
      cookie(newToken,lifetime);return send(200,state(row))
    }
    if(!user)return fail(401,'Sign in again to save.')
    if(path==='/api/save'){
      if(data?.id!==user.id||!Number.isInteger(data.rev)||!data.state?.cards||!data.state?.days)return fail(409,'Account changed. Reload to continue.')
      const args=[JSON.stringify(data.state),Date.now(),user.id]
      const result=data.rev===0?db.prepare('INSERT OR IGNORE INTO learners(state,updated,id,revision) VALUES(?,?,?,1)').run(...args):db.prepare('UPDATE learners SET state=?, updated=?, revision=revision+1 WHERE id=? AND revision=?').run(...args,data.rev)
      return result.changes?send(200,{rev:data.rev+1}):fail(409,'Progress changed in another tab. Reload to use its latest progress.')
    }
    fail(404,'Not found')
  }catch(e){console.error(e.message);if(!res.headersSent)fail(500,'Could not complete request.')}
})
server.once('close',()=>db.close())
if(process.env.WORDFOLD_TEST!=='1')server.listen(Number(process.env.PORT||4177),process.env.HOST||'127.0.0.1',()=>console.log('Wordfold ready at http://127.0.0.1:'+server.address().port))

