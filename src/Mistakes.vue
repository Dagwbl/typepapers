<script setup>
import {resolveWordLookup} from './dictionary.mjs'
import {ref,computed} from 'vue'
import {X,Volume2,Check,Undo2} from 'lucide-vue-next'
const props=defineProps({items:Array,context:Function,library:Object,example:Function})
const emit=defineEmits(['practice','change','focus','speak','pause'])
const panel=ref(),status=ref('active'),now=ref(Date.now()),filter=ref('')
const list=computed(()=>props.items.filter(v=>v.status===status.value&&(!paperOnly.value||v.sources?.some(s=>s.pdf===props.library?.key))&&v.word.includes(filter.value.toLowerCase().trim())).sort((a,b)=>b.errors-a.errors||b.last-a.last))
const due=computed(()=>list.value.filter(v=>!v.state.due||v.state.due<=now.value))
function open(){
  emit('pause')
  now.value=Date.now()
  status.value='active'
  filter.value=''
  panel.value.showModal()
}
function drill(items,scheduled=false){
  panel.value.close()
  emit('practice',items,scheduled)
}
function change(item,newStatus){
  item.status=newStatus
  emit('change',item)
}
const limit=ref(60),paperOnly=ref(false),definitions=ref(Object.create(null)),examples=ref({})
async function details(item){
  const {data}=await resolveWordLookup(item.word)
  definitions.value[item.word]=data?.[2]||data?.[1]||'No offline definition'
  for(const src of item.sources||[]){
    const text=await props.example(src)
    examples.value[item.word+src.pdf]=text
    if(text&&!item.example)item.example=text
  }
}
function copyList(){
  props.library.copyList(list.value.map(item=>[item.word,item.errors,item.sources.length,item.status].join(',')).join('\n'))
}
defineExpose({open})
</script>
<template>
<dialog ref="panel" class="study-dialog mistakes" @close="emit('focus')">
  <h2>Library vocabulary<button title="Close mistakes" @click="panel.close()"><X/></button></h2>
  <div v-if="library" class="study-line"><label><input type="checkbox" v-model="paperOnly"> This paper only</label><button @click="copyList">Copy CSV</button></div>
  <div class="study-tabs">
    <button v-for="name in ['active','mastered','ignored']" :key="name" :class="{selected:status===name}" @click="status=name;filter=''">{{name}} · {{items.filter(v=>v.status===name).length}}</button>
  </div>
  <div class="study-line">
    <input type="search" placeholder="Filter words" aria-label="Filter mistakes" v-model="filter">
    <button :disabled="!list.length" @click="drill(list)">Practice all</button>
    <button class="primary" id="mistake-review" v-if="status==='active'" :disabled="!due.length" @click="drill(due,true)">Review due · {{due.length}}</button>
  </div>
  <p v-if="status==='active'">Wrong letters are grouped by word. Rate a due review to schedule the next one. A new mistake brings a mastered word back.</p>
  <p v-if="status==='ignored'">Ignored words stay off the active list until you restore them.</p>
  <div class="study-list">
    <p v-if="!list.length">{{filter?'No matches.':status==='active'?'No active mistakes. Incorrect words will appear here as you type.':'No words in this list.'}}</p>
    <div v-for="item in list.slice(0,limit)" :key="item.word" class="example">
      <div class="lookup-head"><b>{{item.word}}</b>
        <button title="Pronounce word" @click="emit('speak',item.word)"><Volume2/></button>
        <small>{{item.errors}} {{item.errors===1?'error':'errors'}} · {{item.sources?.length||1}} {{item.sources?.length>1?'papers':'paper'}} · {{item.state.reviews||0}} reviews</small>
      </div>
      <div>{{context(item)?.text}}</div>
      <details @toggle="$event.target.open && details(item)"><summary>Definition and sources</summary>
        <p>{{definitions[item.word]||'Loading…'}}</p>
        <div v-for="src in item.sources" :key="src.pdf">
          <button @click="library.source(src.pdf,src.page)">{{src.title}} ↗</button>
          <p>{{examples[item.word+src.pdf]}}</p>
        </div>
      </details>
      <div class="study-line">
        <button @click="drill([item])">Practice</button>
        <small v-if="status==='active'">{{item.state.due>now?'Due '+new Date(item.state.due).toLocaleString():'Due now'}}</small>
        <button v-if="status==='active'" @click="change(item,'mastered')"><Check/>Mastered</button>
        <button v-else @click="change(item,'active')"><Undo2/>Restore</button>
        <button v-if="status!=='ignored'" @click="change(item,'ignored')">Ignore</button>
      </div>
    </div>
    <button v-if="limit<list.length" @click="limit+=60">Show more</button>
  </div>
</dialog>
</template>

