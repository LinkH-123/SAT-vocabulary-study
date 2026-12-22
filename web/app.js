import {ico as I,box,scenery} from './art.js'
import {intervals,modes,prompts,answers,inputs,queues,init,day,streak,field,conflict,usable,decklist,collect,shuffle,makeSession,startDaily,nextBox,grade,check,options} from './engine.js'
const $=s=>document.querySelector(s),root=$('#app'),modal=$('#modal')
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(act,html,cls='',title='',extra='')=>`<button type="button" data-act="${act}" class="${cls}" ${title?`title="${E(title)}" aria-label="${E(title)}"`:''} ${extra}>${html}</button>`
const icon=(act,name,title,cls='',size=20)=>btn(act,I(name,size),'icon '+cls,title)
const opt=(v,l,current)=>`<option value="${E(v)}" ${v==current?'selected':''}>${E(l)}</option>`
const select=(id,labels,val)=>`<div class="select"><select id="${id}">${Object.entries(labels).map(([k,l])=>opt(k,l,val)).join('')}</select>${I('down',16)}</div>`
const nameDeck=id=>({core:'SAT 800',all:'SAT 1700',extra:'Extension 900',both:'Both collections',saved:'Bookmarks'}[id]||st.custom.find(x=>x.id===id)?.name||'Custom deck')
const part=w=>({'v.':'verb','adj.':'adjective','n.':'noun','adv.':'adverb','phr.':'phrase'}[w.pos]||w.pos)
const answer=(w,p)=>w[field(p)]
const msg=$('#toast')
let timer
function toast(t){clearTimeout(timer);$('#modalmsg')?.remove();let dest=msg;if(modal.open){dest=document.createElement('div');dest.id='modalmsg';modal.append(dest)}dest.textContent=t;dest.className='visible';timer=setTimeout(()=>dest.className='',3200)}
const range=n=>Array.from({length:n},(_,i)=>i)
let st=init(),words=[],account={},tab='study',focus=false,dialog='',draft,editSet,editId,query='',filter='all',status='any',page=0,month=false,conf={},ticket=0,lastSaved=0,saving=false,error='',chartDay=''
let local=false
const storageKey=window.WORDFOLD_DATA?'wordfold-demo-v1:'+location.pathname:'wordfold-guest-v1'
async function api(path,body){
 const res=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 const json=await res.json()
 if(!res.ok)throw Error(json.error||'Unavailable')
 return json
}
function guestData(){
 try{return JSON.parse(localStorage.getItem(storageKey))}catch{return null}
}
function save(){
 if(!account.id){
  try{localStorage.setItem(storageKey,JSON.stringify(st))}catch{toast('Enable browser storage to save guest progress.')}
  return
 }
 ticket++;flush()
}
async function flush(){
 if(saving||error)return
 saving=true
 try{
  while(lastSaved<ticket){
   const now=ticket
   const response=await api('save',{id:account.id,rev:account.rev,state:st})
   account.rev=response.rev;lastSaved=now
  }
 }catch(e){error=e.message;showSaveError()}finally{saving=false}
}
function showSaveError(){
 $('#sync')?.remove()
 if(error)root.insertAdjacentHTML('afterbegin',`<div id="sync">${E(error)} ${btn('retrySave','Retry','link')}</div>`)
}
window.addEventListener('beforeunload',e=>{if(saving||error){e.preventDefault();e.returnValue=true}})
window.addEventListener('online',()=>{if(error){error='';showSaveError();flush()}})
function loadUser(user){
 account=user;st={...init(),...(user.id?user.state:guestData())}
 if(!st.session||st.session.today!==day()&&(!st.session.q.length||!st.session.done))st.session=startDaily(st,words)
 conf={};ticket=0;lastSaved=0;error='';tab='study';filter='all';page=0;status='any';query='';focus=false;render()
}
function nav(){
 return `<header><div class="bar"><a href="#study" class="logo" data-act="tab:study"><img src="/mark.svg" alt="" width="40" height="40">Wordfold</a>
 <nav>${[['study','layers','Study'],['library','library','Library'],['progress','chart','Progress']].map(([key,i,t])=>btn('tab:'+key,I(i,19)+t,tab===key?'on':'')).join('')}</nav>
 <div class="profile">${btn('tab:progress',I('fire',22)+streak(st.days),'flame','Study streak in days')}<span class="separator"></span>${icon('theme',st.theme==='light'?'moon':'sun','Change theme')}
 ${btn('profile',`<span class="avatar">${account.name?E(account.name.trim().slice(0,2).toUpperCase()):I('user',20)}</span>${I('down',14)}`,'account',account.name||'Account and sign in')}</div></div></header>`
}
function render(){
 document.body.dataset.theme=st.theme;document.body.dataset.scene=st.scene;document.body.classList.toggle('focused',focus)
 document.body.style.setProperty('--scale',st.size)
 root.innerHTML=(focus?'':nav())+`<main>${tab==='study'?study():tab==='library'?library():progress()}</main>`
 showSaveError()
 if(tab==='study'&&!modal.open)activate()
}
function activate(){
 const w=words[st.session?.q[0]]
 if(!w)return
 if(st.preset.hints.includes('audio')&&st.preset.input!=='match'&&!conf.audio&&!conf.result){
   conf.audio=true;speak(w)
 }
 if(matchMedia('(pointer:fine)').matches)$('#typed')?.focus({preventScroll:true})
}
function speak(w){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){toast('Speech unavailable. Try a browser with an English voice.');return}
 const speech=new SpeechSynthesisUtterance(w.word)
 speech.lang='en-US';speech.rate=.85
 speech.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('Use an English system voice or change the audio hint.')}
 speechSynthesis.cancel();speechSynthesis.speak(speech)
}
function panelTitle(label,action='',iconName='',desc=''){
 return `<div class="row"><h2>${label}</h2>${action?icon(action,iconName,desc,'small',17):''}</div>`
}
function side(){
 const today=st.days[day()]?.ids.length||0, now=Math.min(1,today/st.goal)
 const deck=decklist(st,words), n=intervals.map(()=>0)
 for(const w of deck)n[st.cards[w.id]?.box||1]++
 return `<aside><section class="panel daily">
 <div><div class="inline"><h2>Daily goal</h2>${icon('goal','pencil','Edit daily goal','small',16)}</div>
 <div class="goalcount"><b>${today}</b><span> / ${st.goal} words</span></div>
 <div class="muted smalltext">${today>=st.goal?'Daily goal reached!':(st.goal-today)+' more to go'}</div></div>
 <button class="ring" data-act="goal" aria-label="Daily progress ${Math.floor(now*100)} percent">
 <svg viewBox="0 0 90 90"><circle cx="45" cy="45" r="38"/><circle class="arc" cx="45" cy="45" r="38" pathLength="100" stroke-dasharray="${now*100} 100"/></svg><strong>${Math.round(now*100)}%</strong></button>
 </section><section class="panel boxes">
 ${panelTitle('Review boxes','boxes','info','How the boxes work')}
 <div class="boxrows">${intervals.slice(1).map((days,i)=>btn('box:'+(i+1),`${box(i+1,37)}<span>Box ${i+1}<small>${i?'Every '+days+' days':'Every day'}</small></span><b>${n[i+1].toLocaleString('en-US')}</b>`,'boxrow','Practice Box '+(i+1))).join('')}</div>
 </section></aside>`
}
function bookmark(w){
 const on=st.stars.includes(w.id)
 return btn('star:'+w.id,I('bookmark',20,on),'icon star '+(on?'on':''),on?'Remove bookmark':'Bookmark word',`aria-pressed="${on}"`)
}
function study(){
 const s=st.session,w=words[conf.badID??s?.q[0]??(conf.pairs?conf.pairs[0]:undefined)],p=st.preset
 const mode=s&&s.mode!=='daily'?queues[s.mode]||s.mode.replace('box','Box '):''
 return `<div class="titlebar"><div class="heading"><h1>Flashcards</h1>
 ${btn('deck',I('stack',18)+'<span>'+E(nameDeck(st.deck))+'</span>'+I('down',15),'selectdeck','Choose deck')}</div>
 <div class="actions">${btn('setup',I('sliders',18)+'Study settings','secondary setup','Study settings') }${icon('focus',focus?'shrink':'expand',focus?'Exit focus mode':'Focus mode','secondary')}</div></div>
 <div class="workspace"><div class="primary">
 <div class="sessionbar"><div class="inline">${btn('presets',I(p.input==='text'?'type':p.input,19)+E(p.name)+I('down',15),'mode','Change study mode')}${mode?btn('queue',E(mode),'tag'):''}</div>
 <div class="inline"><span class="step">${s?`<b>${Math.min(s.done+(conf.undo?0:1),s.ids.length)}</b> / ${s.ids.length}`:'0 / 0'}</span>${icon('shuffle','shuffle','Shuffle remaining cards','small',18)}</div></div>
 <div class="track" role="progressbar" aria-label="Session progress" aria-valuemin="0" aria-valuemax="${s?.ids.length||1}" aria-valuenow="${s?.done||0}"><i style="width:${s?100*(s.done+(w&&!conf.undo?1:0))/s.ids.length:0}%"></i></div>
 <div class="stacked">${!w?summary(s):p.input==='match'?matching():card(w,p)}</div>
 <div class="studyfoot">${btn('queue',I('layers',17)+'Study queue'+I('down',13),'quiet')}
 ${s?.retry.length?btn('mistakes',I('reset',16)+'Review '+s.retry.length+' missed','quiet accent'):''}
 ${btn('keys',I('keyboard',18)+'<span>Shortcuts</span>','quiet','Keyboard shortcuts')}</div>
 </div>${focus?'':side()}</div>`
}
const sound=(w,large=false)=>btn('voice:'+w.id,I('volume',large?26:20)+(large?'Play audio':''),large?'listen':'icon sound','Play pronunciation')
function hint(w,p,k,mini=false){
 if(k==='word')return `<div class="wordarea"><div class="word ${w.word.length>14?'long':''}">${E(w.word)}</div>${mini?'':`<div class="pron">${w.ipa?`<span>/${w.ipa}/</span><i></i>`:''}${E(part(w))}</div>`}</div>`
 if(k==='sentence')return `<div class="sentence">${sentence(w,true)}</div>`
 if(k==='audio')return sound(w,true)
 if(k==='first')return `<div class="letter">${E(w.word[0])}…</div>`
 return `<div class="hintline"><small>${prompts[k]}</small>${E(w[k])}</div>`
}
function sentence(w,hidden=false){const [a,b,c]=w.sentence.split('~');return E(a)+(hidden?'<span class="gap">______</span>':'<strong>'+E(b)+'</strong>')+E(c)}
function allHints(w,p,mini=false){
 const a=[...p.hints]
 if((p.input==='blank'||p.answer==='context')&&!a.includes('sentence'))a.push('sentence')
 return a.map(k=>hint(w,p,k,mini)).join('')
}
function card(w,p){
 const c=conf.undo?conf.undo.card:st.cards[w.id], res=conf.result
 const badge=!c?I('spark',15)+'New word':c.wrong?I('reset',14)+'Review':'Box '+c.box
 const cover=!res&&p.input==='flip'&&p.hints.length===1&&p.hints[0]==='word'
 return `<article class="card ${res?'turned':cover?'cover':'exercise'}" id="card">
 ${cover?scenery:''}
 <div class="cardtop"><span class="badge">${badge}</span>
 <div class="inline">${res||p.hints.includes('word')?sound(w):''}${bookmark(w)}</div></div>
 ${res?feedback(w,p,res):`<div class="front"><div class="hints">${allHints(w,p)}</div>${input(w,p)}</div>`}
 </article>`
}
function input(w,p){
 if(p.input==='flip')return `<div class="fliparea">${btn('flip',I('flip',19)+'Show answer<kbd>Space</kbd>','action flipbtn')}</div>`
 if(p.input==='choice'){
  conf.options??=options(words,w,p)
  return `<div class="choicearea"><label>Choose the ${answers[p.answer].toLowerCase()}</label><div class="choices">${conf.options.map((v,i)=>btn('choose:'+i,`<kbd>${'ABCD'[i]}</kbd><span>${E(v)}</span>`,'choice')).join('')}</div></div>`
 }
 return `<form id="response"><label for="typed">${p.input==='blank'?'Fill in the missing word':'Type the '+answers[p.answer].toLowerCase()}</label><div class="inputrow"><input type="text" id="typed" placeholder="Your answer" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="280" value="${E(conf.typed||'')}"><button class="action">Check</button></div>${btn('unknown','I don’t know','link')}</form>`
}
function details(w){
 return `<div class="worddetail"><div class="inline"><h2>${E(w.word)}</h2>${sound(w)}</div><p class="muted">${E(part(w))}${w.ipa?' · /'+w.ipa+'/':''}</p>
 <p class="define">${E(w.def)}</p><p class="zh">${E(w.zh)}</p><p class="quote">${sentence(w)}</p>
 <div class="relations">${w.syn?'<span>Similar <b>'+E(w.syn)+'</b></span>':''}${w.ant?'<span>Opposite <b>'+E(w.ant)+'</b></span>':''}</div></div>`
}
function feedback(w,p,r){
 const manual=p.input==='flip'
 return `<div class="feedback">
 ${manual?`<div class="eyebrow">${answers[p.answer]}</div>`:`<div class="verdict ${r.ok?'correct':'incorrect'}">${r.ok?I('check',18)+'Correct':I('reset',17)+'Added to review'}</div>`}
 ${!r.ok&&r.value?`<div class="muted">You wrote “${E(r.value)}”</div>`:''}
 ${['syn','ant'].includes(p.answer)||!manual?`<div class="expected">${E(answer(w,p))}</div>`:''}
 ${details(w)}
 ${!manual&&!r.ok?`<div class="inline center">${btn('continue','Continue <kbd>Enter</kbd>','action')}${p.input==='text'&&field(p)!=='word'&&r.value?btn('accept','Accept my wording','link'):''}</div>`:`<div class="ratings">${['Again','Hard','Good','Easy'].map((name,i)=>{
 const days=intervals[nextBox(conf.undo?conf.undo.card:st.cards[w.id],i)]
 return btn('rate:'+i,name+`<small>${days} day${days===1?'':'s'}</small>`,'rate r'+i,`${name} (${i+1})`)
 }).join('')}</div>`}</div>`
}
function summary(s){
 return `<section class="card empty">${box(3,62)}<h2>${s?'Session complete':'No cards in this queue'}</h2><p>${s?`${s.correct} of ${s.done} correct · ${Math.round(s.correct/s.done*100)}% accuracy`:'Choose a different deck, mode, or practice queue.'}</p>
 <div class="inline center wrap">${s?.retry.length?btn('mistakes','Retry '+s.retry.length+' missed','action'):''}${btn('start:daily','Daily study','secondary')}${btn('start:all','Free practice','secondary')}</div></section>`
}


