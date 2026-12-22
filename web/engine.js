export const intervals=[0,1,2,4,9,14]
export const modes=[
 ['Classic flashcards',['word'],'def','flip'],
 ['Spelling practice',['def'],'word','text'],
 ['Meaning recognition',['word'],'def','choice'],
 ['Translation practice',['zh'],'word','text'],
 ['Listening practice',['audio'],'word','text'],
 ['Context practice',['sentence'],'context','blank'],
 ['Matching pairs',['word'],'def','match'],
 ['Synonym challenge',['word'],'syn','choice'],
 ['Antonym challenge',['word'],'ant','choice']
].map(([name,hints,answer,input])=>({name,hints,answer,input}))
export const prompts={word:'English word',def:'English definition',zh:'Chinese translation',sentence:'Sentence with a blank',audio:'Audio pronunciation',syn:'Synonyms',first:'First letter'}
export const answers={word:'English spelling',def:'English definition',zh:'Chinese meaning',context:'Word in context',syn:'Synonym',ant:'Antonym'}
export const inputs={text:'Type answer',choice:'Multiple choice',flip:'Flip & rate',blank:'Fill in the blank',match:'Matching'}
export const queues={daily:'Daily study',new:'New words',due:'Due reviews',missed:'Mistakes',saved:'Bookmarks',all:'Free practice'}
export const init=()=>({goal:40,count:20,theme:'light',scene:'alpine',size:1,deck:'core',preset:modes[0],custom:[],presets:[],stars:[],cards:{},days:{},session:null})
export function day(offset=0,from=Date.now()){
 const d=new Date(from);d.setDate(d.getDate()+offset)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function streak(days){
 let i=days[day()]?0:1,n=0
 while(days[day(-i++)])n++
 return n
}
export const field=p=>p.answer==='context'?'word':p.answer
export function conflict(p){
 if(!p.hints.length)return 'Choose at least one hint.'
 if(p.hints.includes(field(p)))return 'Remove the hint that shows your answer.'
 if(p.input==='blank'&&field(p)!=='word')return 'Fill in the blank needs an English word as the answer.'
 if(p.input==='match'&&p.hints.length===1&&p.hints[0]==='first')return 'Add another hint so the pairs are distinct.'
 return ''
}
export function usable(w,p){
 return w&&w[field(p)]&&p.hints.every(k=>['first','audio'].includes(k)||w[k])
}
export function decklist(state,words,deck=state.deck){
 if(deck==='core')return words.filter(w=>w.core)
 if(deck==='all'||deck==='both')return words
 if(deck==='extra')return words.filter(w=>!w.core)
 const keys=new Set(deck==='saved'?state.stars:state.custom.find(d=>d.id===deck)?.ids)
 return words.filter(w=>keys.has(w.id))
}
export function collect(state,words,mode='daily',deck=state.deck,p=state.preset){
 const {cards}=state, due=w=>cards[w.id]?.due<=day()
 const score=w=>{const c=cards[w.id];return c?(c.wrong?5000:0)+(due(w)?1000:0)+c.miss*5+(5-c.box):-1}
 return decklist(state,words,deck).filter(w=>{
  const c=cards[w.id]
  if(!usable(w,p))return false
  switch(mode){
   case 'daily':return !c||due(w)||c.wrong
   case 'due':return due(w)
   case 'new':return !c
   case 'missed':return c?.wrong
   case 'saved':return state.stars.includes(w.id)
   case 'all':return true
   default:return mode==='box'+(c?.box||1)
  }
 }).sort((a,b)=>score(b)-score(a))
}
export function shuffle(items){
 const a=[...items]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function makeSession(st,words,mode='daily',subset=null){
 const candidates=subset?subset.map(id=>words[id]).filter(w=>usable(w,st.preset)):collect(st,words,mode)
 const count=subset?subset.length:st.count
 const order=mode==='all'&&!subset?shuffle(candidates):candidates
 const ids=order.slice(0,count).map(w=>w.id)
 if(!ids.length||st.preset.input==='match'&&ids.length<2)return null
 return {mode,q:ids,ids:[...ids],retry:[],correct:0,done:0,history:[],today:day()}
}
export function startDaily(state,words){
 let s=makeSession(state,words,'daily')
 if(s&&!Object.keys(state.cards).length&&state.deck==='core'&&state.preset.input==='flip'){
   const first=words.find(w=>w.word==='alleviate')
   if(first&&usable(first,state.preset)){s.q=[first.id,...s.q.filter(n=>n!==first.id)].slice(0,state.count);s.ids=[...s.q]}
 }
 return s
}
export function nextBox(prev,rate){
 return Math.max(1,Math.min(5,(prev?.box||1)+(rate===0?-1:rate===1?0:rate===2?1:2)))
}
export function grade(st,id,rate){
 if(!st.session?.q.includes(id)||!Number.isInteger(rate)||rate<0||rate>3)return false
 const s=st.session, old=st.cards[id], ok=rate>0, box=nextBox(old,rate)
 st.cards[id]={box,due:day(intervals[box]),seen:(old?.seen||0)+1,miss:(old?.miss||0)+Number(!ok),wrong:!ok}
 const d=st.days[day()]??={n:0,hits:0,fresh:0,ids:[]}
 if(!d.ids.includes(id))d.ids.push(id)
 d.n++;d.hits+=Number(ok);if(!old)d.fresh++
 if(!ok&&!s.retry.includes(id))s.retry.push(id)
 s.correct+=Number(ok);s.done++;s.history.push({id,ok})
 s.q.splice(s.q.indexOf(id),1)
}
export function normalize(s){return String(s).normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/[.。!，,?！？]+$/g,'').trim().replace(/\s+/g,' ')}
export function check(w,p,answer){
 const key=field(p), given=normalize(answer), exact=String(answer).toLowerCase().trim()
 if(key==='word')return exact===w.word.toLowerCase()
 let expected=w[key].split(key==='zh'?/[;；、，,\/]/:/[;；]/).concat(w[key])
 if(key==='def')expected.push(...w.syn.split(/[;,]/))
 const clean=v=>normalize(v).replace(/^(to|a|an|the) /,'')
 return !!clean(given)&&expected.some(v=>clean(given)===clean(v))
}
export function options(words,w,p){
 const key=field(p)
 const pool=shuffle(words.filter(x=>x.id!==w.id&&x[key]&&x[key]!==w[key]&&(!w.syn||x.word!==w.syn)&&(!w.ant||x.word!==w.ant)))
 const set=new Set([w[key]])
 for(const item of [...pool.filter(x=>x.pos===w.pos),...pool]){
  set.add(item[key]);if(set.size===4)break
 }
 return shuffle([...set])
}

