import {parse} from 'csv-parse'
import {createReadStream, mkdirSync,writeFileSync} from 'node:fs'
const dir='addon/content/dict'
mkdirSync(dir,{recursive:true})
const parts=Object.create(null)
let count=0
const rows=createReadStream(process.argv[2]).pipe(parse({columns:true,bom:true}))
for await(const {word,phonetic,translation,definition,exchange} of rows){
  const key=word.toLowerCase()
  if(!/^[a-z][a-z'-]*$/.test(key)||(!translation&&!definition))continue
  const part=parts[key[0]]??=Object.create(null)
  if(part[key] && word!==key)continue
  if(!part[key])count++
  const lines=s=>s.split('\\n').slice(0,4).join('\n')
  part[key]=[phonetic,lines(translation),lines(definition),exchange.match(/(?:^|\/)0:([^/]+)/)?.[1]||'']
}
for(const [k,entries] of Object.entries(parts))writeFileSync(dir+'/'+k+'.json',JSON.stringify(entries))
console.log(count,'entries')
