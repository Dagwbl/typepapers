<!-- Adapted TypeWords components/list/ArticleList.vue search and changeArticle, GPL-3.0 -->
<script setup>
import {ref,computed} from 'vue'
import {X,ChevronRight} from 'lucide-vue-next'
const props=defineProps({library:Object,section:String})
const emit=defineEmits(['focus','pause'])
const dialog=ref(),list=ref([]),collections=ref([]),source=ref('queue'),searchKey=ref(''),same=ref(false),error=ref(''),busy=ref(false)
const localList=computed(()=>{
  const t=searchKey.value.toLowerCase().trim()
  const strings=t.split(' ').filter(Boolean)
  return list.value.filter((item,index)=>!t||strings.some(value=>item.title.toLowerCase().includes(value))||Number(t)===index+1)
})
async function load(){
  busy.value=true
  searchKey.value=error.value=''
  try{
    const lib=props.library
    const keys=source.value==='queue'?lib.queue():(await lib.list(Number(source.value))).map(i=>i.key)
    list.value=lib.describe(keys)
  }catch{list.value=[];error.value='Could not load this list.'}
  finally{busy.value=false}
}
function open(){
  emit('pause')
  same.value=!!props.library.section()&&props.section!=='Paper'
  collections.value=props.library.collections()
  source.value=props.library.queue().length?'queue':'0'
  dialog.value.showModal()
  load()
}
function changeArticle(item){
  try{
    props.library.open(list.value.map(i=>i.key),item.key,same.value&&props.section?props.section:'Paper')
    dialog.value.close()
  }catch{error.value='This attachment is no longer available.'}
}
function next(){
  const items=props.library.describe(props.library.queue())
  const i=items.findIndex(x=>x.key===props.library.key)
  if(i<0||!items[i+1])return open()
  try{props.library.open(items.map(i=>i.key),items[i+1].key,props.library.section()||'Paper')}
  catch{open()}
}
defineExpose({open,next})
</script>
<template>
<dialog class="study-dialog" ref="dialog" @close="emit('focus')">
  <h2>Practice queue<button @click="dialog.close()" title="Close queue"><X/></button></h2>
  <div class="study-line">
    <select aria-label="Zotero collection" v-model="source" :disabled="busy" @change="load">
      <option value="queue">Current queue</option><option value="0">Selected Zotero items</option>
      <option v-for="c in collections" :key="c.id" :value="String(c.id)">{{c.name}}</option>
    </select>
    <input type="search" v-model="searchKey" placeholder="Search title or number">
  </div>
  <p>Choose a paper to set this list as your queue. Progress shows whole-paper practice.</p>
  <label v-if="section && section!=='Paper'"><input type="checkbox" v-model="same"> Practice “{{section}}” where available</label>
  <div class="study-list">
    <p v-if="busy">Finding PDFs and EPUBs…</p>
    <p v-else-if="!localList.length">{{error||'No matching PDFs or EPUBs. Choose a collection or select papers in Zotero.'}}</p>
    <button v-else v-for="item in localList" :key="item.key" class="paper-item" :class="{selected:item.key===library.key}" @click="changeArticle(item)">
      <small>{{list.indexOf(item)+1}}</small><span>{{item.title}}</span><small>{{item.total?item.completed+' / '+item.total:'New'}}</small><ChevronRight/>
    </button>
  </div>
</dialog>
</template>
