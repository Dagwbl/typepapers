// Commands use stable IDs so changing a default doesn't discard a user's binding.
export const mac=/Mac/.test(globalThis.navigator?.platform)
export const platform=mac?'mac':'other'
const arrows={ArrowLeft:'⬅',ArrowRight:'➡',ArrowUp:'⬆',ArrowDown:'⬇'}
const modifiers=['Control','Meta','Alt','Shift','AltGraph']
export function getShortcutKey(e){
  if(e.isComposing||e.keyCode===229||(e.ctrlKey&&e.getModifierState?.('AltGraph'))||modifiers.includes(e.key))return ''
  let key=e.key
  if(!key||key==='Dead'||key==='Process'||key==='Unidentified')return ''
  if(key===' ')key='Space'
  else if(e.shiftKey&&/^Digit[0-9]$/.test(e.code))key=e.code.slice(5)
  else if(/^[a-z]$/i.test(key))key=key.toUpperCase()
  else if((e.ctrlKey||e.metaKey||e.altKey)&&/^Key[A-Z]$/.test(e.code))key=e.code.slice(3)
  else if(Object.hasOwn(arrows,key))key=arrows[key]
  return [e.ctrlKey&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',e.metaKey&&'Meta',key].filter(Boolean).join('+')
}
export function formatKey(binding,isMac=mac){
  const symbols=isMac?{Ctrl:'⌃',Alt:'⌥',Shift:'⇧',Meta:'⌘',Enter:'↩',Tab:'⇥'}:{Meta:'Super'}
  const names={...symbols,'⬅':'←','➡':'→','⬆':'↑','⬇':'↓',Escape:'Esc'}
  return binding.split('+').map(k=>names[k]||k).join(isMac?'':' + ')
}
export function bindingError(key,isMac=mac){
  if(key==='Tab'||key==='Shift+Tab')return ''
  if(!/^(Ctrl\+)?(Alt\+)?(Shift\+)?(Meta\+)?([A-Z0-9]|Space|Enter|⬅|➡|⬆|⬇|F(?:[1-9]|1[0-2]))$/.test(key))
    return 'Use a letter, number, arrow, Return, Space or F1–F12 with a modifier.'
  if(!/^(Ctrl\+|Alt\+|(?:Shift\+)?Meta\+|F\d)/.test(key))
    return 'Add a modifier so ordinary typing stays available.'
  if(isMac&&(/^(Ctrl\+|Meta\+|Ctrl\+Alt\+|Ctrl\+Meta\+|Alt\+Meta\+)Space$/.test(key)||
    /^(Shift\+)?Meta\+[ACFHMNOQPSTVWXZ]$/.test(key)||/^Alt\+(Shift\+)?[A-Z0-9]$/.test(key)))
    return 'This combination is used by macOS or text entry. Choose another.'
  if(!isMac&&(/^(Ctrl\+[ACFNPQRSTVWXZ]|Alt\+F4)$/.test(key)||key.includes('Meta+')))
    return 'This combination is used by the system or text editing.'
  return ''
}
export const commands=[
  ['review','Review and notebook','Alt+Y'],
  ['notes','Sentence notebook','Alt+N'],
  ['pattern','Practice the pattern of this sentence','Alt+I'],
  ['vocabulary','Vocabulary practice','Alt+U'],
  ['save','Save sentence','Alt+Z'],
  ['replay','Replay sentence','Ctrl+Space'],
  ['previous','Previous sentence','Alt+⬅'],
  ['next','Next sentence','Alt+➡'],
  ['focus','Toggle focus mode','Alt+F'],
  ['words','Word notebook (alternate)','Alt+M'],
  ['queue','Practice queue','Alt+Q'],
  ['report','Practice report','Alt+B'],
  ['listen','Read aloud','Alt+L'],
  ['retry','Retry sentence','Alt+R'],
  ['hide','Hide or show the text','Alt+D'],
  ['speak','Speak instead of typing','Alt+Enter'],
  ['hint','Reveal or hide current word','Alt+H'],
  ['lookup','Look up current word','Alt+W'],
  ['translate','Show or hide translations','Alt+T'],
  ['writing','Writing patterns','Alt+A'],
  ['check','Check your reading','Alt+C'],
  ['phrases','Review phrases','Alt+V'],
  ['statistics','Learning statistics','Alt+G'],
  ['source','Choose a section or highlights','Alt+S'],
  ['outline','Show or hide the outline','Alt+O'],
  ['sentenceNotes','Show or hide sentence notes','Alt+X'],
  ['wordNotebook','Word notebook','Alt+P'],
  ['find','Find a sentence','Alt+J'],
  ['edit','Edit text','Alt+E'],
  ['help','Keyboard shortcuts','Alt+K'],
  ['skip','Skip word','Tab'],
  ['previousWord','Go back one word','Shift+Tab']
]

export function defaultBindings(isMac=mac){
  return Object.fromEntries(commands.map(([id,,key])=>{
    if(!isMac)return [id,key]
    if(id==='replay')return [id,'Meta+Enter']
    if(id==='previous'||id==='next')return [id,key.replace('Alt','Meta')]
    return [id,key.replace(/^Alt\+([A-Z])$/,'Ctrl+$1')]
  }))
}
export function shortcutError(id,key,bindings,isMac=mac){
  if(key==='')return ''
  if((key==='Tab'||key==='Shift+Tab')&&id!=='skip'&&id!=='previousWord')return 'Tab and Shift + Tab are reserved for word navigation.'
  const error=bindingError(key,isMac)
  if(error)return error
  const other=commands.find(([name])=>name!==id&&bindings[name]===key)
  return other?'Already used for “'+other[1]+'”. Clear that shortcut first.':''
}
// Validate both platforms when loading a backup. Empty strings are intentional.
export function cleanShortcuts(saved){
  const result={}
  for(const os of ['mac','other']){
    const values=saved?.[os]
    if(!values||typeof values!=='object')continue
    const defaults=defaultBindings(os==='mac'),custom={}
    for(const [id] of commands){
      const key=values[id]
      if(typeof key==='string'&&key!==defaults[id]&&!shortcutError(id,key,{},os==='mac'))custom[id]=key
    }
    // A rejected override can restore a default that conflicts with another override.
    let changed
    do{
      changed=false
      const bindings={...defaults,...custom}
      for(const [id,key] of Object.entries(custom)){
        if(shortcutError(id,key,bindings,os==='mac')){delete custom[id];changed=true}
      }
    }while(changed)
    result[os]=custom
  }
  return result
}
