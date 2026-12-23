<!-- Looks at your sentence when you save it, and suggests small changes. You decide about each one. -->
<script setup>
import {ref,computed,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {Download} from 'lucide-vue-next'
import {checker,check,join,leave,downloadChecker} from './checker.js'
import {corrected} from './grammar.mjs'
const props=defineProps({text:String})
// done: the sentence to save.
const emit=defineEmits(['done'])
const box=ref(),parts=ref(null),off=ref(new Set())
const found=computed(()=>!!parts.value)
const result=computed(()=>corrected(parts.value.map((p,i)=>off.value.has(i)?{text:p.old}:p)))
watch(()=>props.text,()=>{parts.value=null})
// Saving once more takes the changes that are still on.
async function run(){
  if(checker.busy)return
  if(parts.value)return emit('done',result.value)
  const text=props.text,list=await check(text)
  if(props.text!==text)return
  off.value=new Set()
  // Enter takes the changes, so they have to be in view.
  if(list){parts.value=list;await nextTick();box.value?.scrollIntoView({block:'nearest'})}
  else emit('done',text)
}
function flip(i){const next=new Set(off.value);next.has(i)?next.delete(i):next.add(i);off.value=next}
defineExpose({run,found})
onMounted(join)
onBeforeUnmount(leave)
</script>
<template>
<div v-if="found" ref="box" class="grammar" role="status">
  <small>Suggested changes. Click one to leave it out. The check can be wrong.</small>
  <p><template v-for="(p,i) in parts" :key="i"><template v-if="p.old==null">{{p.text}}</template><button v-else type="button" :class="{off:off.has(i)}" :aria-pressed="!off.has(i)" :title="off.has(i)?'Use this change':'Leave this change out'" @click="flip(i)"><del v-if="p.old">{{p.old}}</del><ins v-if="p.now">{{p.now}}</ins></button></template></p>
  <div class="loop-actions"><button type="button" id="grammar-mine" @click="emit('done',text)">Save mine</button><button type="button" id="grammar-use" class="primary" @click="run">Save with changes<small>Enter</small></button></div>
</div>
<div v-else-if="checker.state==='offer'||checker.state==='failed'" class="grammar-offer"><span>{{checker.state==='failed'?'The grammar check could not start. Check your connection and try again.':'Check your grammar when you save? One download of 96 MB, then it works offline and your sentences stay on this computer.'}}</span><button type="button" id="grammar-download" @click="downloadChecker"><Download/>{{checker.state==='failed'?'Try again':'Download'}}</button></div>
<div v-else-if="checker.state==='downloading'" class="grammar-offer"><span>Downloading the grammar check. You can go on writing.</span><small>{{checker.percent}}%</small></div>
</template>
