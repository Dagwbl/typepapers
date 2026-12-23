// Looks words up in ECDICT away from the typing thread: parsing one letter takes tens of milliseconds.
// The plugin brings the common words (dict/). The full dictionary is fetched once, one file per letter, and kept
// in the Zotero profile. It is the same set of files that the plugin shipped before 1.5, checked by their hashes.
const FULL='https://raw.githubusercontent.com/Dagwbl/typepapers/0b6e1deb66adbdb57f57993192e3d897698233c0/addon/content/dict/'
const HASHES={
  a:'1qwTup9cpCwPOQI2O4DaXupWDSXPipI7cDIui04lpzY=',
  b:'wXyKORTIgBt0Zl0T1EAD4qDpRbDydXpSwiEC3f0I23g=',
  c:'/AJ11sF1pF43F55u35RPpVepQ0LMgBGbp/jJNfecDhA=',
  d:'BluUISUaZZiLYxeeVl/cyzW/UaRM58vUS/kAaChlayI=',
  e:'8xy58uXdjFf/m5lQNXHFSOse7z8+gMU8W2gAHQJ0ymU=',
  f:'eDR5L85ROmx5RKLkl2og+gf+v3uSDM6B0JYdTKoCTiI=',
  g:'GFxFka+Rd3nG8L9vZyPA6xu/+qHZuz0JVuRt+YEdJuk=',
  h:'qqjaEgE/aIIitI0wdF8XyIKCVuj20wj1yo9xVs4TODo=',
  i:'WYz6vy/WHl9ZpVAAcdSJV9hT0K0l/BOiLtNjkFTjSmg=',
  j:'1N28EWkalN+fIWqFnKNcEzldFNPyXoGgHPedw+JD8R8=',
  k:'QG0eCxo6KrmA9aYhMCtIAVN47wW1rgS0JZzn2M0V79I=',
  l:'Q4rVcNy9DZwzLga6Zdyb9rzuzWkUwZaw1xm+owX9hmg=',
  m:'FZD42pIOIjg2oItQfj9P8XtiVSUjzLAb1/NddGItPU4=',
  n:'Q/WJ93eSPJPaWLCEJL81nK6ojWRBi34eMJ2wCgu2a3s=',
  o:'a60OBPyhuJ+3XjA117VUGuaTtdMQgQbawAs4qhqsiZo=',
  p:'hKge8dCkXRRqHTAnd4M7OsZOgtVZ079mRhZpLYH1OL4=',
  q:'0JjVJYWBmIMZMoqZRBjoBv5wEMoipqwPcFFsMCDjhgA=',
  r:'aXMDhZ+WhlMkZpPRUOyImMh4qi8GGtBgiqVhWvnRXKA=',
  s:'0eSolpCrrcdQ9GiUWwpL6PDtzm7z/UQVn+oWAB1gaeI=',
  t:'N4ODN+TSYtlKcnjzGs5WVnbYwgqwudxJ58xa8hbv2jE=',
  u:'k+UNn7607X/Dwm/mi1OXSQtcwU1F+Sii6RwWO6jbGa8=',
  v:'MjFf9HcH1C1kFAJqFONFWXCsLBKA7r6djTCL8NxMNVQ=',
  w:'OZcnhZ3h1wOE0l7LPm5ni6D9sT4RtfH2McFnnVGz+AI=',
  x:'WOO6flOHb/4RVgIQL36hKrKJxJLULXxLySPiJ+i2mrY=',
  y:'813DOgx2pR8iCy5SSzrLOn/BDaccPJzwLmezEulwbRY=',
  z:'8WluKCGUUtiwRLYbxIUyiAqgS1CWznSoOksFVcufJ70=',
}
const PATIENCE=4000,RETRY=60000
const cache=new Map(),loading=new Map(),recent=new Map()
let chain=Promise.resolve()
onmessage=({data})=>{
  if(data.fill)fill()
  else chain=chain.then(()=>answer(data))
}
// The files read last stay parsed, because words next to each other often share them.
async function read(name,get){
  if(!recent.has(name)){
    if(recent.size>=4)recent.delete(recent.keys().next().value)
    recent.set(name,get())
  }
  try{return await recent.get(name)}catch(e){recent.delete(name);throw e}
}
async function stored(key){
  if(!globalThis.IOUtils)return null  // a plain browser
  const dir=PathUtils.join(PathUtils.profileDir||await PathUtils.getProfileDir(),'typepapers-dictionary')
  await IOUtils.makeDirectory(dir,{ignoreExisting:true})
  return PathUtils.join(dir,key+'.json.lz4')
}
async function readFull(key){
  const path=await stored(key)
  if(path&&await IOUtils.exists(path))try{return JSON.parse(await IOUtils.readUTF8(path,{decompress:true}))}catch{}  // damaged: fetch it again
  const response=await fetch(FULL+key+'.json',{integrity:'sha256-'+HASHES[key]})
  if(!response.ok)throw new Error('Dictionary download failed: '+response.status)
  const text=await response.text()
  if(path)await IOUtils.writeUTF8(path,text,{compress:true,tmpPath:path+Math.random()+'.part'}).catch(e=>console.warn('Type Papers dictionary',e))
  return JSON.parse(text)
}
// One read at a time per letter. A letter that failed is left alone for a while.
function full(key){
  if(!loading.has(key)){
    const read=readFull(key)
    loading.set(key,read)
    read.then(()=>loading.delete(key),()=>setTimeout(()=>loading.delete(key),RETRY))
  }
  return loading.get(key)
}
// Fetches what is not here yet, so that every word can be looked up offline later.
async function fill(){
  for(const key of Object.keys(HASHES))try{
    const path=await stored(key)
    if(!path)return
    if(!await IOUtils.exists(path))await full(key)
  }catch{return}
}
// Fills the cache. Returns the letters whose full list could not be read in time.
async function load(words){
  const wanted={},late=[]
  for(const w of words)if(!cache.has(w)&&/^[a-z]/.test(w))(wanted[w[0]]??=[]).push(w)
  for(const [key,list] of Object.entries(wanted)){
    const pick=part=>{for(const w of list)if(Object.hasOwn(part,w))cache.set(w,part[w])}
    pick(await read(key,async()=>(await fetch(new URL('dict/'+key+'.json',self.location.href))).json()))
    if(list.every(w=>cache.has(w)))continue
    let timer
    try{
      pick(await Promise.race([read('full '+key,()=>full(key)),new Promise((_,no)=>{timer=setTimeout(no,PATIENCE)})]))
      for(const w of list)if(!cache.has(w))cache.set(w,null)
    }catch{late.push(key)}
    clearTimeout(timer)
  }
  return late
}
async function answer({id,words,plain}){
  try{
    const late=await load(words)
    // An inflected form ("investigates") is explained by its base form.
    if(!plain)await load(words.map(w=>cache.get(w)?.[3]).filter(Boolean))
    postMessage({id,late,entries:words.map(w=>{
      const entry=cache.get(w)||null,base=!plain&&entry&&cache.get(entry[3])
      return base?[entry[0]||base[0],base[1]||entry[1],base[2]||entry[2],entry[3]]:entry
    })})
  }catch(e){postMessage({id,error:String(e)})}
}
