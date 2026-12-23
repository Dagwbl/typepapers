// Light/dark theme. 'system' follows the OS; the toolbar toggle picks an explicit theme.
import {ref,computed,watchEffect} from 'vue'
import {paletteVariables} from './palettes.mjs'

export function resolveTheme(theme,systemDark){
  return theme==='dark'||(theme!=='light'&&systemDark)?'dark':'light'
}

export function useTheme(options){
  const media=globalThis.matchMedia?.('(prefers-color-scheme: dark)')
  const systemDark=ref(!!media?.matches)
  media?.addEventListener?.('change',e=>{systemDark.value=e.matches})
  const dark=computed(()=>resolveTheme(options.theme,systemDark.value)==='dark')
  watchEffect(()=>{
    const root=globalThis.document?.documentElement
    if(!root)return
    root.style.colorScheme=options.theme==='system'?'light dark':options.theme
    for(const [name,value] of Object.entries(paletteVariables(options.palette,options.mainColor)))root.style.setProperty(name,value)
    root.dataset.theme=dark.value?'dark':'light'
  })
  function toggleTheme(){
    const next=dark.value?'light':'dark'
    // Back to 'system' when the choice matches the OS, so it keeps following it.
    options.theme=resolveTheme('system',systemDark.value)===next?'system':next
  }
  return {dark,toggleTheme}
}
