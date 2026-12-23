// node dictionary.mjs path/to/ecdict.csv [folder for the full dictionary]
// Common words go into the plugin. All words go into the folder, one file per letter: see docs/development.md.
import {parse} from 'csv-parse'
import {createHash} from 'node:crypto'
import {createReadStream,mkdirSync,writeFileSync} from 'node:fs'
const [,,csv,full]=process.argv,COMMON=20000
const parts=Object.create(null),common=new Set()
let count=0
const rows=createReadStream(csv).pipe(parse({columns:true,bom:true}))
for await(const {word,phonetic,translation,definition,exchange,tag,collins,oxford,bnc,frq} of rows){
  const key=word.toLowerCase()
  if(!/^[a-z][a-z'-]*$/.test(key)||(!translation&&!definition))continue
  // Listed for exams, marked by a learner's dictionary, or often used (rank 0 means unknown).
  if(tag||+collins||+oxford||[bnc,frq].some(rank=>+rank&&+rank<=COMMON))common.add(key)
  const part=parts[key[0]]??=Object.create(null)
  if(part[key] && word!==key)continue
  if(!part[key])count++
  const lines=s=>s.split('\\n').slice(0,4).join('\n')
  part[key]=[phonetic,lines(translation),lines(definition),exchange.match(/(?:^|\/)0:([^/]+)/)?.[1]||'']
}
// The forms of a common word and the base of a common form belong together.
const pairs=Object.values(parts).flatMap(part=>Object.entries(part)).map(([key,entry])=>[key,entry[3].toLowerCase()]).filter(([,base])=>base)
for(const [key,base] of pairs)if(common.has(key)&&parts[base[0]]?.[base])common.add(base)
for(const [key,base] of pairs)if(common.has(base))common.add(key)
function write(dir,keep){
  mkdirSync(dir,{recursive:true})
  for(const [letter,part] of Object.entries(parts)){
    const text=JSON.stringify(Object.fromEntries(Object.entries(part).filter(([key])=>keep(key))))
    writeFileSync(dir+'/'+letter+'.json',text)
    if(dir===full)console.log(`  ${letter}:'${createHash('sha256').update(text).digest('base64')}',`)
  }
}
write('addon/content/dict',key=>common.has(key))
if(full)write(full,()=>true)
console.log(common.size,'common words of',count)
