// Adapted from TypeWords core/utils/wordLookup.ts (GPL-3.0), 2026-12-20.
// Resolve punctuation and inflections against local ECDICT shards.
const lookupCache=new Map()
const shards=new Map()
export function stripWordPunctuation(word) {
  return word.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g,'')
}
export async function resolveWordLookup(rawWord) {
  const query=stripWordPunctuation(rawWord).toLowerCase().replace(/'s$/,'')
  if(!/^[a-z]/.test(query)) return {query,data:null}
  if(lookupCache.has(query))return {query,data:lookupCache.get(query)}
  const key=query[0]
  try {
    if(!shards.has(key)){
      if(shards.size>=3)shards.delete(shards.keys().next().value)
      shards.set(key,fetch('./dict/'+key+'.json').then(response=>response.json()))
    }
    const part=await shards.get(key)
    const data=Object.hasOwn(part,query)?part[query]:null
    lookupCache.set(query,data)
    return {query,data}
  } catch {
    shards.delete(key)
    return {query,data:null}
  }
}