function matching(){
 const s=st.session,p=st.preset
 if(!conf.pairs){
  const n=s.q.length===5?3:Math.min(4,s.q.length)
  if(n===1)return card(words[s.q[0]],{...p,input:'text'})
  const ids=s.q.slice(0,n)
  conf={pairs:ids,right:shuffle(ids),used:[],left:null}
 }
 const button=(id,left)=>{
  const w=words[id],done=conf.used.includes(id)
  const content=left?p.hints.filter(h=>h!=='audio').map(h=>hint(w,p,h,true)).join('')+(p.hints.includes('audio')?I('volume',17):'')+((p.answer==='context'&&!p.hints.includes('sentence'))?hint(w,p,'sentence',true):''):E(answer(w,p))
  return btn((left?'left:':'right:')+id,content,'pair '+(left&&conf.left===id?'picked ':'')+(done?'paired':''),'',done?'disabled':'')
 }
 return `<section class="card match"><div class="row"><h2>Match the pairs</h2><span class="muted smalltext">${answers[p.answer]}</span></div>
 <p class="pairnote" role="status">${conf.note||'Select a hint on the left, then its answer on the right.'}</p>
 <div class="pairgrid"><div>${conf.pairs.map(i=>button(i,true)).join('')}</div><div>${conf.right.map(i=>button(i,false)).join('')}</div></div>
 ${conf.used.length===conf.pairs.length?btn('continue','Continue','action'):''}</section>`
}
function library(){
 return `<div class="titlebar"><h1>Word library</h1>${btn('create',I('plus',18)+'New deck','action')}</div>
 <div class="collections">${[['core','Core vocabulary',1],['all','Full collection',2],['extra','Beyond SAT 800',3],['saved','Saved words',4],...st.custom.map(d=>[d.id,'Custom deck',5])].map(([id,t,n])=>`<article class="panel collection ${id===filter?'active':''}">${btn('filter:'+id,box(n,39)+`<span><b>${E(nameDeck(id))}</b><small>${t} · ${decklist(st,words,id).length}</small></span>`,'collectionbtn')}<div class="row">${btn('studyDeck:'+id,'Study','link')}${n===5?btn('edit:'+id,'Edit','link'):''}</div></article>`).join('')}</div>
 <section class="panel listpanel"><div class="filters"><div class="search">${I('search',18)}<input id="search" placeholder="Search words, meanings, 中文…" value="${E(query)}" aria-label="Search vocabulary"></div>
 ${select('deckfilter',Object.fromEntries(['all','core','extra','saved',...st.custom.map(x=>x.id)].map(i=>[i,nameDeck(i)])),filter)}
 ${select('status',{any:'All words',new:'New words',due:'Due now',missed:'Mistakes',learn:'Learning',master:'Mastered'},status)}</div>
 <div id="list">${list()}</div></section>`
}
function resultWords(deck,term){
 const filterQ=term.trim().toLowerCase()
 return decklist(st,words,deck).filter(w=>[w.word,w.zh,w.def,w.syn,w.ant].join(' ').toLowerCase().includes(filterQ))
}
function list(){
 const rows=resultWords(filter,query).filter(w=>{
  const c=st.cards[w.id]
  return status==='any'||status==='new'&&!c||status==='due'&&c?.due<=day()||status==='missed'&&c?.wrong||status==='learn'&&c?.box<5||status==='master'&&c?.box===5
 })
 const max=Math.max(1,Math.ceil(rows.length/20));page=Math.min(max-1,Math.max(page,0))
 return `<div class="row pages"><span>${rows.length.toLocaleString('en-US')} words</span><div class="inline">${btn('prev','Previous','link','',page?'':'disabled')} ${page+1} / ${max} ${btn('next','Next','link','',page+1<max?'':'disabled')}</div></div>
 ${rows.slice(page*20,page*20+20).map(w=>`<div class="wordrow">${btn('word:'+w.id,`<span><b>${E(w.word)}</b> <small>${E(w.pos)}</small></span><span>${E(w.def)}</span><span>${E(w.zh)}</span>`,'lookup')}<span class="tag">${st.cards[w.id]?'Box '+st.cards[w.id].box:'New'}</span>${sound(w)}${bookmark(w)}</div>`).join('')||'<p class="placeholder">No matching words. Try another collection or filter.</p>'}`
}
function progress(){
 const c=Object.values(st.cards), all=Object.values(st.days), total=all.reduce((a,d)=>a+d.n,0), hits=all.reduce((a,d)=>a+d.hits,0)
 const dates=range(month?30:7).map(i=>day(i-(month?29:6)))
 const count=k=>dates.reduce((a,key)=>a+(st.days[key]?.[k]||0),0)
 const peak=Math.max(1,...dates.map(i=>st.days[i]?.n||0))
 const mistakes=words.filter(w=>st.cards[w.id]?.miss).sort((a,b)=>st.cards[b.id].miss-st.cards[a.id].miss).slice(0,7)
 const upcoming=c.filter(a=>a.due>day()).map(a=>a.due),future=[...new Set(upcoming)].sort().slice(0,5)
 const box5=c.filter(x=>x.box===5).length
 const learned=c.filter(x=>x.seen>x.miss).length
 return `<div class="titlebar"><h1>Progress</h1>${btn('goal',I('target',18)+'Daily goal · '+st.goal,'secondary')}</div>
 <div class="metrics">${[['Words learned',learned,'At least one correct recall'],['Mastered',box5,'Reached Box 5'],['Accuracy',total?Math.round(hits/total*100)+'%':'—',total+' attempts'],['Study streak',streak(st.days),'Consecutive days']].map(([t,v,l])=>`<article class="panel"><span>${t}</span><strong>${v}</strong><small>${l}</small></article>`).join('')}</div>
 <div class="workspace dashboard"><div class="columns"><section class="panel">
 <div class="row"><h2>Study activity</h2><div class="segments">${btn('week','7 days',!month?'active':'')}${btn('month','30 days',month?'active':'')}</div></div>
 <p class="muted smalltext">${count('fresh')} new · ${count('n')} attempts · ${count('hits')} correct</p>
 <div class="graph ${month?'monthly':''}">${dates.map((key,i)=>{
  const n=st.days[key]?.n||0
  return btn('day:'+key,`<div style="height:${100*n/peak}%" class="barfill"></div><small>${month?(i%6===0?key.slice(-2):''):new Date(key+'T12:00:00').toLocaleDateString('en',{weekday:'short'})}</small>`,'baritem '+(chartDay===key?'chosen':''),key+' · '+n+' attempts')
 }).join('')}</div><div class="caption">${chartDay?`${chartDay} · ${st.days[chartDay]?.n||0} attempts, ${st.days[chartDay]?.hits||0} correct`:'Select a day for details'}</div></section>
 <section class="panel"><div class="row"><h2>Most missed</h2>${mistakes.length?btn('drill','Practice these','link'):''}</div>
 ${mistakes.map(w=>btn('word:'+w.id,`<b>${E(w.word)}</b><span>${st.cards[w.id].miss} missed</span>`,'row line')).join('')||'<p class="placeholder">Your difficult words will appear here after a miss.</p>'}</section>
 <section class="panel"><h2>Upcoming reviews</h2>${[day(),...future].map(k=>`<div class="row line">${k===day()?'Due now':new Date(k+'T12:00:00').toLocaleDateString('en',{month:'short',day:'numeric'})}<b>${k===day()?c.filter(x=>x.due<=k).length:upcoming.filter(x=>x===k).length} words</b></div>`).join('')}</section></div>${side()}</div>`
}
function pop(key,title,body,wide=false){
 dialog=key;modal.className=wide?'wide':''
 modal.innerHTML=`<div class="pophead row"><h2>${E(title)}</h2>${icon('close','close','Close')}</div><div class="popbody">${body}</div>`
 if(!modal.open){modal.showModal();modal.scrollTop=0}
}
function close(){modal.close();dialog='';$('#modalmsg')?.remove()}
const foot=(act,label,second='')=>`<div class="popfoot">${second}${btn(act,label,'action')}</div>`
function setup(){
 draft={...structuredClone(st.preset),count:st.count,scene:st.scene,size:st.size,saveName:''}
 setupView()
}
function setupView(){
 const p=draft
 const error=conflict(p), found=error?[]:decklist(st,words).filter(w=>usable(w,p))
 const item=found.find(x=>x.id===st.session?.q[0])||found[0]
 const warn=error||(!found.length?'No words in this deck have all the required fields.':p.input==='match'&&found.length<2?'Matching needs at least two cards.':'')
 pop('setup','Study settings',`<div class="setupgrid"><div class="settings">
 <div><label for="preset">Start from a preset</label>${select('preset',Object.fromEntries([[-1,'Custom'],...[...modes,...st.presets].map((x,i)=>[i,x.name])]),[...modes,...st.presets].findIndex(x=>x.name===p.name))}</div>
 <div><label>Show me <small>Choose one or more hints</small></label><div class="chips">${Object.entries(prompts).map(([key,t])=>btn('hint:'+key,(p.hints.includes(key)?I('check',14):'')+t,'chip '+(p.hints.includes(key)?'selected':''),'',`aria-pressed="${p.hints.includes(key)}"`)).join('')}</div></div>
 <div><label for="answer">I want to recall</label>${select('answer',answers,p.answer)}</div>
 <div><label>Answer with</label><div class="chips">${Object.entries(inputs).map(([key,t])=>btn('input:'+key,I(key==='text'?'type':key,15)+t,'chip '+(p.input===key?'selected':''),'',`aria-pressed="${p.input===key}"`)).join('')}</div></div>
 </div><div class="settings rightset"><div><label>Card preview</label><div class="mini">${warn?`<p class="warning">${warn}</p>`:`${allHints(item,p,true)}<small>${inputs[p.input]} · ${answers[p.answer]}</small>`}</div><small>${found.length.toLocaleString('en-US')} eligible words in ${E(nameDeck(st.deck))}</small></div>
 <div class="two"><div><label for="count">Session size</label>${select('count',{5:'5 cards',10:'10 cards',20:'20 cards',30:'30 cards',40:'40 cards',50:'50 cards',100:'100 cards'},p.count)}</div>
 <div><label for="size">Text size</label>${select('size',{'0.87':'Compact',1:'Regular','1.16':'Large'},p.size)}</div></div>
 <div><label for="scene">Card artwork</label>${select('scene',{alpine:'Lavender peaks',moss:'Evergreen lake',rose:'Peach sunset',plain:'Minimal'},p.scene)}</div>
 <div><label for="saveName">Save as preset <small>Optional</small></label><input id="saveName" maxlength="36" placeholder="Preset name" value="${E(p.saveName)}"></div></div></div>
 <div class="popfoot"><span class="muted smalltext">${warn||'Changes keep your learning history.'}</span>${btn('apply','Apply settings','action','',warn?'disabled':'')}</div>`,true)
}
function queueView(){
 pop('queue','Study queue',`<p class="muted">${E(nameDeck(st.deck))} · ${E(st.preset.name)}</p>${Object.entries(queues).map(([id,label])=>{
 const count=collect(st,words,id).length
 return btn('start:'+id,`<span>${label}</span><b>${count}</b>`,'row line','',''+(count?'':'disabled'))
 }).join('')}<p class="muted smalltext">Daily study puts missed and due cards first. Free practice includes every eligible word and can be repeated anytime.</p>`)
}
function presetView(){
 pop('presets','Choose a study mode',`${[...modes,...st.presets].map((p,i)=>`<div class="inline">${btn('preset:'+i,I(p.input==='text'?'type':p.input,21)+`<span><b>${E(p.name)}</b><small>${p.hints.map(h=>prompts[h]).join(' + ')} · ${inputs[p.input]}</small></span>${p.name===st.preset.name?I('check',17):''}`,'presetrow')}${i>=modes.length?icon('delpreset:'+(i-modes.length),'trash','Remove preset'):''}</div>`).join('')}${foot('setup','Customize mode')}`)
}
function decks(){
 const rows=['core','all','both','extra','saved',...st.custom.map(x=>x.id)]
 pop('deck','Choose a deck',`${rows.map((id,i)=>btn('studyDeck:'+id,box(i%5+1)+`<span><b>${E(nameDeck(id))}</b><small>${decklist(st,words,id).length.toLocaleString('en-US')} words${id==='both'?' · duplicates removed':''}</small></span>${id===st.deck?I('check',18):''}`,'presetrow')).join('')}${foot('create','Create deck')}`)
}
function editDeck(id){
 const d=st.custom.find(c=>c.id===id)
 editId=id;editSet=new Set(d?.ids||[])
 pop('edit',d?'Edit deck':'Create a deck',`<label for="deckName">Deck name</label><input id="deckName" maxlength="45" value="${E(d?.name||'')}" placeholder="e.g. Tricky spellings"><div class="search editor">${I('search',18)}<input id="editSearch" placeholder="Find a word or meaning" aria-label="Find a word"></div>
 <div class="row"><span id="editCount"></span>${btn('addResults','Select results','link')}${btn('clearResults','Clear selection','link')}</div><div id="editList"></div>${foot('saveDeck','Save deck',d?btn('deleteDeck','Delete deck','link danger'):'')}`)
 editorList()
}
function editorList(){
 const result=resultWords('all',$('#editSearch').value)
 if(!$('#editSearch').value)result.sort((x,y)=>Number(editSet.has(y.id))-Number(editSet.has(x.id)))
 $('#editCount').textContent=editSet.size+' selected'
 $('#editList').innerHTML=result.map(w=>`<label class="line"><input data-word="${w.id}" type="checkbox" ${editSet.has(w.id)?'checked':''}>${E(w.word)}<small>${E(w.zh)}</small></label>`).join('')||'<p>No matches</p>'
}


