// One request per text and language. Translations stay in memory until the tab closes.
export const languages={'zh-CN':'简体中文','zh-TW':'繁體中文',ja:'日本語',ko:'한국어',fr:'Français',es:'Español',de:'Deutsch',pt:'Português',it:'Italiano',ru:'Русский'}
const LIMIT=500  // bytes MyMemory accepts at a time

export function createTranslator(request=(...args)=>fetch(...args),timeout=12000){
  const done=new Map(),pending=new Map()
  async function ask(words,language){
    if(new TextEncoder().encode(words).length>LIMIT)throw new Error('tooLong')
    const url=new URL('https://api.mymemory.translated.net/get')
    url.searchParams.set('langpair','en|'+language)
    url.searchParams.set('q',words)
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout)
    try{
      const res=await request(url.href,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
      const json=await res.json(),text=json.responseData?.translatedText
      if(json.quotaFinished||/^MYMEMORY WARNING/.test(text)||Number(json.responseStatus)===429||res.status===429)throw new Error('dailyLimit')
      if(!res.ok||Number(json.responseStatus)!==200||typeof text!=='string'||!text)throw new Error('No translation')
      return text
    }finally{clearTimeout(timer)}
  }
  const key=(words,language)=>language+'\n'+words
  return {
    peek:(words,language)=>done.get(key(words,language)),
    find(words,language){
      const id=key(words,language)
      if(done.has(id))return Promise.resolve(done.get(id))
      if(!pending.has(id))pending.set(id,ask(words,language).then(text=>{done.set(id,text);return text}).finally(()=>pending.delete(id)))
      return pending.get(id)
    }
  }
}
