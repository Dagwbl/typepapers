<script setup>
import {computed,ref} from 'vue'
import {RotateCcw,X} from 'lucide-vue-next'
import {commands,formatKey,getShortcutKey,mac} from './shortcuts.mjs'
import {useShortcuts} from './useShortcuts.js'

const {bindings,defaults,keyLabel,assign,reset}=useShortcuts()
const recording=ref(''),error=ref(''),search=ref(''),failed=ref('')
const filtered=computed(()=>commands.filter(([id,label])=>
  (label+' '+keyLabel(id)).toLowerCase().includes(search.value.trim().toLowerCase())))
const changed=id=>bindings.value[id]!==defaults[id]
function cancel(){
  recording.value=''
  error.value=''
  failed.value=''
}
function begin(button,id){
  if(recording.value===id)return cancel()
  button.focus()
  recording.value=id
  error.value=''
  failed.value=''
}
function set(id,key){
  failed.value=id
  error.value=assign(id,key)
  if(!error.value)cancel()
}
function capture(e,id){
  if(recording.value!==id)return
  if(e.key==='Tab'&&id!=='skip'&&id!=='previousWord'){cancel();return}
  e.preventDefault()
  e.stopPropagation()
  if(e.key==='Escape')return cancel()
  if(e.key==='Backspace'||e.key==='Delete')return set(id,'')
  if(e.repeat||e.isComposing||e.keyCode===229)return
  const key=getShortcutKey(e)
  if(key)set(id,key)
}
function restore(){
  cancel()
  if(window.confirm('Reset all practice shortcuts on this platform?'))reset()
}
</script>
<template>
  <p class="keys-intro">Select a shortcut and press the new keys. Delete clears it. Esc cancels. Changes save automatically.</p>
  <p v-if="mac" class="keys-intro">⌃ Control　⌥ Option　⇧ Shift　⌘ Command　↩ Return</p>
  <div class="keys-tools">
    <input v-model="search" @input="cancel" type="search" placeholder="Find a command" aria-label="Find a command">
    <button class="secondary" :disabled="!commands.some(([id])=>changed(id))" @click="restore">Reset all</button>
  </div>
  <div class="pref-group">
    <div v-for="[id,label] in filtered" :key="id" class="key-row">
      <span>{{label}}</span>
      <button class="key-capture" :class="{selected:recording===id}" :aria-pressed="recording===id"
        :aria-label="label+', '+(keyLabel(id)||'Off')+', change shortcut'" :title="'Default: '+formatKey(defaults[id])"
        @click="begin($event.currentTarget,id)" @blur="cancel" @keydown="capture($event,id)">
        {{recording===id?'Press keys…':keyLabel(id)||'Off'}}
      </button>
      <button :disabled="!bindings[id]" :aria-label="'Clear '+label" title="Clear shortcut" @click="set(id,'')"><X/></button>
      <button :disabled="!changed(id)" :aria-label="'Reset '+label" :title="'Reset to '+formatKey(defaults[id])" @click="set(id,defaults[id])"><RotateCcw/></button>
      <small v-if="failed===id&&error" role="alert">{{error}}</small>
    </div>
    <p v-if="!filtered.length">No matching commands.</p>
  </div>
  <p class="keys-intro">Esc closes or stops playback. During Read Aloud, Space pauses or resumes and ← / → moves between sentences. These keys stay fixed.</p>
</template>
<style scoped>
.keys-intro{color:var(--soft);font-size:13px;line-height:1.55;margin:0 0 10px}
.keys-tools,.key-row{display:flex;gap:6px;align-items:center}
.keys-tools{margin:16px 0 10px}
.keys-tools input{flex:1;min-width:0;padding:8px 12px}
.key-row{flex-wrap:wrap;padding:9px 12px;font-size:14px}
.key-row+.key-row{border-top:1px solid var(--line)}
.key-row span{flex:1;min-width:8em}
.key-row svg{width:15px;height:15px}
.key-row button{padding:6px;color:var(--soft)}
.key-row .key-capture{min-width:6em;border:1px solid var(--line);border-radius:7px;color:var(--ink);background:var(--well);font-weight:550}
.key-row .key-capture:is(:hover,.selected){background:var(--tint);border-color:var(--accent);color:var(--accent)}
.key-row small{width:100%;color:var(--red)}
</style>
