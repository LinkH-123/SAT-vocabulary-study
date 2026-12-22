import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {Script} from 'node:vm'
const get=file=>read('web/'+file,'utf8')
const logo='data:image/svg+xml;base64,'+Buffer.from(get('mark.svg')).toString('base64')
const js='(()=>{\nwindow.WORDFOLD_DATA='+get('vocab.json').replaceAll('<','\\u003c')+';\n'+['art','engine','app'].map(name=>get(name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'').replace('function ico(','function I(')).join('\n')+'\n})()'
new Script(js)
const html=get('index.html').replace('<link rel="stylesheet" href="/app.css">',()=>'<style>'+get('app.css')+'</style>').replace('<script type="module" src="/app.js"></script>',()=>'<script>'+js+'</script>').replaceAll('/mark.svg',logo)
write(process.argv[2]||'Wordfold.html',html)

