<!-- Notes beside the passage: what the current sentence can teach, and how much of the section is left. -->
<script setup>
import {useShortcuts} from './useShortcuts.js'
const {keyHint}=useShortcuts()
import {ref,watch,computed} from 'vue'
import {Plus,Check,Lightbulb} from 'lucide-vue-next'
import {extractPattern} from './study.mjs'
import {suggestKeep,template,pieces,usable,telling} from './patterns.mjs'
import {keyWords,shortGloss} from './keywords.mjs'
import {entriesOf} from './dictionary.mjs'
const props=defineProps({text:String,next:String,number:Number,dictation:Boolean,veiled:Boolean,inNotebook:Function,canSave:Boolean,
  section:Object,missed:Array})
const emit=defineEmits(['lookup','add','imitate'])
const pattern=computed(()=>{
  if(props.dictation||!props.text)return null
  const keep=suggestKeep(props.text)
  return usable(pieces(props.text,keep))&&telling(props.text,keep)?{category:extractPattern(props.text)?.category,text:template(props.text,keep)}:null
})
const words=ref([])
async function gloss(text){
  const list=keyWords(text||'',{marked:props.inNotebook})
  const entries=await entriesOf(list.map(w=>w.word))
  return list.map((w,i)=>({...w,phonetic:entries[i]?.[0],gloss:shortGloss(entries[i])})).filter(w=>w.gloss).slice(0,6)
}
let turn=0
watch(()=>[props.text,props.dictation],async()=>{
  const id=++turn
  if(props.dictation||!props.text)return words.value=[]
  const found=await gloss(props.text)
  if(id!==turn)return
  words.value=found
  if(props.next)gloss(props.next)  // so the next sentence's words appear at once
},{immediate:true})
</script>
<template>
<aside class="notes" aria-label="Sentence notes">
  <section v-if="section" class="notes-section">
    <h2>{{section.name}}</h2>
    <p>{{section.typed}} of {{section.total}} sentences typed<template v-if="section.minutes">, about {{section.minutes}} min left</template></p>
    <div class="outline-meter" aria-hidden="true"><div :style="{width:section.typed/section.total*100+'%'}"></div></div>
  </section>
  <section v-if="pattern" :class="{veiled}">
    <h2>Writing pattern{{pattern.category?': '+pattern.category.toLowerCase():''}}</h2>
    <p class="notes-pattern">{{pattern.text}}</p>
    <button class="notes-link" :title="'Rebuild the sentence from memory, then write your own'+keyHint('pattern')" @click="emit('imitate')"><Lightbulb/>Practice this pattern</button>
  </section>
  <section :class="{veiled}">
    <h2>Words in sentence {{number}}</h2>
    <p v-if="dictation">Hidden during dictation.</p>
    <p v-else-if="!words.length">No uncommon words here.</p>
    <ul v-else>
      <li v-for="w in words" :key="w.word">
        <button class="notes-word" title="Full definition" @click.stop="emit('lookup',$event,w.word)">
          <b>{{w.word}}</b><small v-if="w.phonetic">/{{w.phonetic}}/</small>
          <span lang="zh">{{w.gloss}}</span>
        </button>
        <span v-if="inNotebook(w.word)" class="notes-saved" title="In your word notebook"><Check/></span>
        <button v-else-if="canSave" class="notes-add" :title="'Add '+w.word+' to the word notebook'" @click="emit('add',w.word)"><Plus/></button>
      </li>
    </ul>
  </section>
  <section v-if="missed.length">
    <h2>Mistyped this time</h2>
    <div class="notes-missed"><button v-for="[word,n] in missed" :key="word" title="Full definition" @click.stop="emit('lookup',$event,word)">{{word}}<small v-if="n>1">×{{n}}</small></button></div>
  </section>
</aside>
</template>
