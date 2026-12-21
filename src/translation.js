import {ref,watch} from 'vue'

export const languages={'zh-CN':'简体中文','zh-TW':'繁體中文',ja:'日本語',ko:'한국어',fr:'Français',es:'Español',de:'Deutsch',pt:'Português',it:'Italiano',ru:'Русский'}

export function useTranslation(target,options) {
  const consent=ref(), translated=ref(''), visible=ref(false), auto=ref(false), error=ref(false)
  const cache=new Map()
  const requested=ref('')
  let current
  const key=()=>options.language+'\n'+target.value
  function hide(){
    current?.abort()
    current=null
    visible.value=auto.value=error.value=false
    translated.value=''
  }
  function toggle(){
    if(visible.value) return hide()
    if(cache.has(key())){
      visible.value=true
      requested.value=target.value
      translated.value=cache.get(key())
    } else consent.value.showModal()
  }
  async function translate(continuous,request=target.value){
    consent.value.close()
    hide()
    visible.value=true
    auto.value=continuous
    requested.value=request
    const id=options.language+'\n'+request
    if(cache.has(id)){translated.value=cache.get(id);return}
    const controller=current=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),12000)
    try{
      const url=new URL('https://api.mymemory.translated.net/get')
      url.searchParams.set('langpair','en|'+options.language)
      if(new TextEncoder().encode(request).length>500) throw new RangeError()
      url.searchParams.set('q',request)
      const res=await fetch(url.href,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
      const json=await res.json()
      if(current!==controller)return
      const text=json.responseData?.translatedText
      if(!res.ok || Number(json.responseStatus)!==200 || json.quotaFinished || typeof text!=='string' || !text) throw new Error()
      translated.value=text
      cache.set(id,text)
    }catch(e){
      if(current!==controller)return
      error.value=true
      auto.value=false
      translated.value=e instanceof RangeError?'Sentence exceeds 500 bytes. Shorten it in Edit text.':'Translation unavailable. Check your connection or MyMemory quota.'
    }finally{clearTimeout(timeout)}
  }
  watch(target,()=>auto.value?translate(true):hide(),{flush:'sync'})
  watch(()=>options.language,hide)
  window.addEventListener('pagehide',hide,{once:true})
  return {requested,consent,translated,visible,auto,error,hide,toggle,translate}
}

