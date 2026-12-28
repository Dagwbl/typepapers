// Adapted TypeWords TypingArticle.vue onContextMenu and jump handlers.
// GPL-3.0, 2026-12-20. Use the same Vue menu with Zotero actions.
import ContextMenu from '@imengyu/vue3-context-menu'
import '@imengyu/vue3-context-menu/lib/vue3-context-menu.css'
import {stripWord,tokenAt} from './session.mjs'

export function onContextMenu(e,row,actions){
  e.preventDefault()
  const node=e.target.closest('[data-start]')
  const offset=Number(node?.dataset.start||0)
  const token=tokenAt(row.text,offset)
  const word=node&&token?stripWord(token.text):''
  const selection=window.getSelection()
  let phrase=''
  if(selection.rangeCount && !selection.isCollapsed && e.currentTarget.contains(selection.anchorNode)
    && e.currentTarget.contains(selection.focusNode)){
    const range=selection.getRangeAt(0)
    const words=Array.from(e.currentTarget.querySelectorAll('[data-start]')).filter(n=>range.intersectsNode(n))
    if(words.length){
      const end=tokenAt(row.text,Number(words.at(-1).dataset.start))
      if(end)phrase=row.text.slice(Number(words[0].dataset.start),end.offset+end.text.length)
    }
  }
  const skip=stripWord(phrase||word),skipLabel=skip.length>25?skip.slice(0,24)+'…':skip
  const label=word.length>25?word.slice(0,24)+'…':word
  const items=[
    ...(word?[
      {label:'Look up “'+label+'”',onClick:()=>actions.lookup(node,word)},
      {label:'Pronounce word',onClick:()=>actions.say(word)},
    ]:[]),
    {label:'Translate',children:[
      ...(word?[{label:'Word',onClick:()=>actions.translate(word)}]:[]),
      ...(phrase?[{label:'Selection',onClick:()=>actions.translate(phrase)}]:[]),
      {label:'Sentence',onClick:()=>actions.translate(row.text)}
    ]},
    {label:'Save sentence',onClick:actions.favorite},
    {label:'Practice its pattern',onClick:actions.imitate},
    {label:'Analyze sentence',onClick:actions.analyze},
    {label:'Replay sentence',onClick:actions.play},
    {label:'Start typing here',divided:true,onClick:()=>actions.jump(offset)},
    ...(word?[{label:'Vocabulary',children:[
      {label:'Add to word notebook',onClick:()=>actions.add(word,'active')},
      {label:'Ignore word',onClick:()=>actions.add(word,'ignored')}
    ]}]:[]),
    ...(skip&&skip.length<=60?[{label:(actions.skips(skip)?'Type “':'Don’t type “')+skipLabel+(actions.skips(skip)?'” again':'”'),onClick:()=>actions.toggleSkip(skip)}]:[]),
    {label:'Create cloze',divided:true,onClick:()=>actions.cloze(phrase||word||row.text)},
    {label:'Copy',children:[
      ...(phrase?[{label:'Copy selection',onClick:()=>actions.copy(phrase)}]:[]),
      ...(word?[{label:'Copy word',onClick:()=>actions.copy(word)}]:[]),
      {label:'Copy sentence',onClick:()=>actions.copy(row.text)}
    ]},
    {label:Number.isInteger(row.page)?'Open PDF · p. '+(row.label||row.page+1):'Open document',onClick:actions.openPDF},
  ]
  return ContextMenu.showContextMenu({x:e.clientX,y:e.clientY,items,minWidth:210,maxHeight:window.innerHeight-16,
    theme:document.documentElement.dataset.theme==='dark'?'default dark':'default',
    onClose:()=>setTimeout(actions.focus,0)})
}
export const menuOpen=()=>ContextMenu.isAnyContextMenuOpen()