function profile(){
 pop('profile',account.name?'Your account':'Guest session',`<div class="identity"><span class="avatar">${I('user',22)}</span><div><b>${E(account.name||'Guest')}</b><small>${account.id?'Saved to your personal account':'Progress is stored in this browser'}</small></div></div>
 ${btn('goal',`<span>Daily goal</span><b>${st.goal} words</b>`,'row line')}
 ${btn('theme',`<span>Color theme</span><b>${st.theme==='light'?'Light':'Dark'}</b>`,'row line')}
 ${btn('keys','Keyboard shortcuts','row line')}
 ${account.hosted?'<a class="link" target="_top" href="/signout-with-chatgpt?return_to=%2F">Sign out</a>':account.name?foot('logout','Sign out'):local?'<p>This demo saves progress in your browser. Use the Node server for separate accounts.</p>':foot('register','Create account',btn('login','Sign in','link'))}`)
}
function auth(create){
 pop('auth',create?'Create account':'Sign in',`<form id="auth" data-create="${create}"><p class="muted">${create?'Your current guest progress will move into this account. Pick a username you can remember.':'Open your personal decks, reviews and progress.'}</p><label for="username">Username</label><input id="username" autocomplete="username" pattern="[A-Za-z0-9_\\-]{3,28}" required maxlength="28" placeholder="3–28 letters, digits, _ or -">
 <label for="password">Password</label><input type="password" id="password" autocomplete="${create?'new':'current'}-password" minlength="12" maxlength="128" required placeholder="At least 12 characters">
 <p class="warning" id="authError" role="alert"></p><div class="popfoot">${btn(create?'login':'register',create?'Sign in instead':'Create account','link')}<button class="action">${create?'Create account':'Sign in'}</button></div></form>`)
}
function restart(mode='daily',subset=null,newDeck=st.deck,p=st.preset){
 const temp={...st,deck:newDeck,preset:p}
 let s=makeSession(temp,words,mode,subset)
 if(!s&&mode==='daily')s=makeSession(temp,words,'all')
 if(!s){toast(p.input==='match'?'Choose at least two eligible words for matching.':'No cards here yet. Choose another deck or study mode.');return false}
 st.deck=newDeck;st.preset=p;st.session=s;conf={};tab='study';close();save();render();scrollTo(0,0);return true
}
function applyPreset(p,count=st.count){
 const prev=st.session
 const remainder=prev?.q.filter(id=>usable(words[id],p))
 const keep=remainder?.length>= (p.input==='match'?2:1)&&count===st.count
 if(!keep){
  const before=st.count;st.count=count
  if(!restart('daily',null,st.deck,p)){st.count=before;return false}
 }else{
  st.preset=p
  if(prev.q.length!==remainder.length){
   const eligible=new Set(remainder);prev.ids=prev.ids.filter(id=>!prev.q.includes(id)||eligible.has(id));prev.q=remainder
  }
  tab='study';conf={};close();save();render()
 }
 return true
}
function mark(rate){grade(st,st.session.q[0],rate);save()}
function submit(value){
 const w=words[st.session.q[0]],ok=check(w,st.preset,value)
 conf.result={ok,value};conf.badID=w.id
 conf.undo={day:day(),session:structuredClone(st.session),card:st.cards[w.id],stats:structuredClone(st.days[day()])}
 mark(ok?2:0);render()
}
function undo(){
 const {day:k,session,card,stats}=conf.undo
 st.session=session
 if(card)st.cards[conf.badID]=card;else delete st.cards[conf.badID]
 if(stats)st.days[k]=stats;else delete st.days[k]
}
function advance(){conf={};render()}
function press(code,b){
 const [action,id]=code.split(':'),n=Number(id),s=st.session,p=st.preset
 const w=words[conf.badID??s?.q[0]]
 switch(action){
  case 'tab':tab=id;focus=false;render();scrollTo(0,0);break
  case 'close':close();activate();break
  case 'theme':st.theme=st.theme==='light'?'dark':'light';save();render();if(dialog==='profile')profile();break
  case 'focus':focus=!focus;render();break
  case 'profile':profile();break
  case 'login':case 'register':auth(action==='register');break
  case 'logout':
   if(saving||error){toast('Please wait for your last save.');return}
   api('logout',{}).then(()=>{close();loadUser({})}).catch(e=>toast(e.message));break
  case 'retrySave':error='';showSaveError();flush();break
  case 'goal':pop('goal','Daily goal',`<label for="goal">Different words studied per day</label><input type="number" id="goal" min="1" max="1700" value="${st.goal}"><p class="muted">Both new words and reviews count. Repeating the same word counts once.</p>${foot('saveGoal','Save goal')}`);break
  case 'saveGoal':{
   const goal=Number($('#goal').value)
   if(!Number.isInteger(goal)||goal<1||goal>1700){toast('Choose 1 to 1,700 words.');return}
   st.goal=goal;close();save();render();break
  }
  case 'boxes':pop('boxes','The five-box method',`<p>Each word starts in Box 1. A correct answer moves it forward one box. A miss moves it back one and adds it to your mistake queue.</p>${intervals.slice(1).map((d,i)=>`<div class="row line"><span class="inline">${box(i+1)}Box ${i+1}</span>${i?'Every '+d+' days':'Every day'}</div>`).join('')}<p>Again moves back one. Hard stays in place, Good moves up one, and Easy moves up two. Box 5 is mastery. Select any box to study its words early.</p>`);break
  case 'keys':pop('keys','Keyboard shortcuts',Object.entries({'Space':'Flip card','Enter':'Submit or continue','1 – 4':'Rate from Again to Easy','A – D':'Choose an answer','B':'Bookmark word','F':'Focus mode','S':'Study settings','Esc':'Close or leave focus mode'}).map(([k,v])=>`<div class="row line">${v}<kbd>${k}</kbd></div>`).join(''));break
  case 'deck':decks();break
  case 'queue':queueView();break
  case 'start':restart(id);break
  case 'box':restart('box'+n);break
  case 'mistakes':if(s?.retry.length){const single=p.input==='match'&&s.retry.length===1;restart('missed',s.retry,st.deck,single?{...p,input:'flip',name:'Single card review'}:p);if(single)toast('One word left. Flip and rate it to review.')}break
  case 'drill':restart('missed',words.filter(x=>st.cards[x.id]?.miss).sort((a,b)=>st.cards[b.id].miss-st.cards[a.id].miss).slice(0,7).map(x=>x.id),'all');break
  case 'studyDeck':restart('daily',null,id);break
  case 'presets':presetView();break
  case 'preset':applyPreset([...modes,...st.presets][n]);break
  case 'delpreset':st.presets.splice(n,1);save();presetView();break
  case 'setup':setup();break
  case 'hint':{
   const a=draft.hints;draft.hints=a.includes(id)?a.filter(k=>k!==id):[...a,id]
   draft.name='Custom';setupView();break
  }
  case 'input':draft.input=id;draft.name='Custom';setupView();break
  case 'apply':{
   const {name,hints,input,answer,saveName,count,size,scene}=draft
   const title=saveName.trim()
   if(title&&modes.some(p=>p.name.toLowerCase()===title.toLowerCase())){toast('Pick a name different from the built-in presets.');return}
   const config={name:title||name,hints,input,answer}
   if(!applyPreset(config,Number(count)))return
   if(title)st.presets=[...st.presets.filter(p=>p.name!==title),config]
   st.size=Number(size);st.scene=scene;save();render();toast(title?'Preset saved':'Study settings updated');break
  }
  case 'voice':speak(words[n]);break
  case 'star':
   st.stars=st.stars.includes(n)?st.stars.filter(i=>i!==n):[...st.stars,n]
   save();if(tab==='library')$('#list').innerHTML=list();else render()
   if(dialog==='word')wordView(words[n]);break
  case 'shuffle':{
   if(!s||s.q.length<2||conf.result){toast('Shuffle is available before answering with two or more cards left.');return}
   const first=s.q[0];s.q=shuffle(s.q)
   if(s.q[0]===first)s.q.push(s.q.shift())
   conf={};save();render();toast('Remaining cards shuffled');break
  }
  case 'flip':if(!w||conf.result||p.input!=='flip')return;conf.result={ok:true};render();break
  case 'unknown':if(w&&!conf.result)submit('');break
  case 'choose':if(w&&!conf.result&&conf.options?.[n])submit(conf.options[n]);break
  case 'continue':advance();break
  case 'accept':if(conf.undo){undo();mark(2);advance();toast('Accepted as correct')}break
  case 'rate':
   if(!conf.result?.ok)return
   if(conf.undo)undo()
   mark(n);advance();break
  case 'left':conf.left=n;if(p.hints.includes('audio'))speak(words[n]);render();break
  case 'right':{
   if(conf.left==null){toast('Pick a hint on the left first.');return}
   const l=conf.left, a=answer(words[l],p), correct=a===answer(words[n],p)
   if(correct&&l!==n){const ia=conf.right.indexOf(l),ib=conf.right.indexOf(n);[conf.right[ia],conf.right[ib]]=[n,l]}
   conf.note=`<span class="${correct?'positive':'danger'}">${correct?'Correct':'Review'} · ${E(words[l].word)} — ${E(a)}</span>`
   grade(st,l,correct?2:0);conf.left=null;conf.used.push(l);save();render();break
  }
  case 'filter':filter=id;query='';status='any';page=0;render();break
  case 'word':wordView(words[n]);break
  case 'prev':case 'next':page+=action==='prev'?-1:1;$('#list').innerHTML=list();$('.filters').scrollIntoView({block:'nearest'});break
  case 'create':case 'edit':editDeck(id);break
  case 'addResults':resultWords('all',$('#editSearch').value).forEach(w=>editSet.add(w.id));editorList();break
  case 'clearResults':editSet.clear();editorList();break
  case 'saveDeck':{
   const name=$('#deckName').value.trim()
   if(!name||!editSet.size){toast('Name your deck and choose at least one word.');return}
   const key=editId||'d'+Date.now()
   st.custom=st.custom.filter(d=>d.id!==key).concat({name,id:key,ids:[...editSet]})
   if(st.deck===key)st.session=startDaily(st,words)
   close();filter=key;tab='library';focus=false;page=0;query='';status='any';conf={};save();render();break
  }
  case 'deleteDeck':pop('delete','Remove this deck?',`<p>Your progress and bookmarks will stay saved.</p>${foot('remove','Remove deck',btn('close','Cancel','link'))}`);break
  case 'remove':st.custom=st.custom.filter(x=>x.id!==editId)
   if(st.deck===editId){st.deck='core';st.session=startDaily(st,words);conf={}}
   filter='all';close();save();render();break
  case 'week':case 'month':month=action==='month';chartDay='';render();break
  case 'day':chartDay=id;render();break
 }
}
function wordView(w){
 pop('word','Word details',`${details(w)}<p class="muted smalltext">SAT 1700 · PDF page ${w.page}${w.core?' &nbsp; · &nbsp; SAT 800 · PDF page '+w.corePage:''}</p>${st.cards[w.id]?`<p>Box ${st.cards[w.id].box} · Next review ${st.cards[w.id].due}</p>`:''}<div class="popfoot">${bookmark(w)}${btn('close','Done','action')}</div>`)
}
document.addEventListener('click',e=>{
 if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();return}
 const button=e.target.closest('[data-act]')
 if(button){e.preventDefault();press(button.dataset.act,button)}
 else if(!modal.open&&e.target.closest('.front')&&st.preset.input==='flip'&&!getSelection()?.toString())press('flip')
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 if(e.target.id==='response'){const v=$('#typed').value.trim();if(v)submit(v);else toast('Type an answer first.');return}
 if(e.target.id==='auth'){
  const form=e.target,create=form.dataset.create==='true'
  const submitBtn=form.querySelector('.action')
  submitBtn.disabled=true
  try{
   const user=await api(create?'register':'login',{username:$('#username').value.trim(),password:$('#password').value})
   if(create)user.state=st
   close();loadUser(user)
   if(create){save();if(!error){try{localStorage.removeItem(storageKey)}catch{}}}
   toast('Signed in as '+user.name)
  }catch(error){form.querySelector('#authError').textContent=error.message;submitBtn.disabled=false}
 }
})
document.addEventListener('input',e=>{
 const t=e.target
 if(t.id==='search'){query=t.value;page=0;$('#list').innerHTML=list()}
 if(t.id==='editSearch')editorList()
 if(t.id==='typed')conf.typed=t.value
 if(t.id==='saveName')draft.saveName=t.value
})
document.addEventListener('change',e=>{
 const {id,value,dataset,checked}=e.target
 if(dataset.word!=null){const n=Number(dataset.word);if(checked)editSet.add(n);else editSet.delete(n);$('#editCount').textContent=editSet.size+' selected'}
 if(id==='deckfilter'||id==='status'){if(id==='status')status=value;else filter=value;page=0;render()}
 if(dialog==='setup'){
  if(id==='preset'&&Number(value)===-1)draft.name='Custom';if(id==='preset'&&Number(value)!==-1)Object.assign(draft,structuredClone([...modes,...st.presets][Number(value)]))
  if(id==='answer'){draft.answer=value;draft.name='Custom'}
  if(['count','size','scene'].includes(id))draft[id]=value
  if(['preset','answer'].includes(id))setupView()
 }
})
modal.addEventListener('cancel',()=>{dialog=''})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing||modal.open||tab!=='study')return
 const key=e.key.toLowerCase()
 if(key==='escape'&&focus){press('focus');return}
 if(e.target.matches('input,textarea,select'))return
 if(e.target.closest('button')&&(key==='enter'||key===' '))return
 const s=st.session,w=words[conf.badID??s?.q[0]]
 let act=({b:w?'star:'+w.id:'',f:'focus',s:'setup'})[key]
 if(conf.result){
  if(key==='enter'||key===' ')act=conf.result.ok?'rate:2':'continue'
  if(/^[1-4]$/.test(key)&&conf.result.ok)act='rate:'+(Number(key)-1)
 }else if(key===' '&&w)act='flip'
 else if(/^[a-d]$/.test(key)&&conf.options)act='choose:'+('abcd'.indexOf(key))
 else if(key==='enter'&&conf.pairs&&conf.used.length===conf.pairs.length)act='continue'
 if(act){e.preventDefault();press(act)}
})
async function boot(){
 try{
  local=!!window.WORDFOLD_DATA
  const [vocab,user]=local?[window.WORDFOLD_DATA,{}]:await Promise.all([fetch('/vocab.json').then(r=>r.json()),api('me')])
  words=vocab;loadUser(user)
 }catch(e){root.innerHTML='<div class="splash">Unable to load Wordfold. '+E(e.message)+' <a href="/">Retry</a></div>'}
}
boot()

