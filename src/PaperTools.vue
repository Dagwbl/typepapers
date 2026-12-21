<script setup>
import {computed,ref} from 'vue'
import {extractPattern} from './study.mjs'
import {X,Layers,Highlighter,FileText,NotebookPen,Check} from 'lucide-vue-next'
const props=defineProps({sections:Array,bridge:Object,row:Object})
const emit=defineEmits(['practice','focus','pause'])
const row=ref(),suggestion=computed(()=>extractPattern(row.value?.text||""))
const picker=ref(),note=ref(),tab=ref('sections'),annotations=ref([]),color=ref(''),expand=ref(true)
const loading=ref(false),problem=ref(''),phrase=ref(''),pattern=ref(''),saving=ref(false),saved=ref(false),failure=ref('')
const all=computed(()=>props.sections.flatMap(s=>s.rows))
const colors=computed(()=>[...new Set(annotations.value.map(a=>a.color))])
const excerpts=computed(()=>window.highlightedRows(annotations.value,all.value,color.value,expand.value))
const page=r=>r?.label || (Number.isInteger(r?.page)?r.page+1:'')
async function choose(mode='sections',filter={}){
  if(document.querySelector('dialog[open]'))return
  emit('pause')
  tab.value=mode
  color.value=filter.color||''
  expand.value=filter.expand??true
  problem.value=''
  loading.value=true
  picker.value.showModal()
  try {annotations.value=await props.bridge.highlights();if(!colors.value.includes(color.value))color.value=""}
  catch {annotations.value=[];problem.value='Could not load highlights. Reopen the PDF and try again.'}
  finally {loading.value=false}
}
function start(rows,label,section){
  picker.value.close()
  const info=tab.value==='highlights'?{kind:'highlights',color:color.value,expand:expand.value,single:label==='Highlight'?rows[0].key:'',part:label==='Highlight'?rows[0].text:''}:section!=null?{kind:'section',section}:{kind:'paper'}
  emit('practice',rows,label,info)
}
function collect(p){
  row.value=p?.row||props.row
  if(!row.value)return
  emit('pause')
  phrase.value=p?.phrase||row.value.excerpt||row.value.text
  pattern.value=p?.pattern||''
  failure.value=''
  saved.value=false
  note.value.showModal()
}
function useSelection(e){
  const el=e.target
  const text=el.value.substring(el.selectionStart,el.selectionEnd).trim()
  if(text) phrase.value=text
}
async function save(){
  if(saving.value || saved.value || !phrase.value.trim())return
  saving.value=true
  failure.value=''
  const {text,section,page,label,key}=row.value
  try {
    await props.bridge.savePhrase({phrase:phrase.value.trim(),pattern:pattern.value.trim(),context:text,
      section,page,label:label|| (Number.isInteger(page)?String(page+1):''),key})
    saved.value=true
  } catch(e){failure.value='Could not save the note. Check that the item still exists and the library is writable.'}
  finally {saving.value=false}
}
defineExpose({choose,collect})
</script>
<template>
<dialog ref="picker" class="paper-dialog" @close="emit('focus')">
  <h2>Practice from<button title="Close" @click="picker.close()"><X/></button></h2>
  <div class="modes">
    <button :class="{selected:tab==='sections'}" @click="tab='sections'"><Layers/>Sections</button>
    <button id="highlights" :class="{selected:tab==='highlights'}" @click="tab='highlights'"><Highlighter/>Highlights {{loading?'':annotations.length}}</button>
  </div>
  <template v-if="tab==='sections'">
    <button class="source-row" id="whole" :disabled="!all.length" @click="start(all,'Paper')"><FileText/>Whole paper<small>{{all.length}} {{all.length===1?'sentence':'sentences'}}</small></button>
    <div class="paper-list">
      <button v-for="(section,i) in sections" :key="i" class="source-row" @click="start(section.rows,section.name,i)">
        <span>{{section.name}}</span><small>{{section.rows.length}} {{section.rows.length===1?'sentence':'sentences'}}{{page(section.rows[0])?' · p. '+page(section.rows[0]):''}}</small>
      </button>
    </div>
    <p v-if="!sections.length || (sections.length===1 && sections[0].name==='Paper')">No section headings detected. Use Edit text to practice a specific passage.</p>
  </template>
  <template v-else-if="loading"><p>Reading Zotero highlights…</p></template>
  <p v-else-if="!annotations.length">{{problem||'Highlight text in the Zotero PDF reader, then open this menu again. Image annotations and underlines are excluded.'}}</p>
  <template v-else>
    <div class="modes filters">
      <button :class="{selected:!color}" @click="color=''">All colors</button>
      <button v-for="c in colors" :key="c" class="swatch" :title="'Filter '+c" :aria-pressed="color===c" :style="{backgroundColor:c}" @click="color=c"></button>
    </div>
    <label class="expand"><input type="checkbox" v-model="expand"> Include the full sentence when a unique match is found</label>
    <div class="paper-list">
      <button v-for="(r,i) in excerpts" :key="i" class="source-row" @click="start([r],'Highlight')">
        <i :style="{backgroundColor:r.color}"></i><span>{{r.text}}</span><small v-if="page(r)">p. {{page(r)}}</small>
      </button>
    </div>
    <button id="practice-highlights" :disabled="!excerpts.length" class="primary" @click="start(excerpts,'Highlights')">Practice {{excerpts.length}} {{excerpts.length===1?'passage':'passages'}}</button>
  </template>
</dialog>
<dialog ref="note" class="paper-dialog" @close="emit('focus')" @cancel="e=>{if(saving)e.preventDefault()}">
  <h2>Collect a phrase<button :disabled="saving" title="Close" @click="note.close()"><X/></button></h2>
  <template v-if="saved">
    <p class="success"><Check/> Saved {{bridge.child?'under this paper':'as a standalone note linked to this PDF'}} with the tag “Type Papers”.</p>
    <button class="primary" @click="note.close()">Continue practicing</button>
  </template>
  <template v-else>
    <p>Select words below to capture a phrase, or edit the phrase directly.</p>
    <textarea class="quote" rows="3" readonly aria-label="Source sentence" :value="row?.text" @select="useSelection"></textarea>
    <label>Phrase<input id="phrase" v-model="phrase" maxlength="600"></label>
    <button v-if="suggestion && !pattern" class="suggestion" @click="pattern=suggestion.pattern; if(phrase===row.text)phrase=suggestion.phrase">Use {{suggestion.category.toLowerCase()}} pattern · {{suggestion.pattern}}</button>
    <label>Writing pattern or comment (optional)<textarea rows="2" id="pattern" v-model="pattern" placeholder="Although [previous finding], [research gap]…"></textarea></label>
    <p v-if="failure" class="error">{{failure}}</p>
    <p v-else-if="!bridge.writable">This library is read-only.</p>
    <p v-else>Creates a new {{bridge.child?'child':'standalone'}} note with the practice sentence and PDF link. {{bridge.shared?'Members of this group library can see it.':''}}</p>
    <button id="save-note" class="primary" :disabled="!bridge.writable||!phrase.trim()||saving" @click="save"><NotebookPen/>{{saving?'Saving…':'Save Zotero note'}}</button>
  </template>
</dialog>
</template>
