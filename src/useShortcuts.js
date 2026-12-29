import {computed,inject,provide} from 'vue'
import {defaultBindings,formatKey,platform,shortcutError} from './shortcuts.mjs'

const context=Symbol('practice shortcuts')
export const useShortcuts=()=>inject(context)
export function provideShortcuts(options){
  const defaults=defaultBindings()
  const bindings=computed(()=>({...defaults,...options.shortcuts[platform]}))
  const byKey=computed(()=>new Map(Object.entries(bindings.value).filter(([,key])=>key).map(([id,key])=>[key,id])))
  const keyLabel=id=>formatKey(bindings.value[id])
  const keyHint=id=>keyLabel(id)?' ('+keyLabel(id)+')':''
  function save(custom){
    options.shortcuts={...options.shortcuts,[platform]:custom}
  }
  function assign(id,key){
    const error=shortcutError(id,key,bindings.value)
    if(error)return error
    const custom={...options.shortcuts[platform],[id]:key}
    if(defaults[id]===key)delete custom[id]
    save(custom)
    return ''
  }
  const api={defaults,bindings,byKey,keyLabel,keyHint,assign,reset:()=>save({})}
  provide(context,api)
  return api
}
