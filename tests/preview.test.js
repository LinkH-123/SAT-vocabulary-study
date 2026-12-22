import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8')
const js=html.match(/<script>([^]*?)<\/script>/)[1]
function load(){
 const events={},data={},els={},element=()=>({dataset:{},classList:{toggle(){}},style:{setProperty(){}},addEventListener(){},close(){this.open=false},showModal(){this.open=true},remove(){},focus(){},append(){},innerHTML:''})
 const document={body:element(),querySelector(q){return els[q]??=element()},addEventListener:(name,func)=>events[name]=func,createElement:element}
 const window={addEventListener(){}}
 const context={document,window,location:{pathname:'/demo/'},scrollTo(){},setTimeout(){},clearTimeout(){},structuredClone,localStorage:{getItem:k=>data[k],setItem:(k,v)=>data[k]=v},matchMedia:()=>({matches:false})}
 runInNewContext(js,context,{timeout:4000})
 const click=act=>events.click({target:{closest:()=>({dataset:{act}})},preventDefault(){}})
 const render=()=>els['#app'].innerHTML
 const submit=async(value)=>{document.querySelector('#typed').value=value;await events.submit({target:{id:'response'},preventDefault(){}})}
 return {render,click,submit,state:()=>JSON.parse(Object.values(data)[0]),modal:()=>els['#modal'].innerHTML,document,window}
}
test('GitHub Pages bundle works without a server or remote assets',()=>{
 const app=load()
 assert.equal(app.window.WORDFOLD_DATA.length,1700)
 assert.match(app.render(),/alleviate/)
 app.click('flip');assert.match(app.render(),/aggravate/);app.click('rate:2')
 assert.equal(Object.values(app.state().cards)[0].box,2)
 app.click('tab:library');assert.match(app.render(),/1,700 words/)
 app.click('tab:progress');assert.match(app.render(),/Study activity/)
 app.click('month');assert.match(app.render(),/monthly/)
 app.click('tab:study');app.click('setup');assert.match(app.modal(),/Card preview/)
 app.click('hint:first');app.click('apply');assert.ok(app.state().preset.hints.includes('first'))
})
test('Missed spelling, retry and corrected answer',async()=>{
 const a=load();a.click('preset:1');await a.submit('alleviat')
 assert.match(a.render(),/Added to review/);assert.match(a.render(),/alleviate/)
 assert.equal(a.state().session.retry.length,1)
 a.click('continue');a.click('mistakes');await a.submit('alleviate')
 assert.match(a.render(),/Correct/);a.click('rate:2')
 assert.match(a.render(),/Session complete/)
 const c=Object.values(a.state().cards)[0]
 assert.equal(c.seen,2);assert.equal(c.miss,1);assert.equal(c.wrong,false)
})
test('Multiple choice, context, matching, themes, and bookmarks',()=>{
 const a=load();a.click('preset:2');assert.match(a.render(),/data-act="choose:3"/);a.click('choose:0')
 assert.match(a.render(),/Added to review|Correct/)
 a.click('continue');a.click('preset:5');assert.match(a.render(),/class="gap"/)
 a.click('preset:6');assert.match(a.render(),/Match the pairs/)
 const id=a.state().session.q[0]
 a.click('left:'+id);a.click('right:'+id);assert.equal(a.state().cards[id].box,2)
 a.click('theme');assert.equal(a.state().theme,'dark')
 a.click('star:'+id);assert.ok(a.state().stars.includes(id))
})

