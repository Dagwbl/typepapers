// Looks words up in the ECDICT shards away from the typing thread: parsing a shard takes tens of milliseconds.
const cache=new Map()
let chain=Promise.resolve()
onmessage=({data:{id,words}})=>{chain=chain.then(()=>answer(id,words))}
async function load(words){
  const wanted={}
  for(const w of words)if(!cache.has(w))(wanted[w[0]]??=[]).push(w)
  for(const [key,list] of Object.entries(wanted)){
    const part=await (await fetch(new URL('dict/'+key+'.json',self.location.href))).json()
    for(const w of list)cache.set(w,Object.hasOwn(part,w)?part[w]:null)
  }
}
async function answer(id,words){
  try{
    await load(words)
    // An inflected form ("investigates") is explained by its base form.
    await load(words.map(w=>cache.get(w)?.[3]).filter(b=>/^[a-z]/.test(b||'')))
    postMessage({id,entries:words.map(w=>{
      const entry=cache.get(w),base=entry&&cache.get(entry[3])
      return base?[entry[0]||base[0],base[1]||entry[1],base[2]||entry[2],entry[3]]:entry
    })})
  }catch(e){postMessage({id,error:String(e)})}
}
