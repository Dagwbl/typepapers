<!-- Tools used now and then, with their names and shortcuts, behind one toolbar button. -->
<script setup>
import {ref,nextTick,onMounted,onUnmounted} from 'vue'
import {Ellipsis} from 'lucide-vue-next'
// items: [name, shortcut, icon, action], or null for a divider.
defineProps({items:Array})
const emit=defineEmits(['close'])
const root=ref(),opened=ref(false)
const buttons=()=>[...root.value.querySelectorAll('[role=menuitem]')]
function show(){
  opened.value=true
  nextTick(()=>buttons()[0]?.focus())
}
function close(refocus){
  if(!opened.value)return
  opened.value=false
  if(refocus)emit('close')
}
function choose(action){close(true);action()}
function key(e){
  if(!opened.value)return
  const list=buttons(),at=list.indexOf(document.activeElement)
  const to={ArrowDown:at+1,ArrowUp:at-1,Home:0,End:-1}[e.key]
  if(to!==undefined)list.at(to%list.length)?.focus()
  else if(e.key==='Escape'||e.key==='Tab')close(true)
  else{
    // Enter and Space press the focused item. A letter or a shortcut goes back to the practice page.
    if(e.key==='Enter'||e.key===' ')e.stopPropagation()
    else if(!['Alt','Shift','Control','Meta'].includes(e.key))close(true)
    return
  }
  e.preventDefault()
  e.stopPropagation()
}
function outside(e){if(!root.value?.contains(e.target))close(false)}
onMounted(()=>document.addEventListener('pointerdown',outside))
onUnmounted(()=>document.removeEventListener('pointerdown',outside))
</script>
<template>
<div ref="root" class="more" @keydown="key">
  <button id="more" title="More tools" aria-haspopup="menu" :aria-expanded="opened" :class="{selected:opened}" @click="opened?close(true):show()"><Ellipsis/></button>
  <div v-if="opened" class="more-menu" role="menu" aria-label="More tools">
    <template v-for="(item,i) in items" :key="i">
      <hr v-if="!item">
      <button v-else role="menuitem" tabindex="-1" @click.stop="choose(item[3])"><component :is="item[2]"/><span>{{item[0]}}</span><small>{{item[1]}}</small></button>
    </template>
  </div>
</div>
</template>
