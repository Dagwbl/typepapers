<script setup>
import {ref,computed,nextTick} from 'vue'
import {X,Keyboard,Type,Volume2,BookA,RefreshCw,Square,Minus,Plus,Check,Download,Upload} from 'lucide-vue-next'
import SettingRow from './SettingRow.vue'
import SegmentedControl from './SegmentedControl.vue'
import {FILLS,autoRead,typingSounds,readingLayout,resetSettings,sampleParts} from './settings.mjs'
import {HIGHLIGHT_COLORS} from './notebook.mjs'
import {NATURAL_VOICES,NATURAL_PREFIX} from './natural.js'
const props=defineProps({options:Object,voices:Array,voiceStatus:String,audioError:String,speaking:Boolean,canListen:Boolean,backup:Object,beforeBackup:Function})
const emit=defineEmits(['open','close','listen','stop'])
const pages=[['typing','Typing',Keyboard],['appearance','Appearance',Type],['speech','Speech',Volume2],['words','Words',BookA],['data','Sync and backup',RefreshCw]]
const panel=ref(),body=ref(),page=ref('typing')
const pageName=computed(()=>pages.find(p=>p[0]===page.value)[1])
const reading=computed({get:()=>autoRead.get(props.options),set:v=>autoRead.set(props.options,v)})
const sounds=computed({get:()=>typingSounds.get(props.options),set:v=>typingSounds.set(props.options,v)})
const layout=computed(()=>readingLayout(props.options))
// The page is wider than this window, so the preview shows text width in proportion.
const previewStyle=computed(()=>({...layout.value.style,'--preview-measure':Math.round(props.options.textWidth/10)+'%'}))
const PREVIEW=[
  ['Deep mines are hot.','Heat flows from the rock into the airway, so cooling the air uses a lot of energy.'],
  ['An insulating mortar slows this flow.','Expanded perlite makes the mortar lighter, and it conducts less heat.']
]
const sample=computed(()=>sampleParts(props.options))
function show(name){page.value=name;nextTick(()=>{if(body.value)body.value.scrollTop=0})}
function open(name){
  emit('open')
  if(name)show(name)
  status.value=''
  if(!panel.value.open)panel.value.showModal()
}
function arrows(e){
  const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key]
  if(!step)return
  e.preventDefault()
  const i=pages.findIndex(p=>p[0]===page.value)
  show(pages[(i+step+pages.length)%pages.length][0])
  nextTick(()=>panel.value.querySelector('.prefs-nav [aria-selected=true]')?.focus())
}
function step(key,by,min,max){props.options[key]=Math.max(min,Math.min(max,props.options[key]+by))}
function reset(){
  if(window.confirm('Reset all settings to their defaults? Your progress, words and notes stay.'))resetSettings(props.options)
}
// TypeWords exports and imports its local data as JSON. Zotero keeps ours in the profile.
const status=ref(''),busy=ref(false)
async function backupData(action){
  if(!props.backup||busy.value)return
  busy.value=true
  status.value=''
  try{
    if(action==='save')props.beforeBackup?.()
    const result=await props.backup[action]()
    if(result?.cancelled)return
    status.value=action==='save'
      ?'Saved '+result.papers+' papers and '+result.settings+' settings to '+result.path
      :'Backup restored.'
  }catch(e){status.value=(action==='save'?'Could not export: ':'Could not restore: ')+(e?.message||e)}
  finally{busy.value=false}
}
defineExpose({open})
</script>
<template>
<dialog ref="panel" class="prefs" aria-labelledby="prefs-title" @close="emit('stop');emit('close')">
  <nav class="prefs-nav">
    <h2 id="prefs-title">Settings</h2>
    <div role="tablist" aria-orientation="vertical" aria-labelledby="prefs-title" @keydown="arrows">
      <button v-for="[id,name,icon] in pages" :id="'prefs-tab-'+id" :key="id" role="tab" aria-controls="prefs-page" :aria-selected="page===id" :tabindex="page===id?0:-1" @click="show(id)"><component :is="icon"/>{{name}}</button>
    </div>
  </nav>
  <section class="prefs-main">
    <header><h3>{{pageName}}</h3><button title="Close settings" aria-label="Close settings" @click="panel.close()"><X/></button></header>
    <div v-if="page==='appearance'" class="prefs-preview" :class="layout.class" :style="previewStyle" role="img" aria-label="Preview of the practice page">
      <article><div class="section">
        <div v-for="(para,p) in PREVIEW" :key="p" class="para">
          <template v-for="(text,i) in para" :key="i"><div class="line" :class="!p&&i===1?'sentence':['context',{typed:!p&&!i}]"><span class="ln" :data-n="p*2+i+1"></span><template v-if="!p&&i===1"><span class="input-right">{{text.slice(0,16)}}</span>{{text.slice(16)}}</template><template v-else>{{text}}</template></div>{{' '}}</template>
        </div>
      </div></article>
    </div>
    <div ref="body" id="prefs-page" class="prefs-body" role="tabpanel" :aria-labelledby="'prefs-tab-'+page">

      <template v-if="page==='typing'">
        <div class="pref-group">
          <SettingRow toggle title="Go to the next sentence automatically" hint="When off, press Enter to continue." v-model="options.autoAdvance"/>
          <SettingRow toggle title="Stop at a wrong key" hint="When off, the wrong key stays in red and you keep typing." v-model="options.stopOnError"/>
          <SettingRow toggle title="Ignore capital letters" v-model="options.ignoreCase"/>
          <SettingRow toggle title="Allow missing spaces" v-model="options.skipSpace"/>
        </div>
        <h4>Text you don’t type</h4>
        <div class="pref-group">
          <div class="pref pref-stack">
            <span class="pref-text"><span id="fills-label" class="pref-name">Fill in for me</span></span>
            <div class="chips" role="group" aria-labelledby="fills-label">
              <button v-for="[key,name,sampleText] in FILLS" :key="key" :aria-pressed="options[key]" @click="options[key]=!options[key]"><Check v-if="options[key]"/><Plus v-else/>{{name}}<small>{{sampleText}}</small></button>
            </div>
          </div>
          <SettingRow toggle title="Hide citation markers" hint="Removes [12] and (Smith et al., 2020). Citations that are part of a sentence stay." v-model="options.hideCitations"/>
          <div class="pref-sample"><p><span v-for="(p,i) in sample" :key="i" :class="{filled:p.filled}">{{p.text}}</span></p><small>Example. Grey text is filled in for you.</small></div>
        </div>
        <h4>Sounds</h4>
        <div class="pref-group">
          <SettingRow title="Typing sounds"><SegmentedControl label="Typing sounds" v-model="sounds" :choices="[['off','Off'],['mistakes','Mistakes'],['keys','Keys'],['both','Both']]"/></SettingRow>
          <SettingRow v-if="sounds!=='off'" title="Sound volume"><input type="range" aria-label="Sound volume" min="0" max="100" v-model.number="options.effectVolume"><output>{{options.effectVolume}}%</output></SettingRow>
        </div>
      </template>

      <template v-else-if="page==='appearance'">
        <div class="pref-group">
          <SettingRow title="Text size"><input type="range" aria-label="Text size" min="16" max="32" v-model.number="options.size"><output>{{options.size}} px</output></SettingRow>
          <SettingRow title="Typeface"><SegmentedControl label="Typeface" v-model="options.serif" :choices="[[false,'Sans serif'],[true,'Serif']]"/></SettingRow>
        </div>
        <h4>Spacing</h4>
        <div class="pref-group">
          <SettingRow title="Line spacing"><input type="range" aria-label="Line spacing" min="1.2" max="2.4" step=".1" v-model.number="options.lineSpacing"><output>{{options.lineSpacing}}</output></SettingRow>
          <SettingRow title="Paragraph spacing"><input type="range" aria-label="Paragraph spacing" min="0" max="3" step=".25" v-model.number="options.paragraphGap"><output>{{Math.round(options.paragraphGap*options.size)}} px</output></SettingRow>
          <SettingRow v-if="!options.sentenceFlow" title="Sentence spacing"><input type="range" aria-label="Sentence spacing" min="0" max="1.5" step=".06" v-model.number="options.sentenceGap"><output>{{Math.round(options.sentenceGap*options.size)}} px</output></SettingRow>
        </div>
        <h4>Layout</h4>
        <div class="pref-group">
          <SettingRow title="Sentences" :hint="options.sentenceFlow?'Sentences run on, as in the paper.':'Each sentence starts on a new line, with its number.'"><SegmentedControl label="Sentences" v-model="options.sentenceFlow" :choices="[[false,'One per line'],[true,'Paragraph']]"/></SettingRow>
          <SettingRow title="Alignment"><SegmentedControl label="Alignment" v-model="options.align" :choices="[['left','Left'],['justify','Justified']]"/></SettingRow>
          <SettingRow title="Text width" hint="Sets where lines wrap."><input type="range" aria-label="Text width" min="560" max="1100" step="10" v-model.number="options.textWidth"><output>{{options.textWidth}} px</output></SettingRow>
        </div>
        <h4>Color</h4>
        <div class="pref-group">
          <SettingRow title="Theme"><SegmentedControl label="Theme" v-model="options.theme" :choices="[['system','System'],['light','Light'],['dark','Dark']]"/></SettingRow>
        </div>
      </template>

      <template v-else-if="page==='speech'">
        <div class="pref-group">
          <SettingRow title="Voice" class="pref-voice">
            <template #hint><span v-if="audioError" class="error" role="status">{{audioError}}</span><span v-else-if="voiceStatus" role="status">{{voiceStatus}}</span><template v-else>Natural voices download about 90 MB once, then work offline.</template></template>
            <select aria-label="Voice" v-model="options.voice">
              <optgroup label="System voices">
                <option value="">Automatic English</option>
                <option v-for="v in voices" :key="v.voiceURI" :value="v.voiceURI">{{v.name}}</option>
              </optgroup>
              <optgroup label="Natural voices (Kokoro)">
                <option v-for="[id,name] in NATURAL_VOICES" :key="id" :value="NATURAL_PREFIX+id">{{name}}</option>
              </optgroup>
            </select>
            <button class="secondary" :disabled="!canListen" title="Hear the current sentence" @click="speaking?emit('stop'):emit('listen')"><Square v-if="speaking"/><Volume2 v-else/>{{speaking?'Stop':'Listen'}}</button>
          </SettingRow>
          <SettingRow title="Speed"><input type="range" aria-label="Speed" min="0.5" max="2" step="0.1" v-model.number="options.articleSoundSpeed"><output>{{options.articleSoundSpeed}}×</output></SettingRow>
          <SettingRow title="Volume"><input type="range" aria-label="Volume" min="0" max="100" v-model.number="options.articleSoundVolume"><output>{{options.articleSoundVolume}}%</output></SettingRow>
        </div>
        <h4>When to speak</h4>
        <div class="pref-group">
          <SettingRow title="Read sentences automatically" hint="Dictation always reads them.">
            <select aria-label="Read sentences automatically" v-model="reading"><option value="off">Never</option><option value="typing">Once I start typing</option><option value="open">As soon as a paper opens</option></select>
          </SettingRow>
          <SettingRow title="Times to read each sentence"><span class="stepper"><button aria-label="Fewer times" :disabled="options.repeats<=1" @click="step('repeats',-1,1,5)"><Minus/></button><output>{{options.repeats}}</output><button aria-label="More times" :disabled="options.repeats>=5" @click="step('repeats',1,1,5)"><Plus/></button></span></SettingRow>
          <SettingRow v-if="options.repeats>1" title="Pause between readings"><input type="range" aria-label="Pause between readings" min="0" max="5" step=".25" v-model.number="options.delay"><output>{{options.delay}} s</output></SettingRow>
          <SettingRow toggle title="Pronounce words I look up" v-model="options.wordSound"/>
        </div>
      </template>

      <template v-else-if="page==='words'">
        <h4>From typing</h4>
        <div class="pref-group">
          <SettingRow toggle title="Collect words I mistype" hint="Kept on this computer for review." v-model="options.collectWrong"/>
          <SettingRow toggle title="Skip common words" hint="Leaves out words such as “the” and “with”." :disabled="!options.collectWrong" v-model="options.ignoreSimple"/>
          <SettingRow toggle title="Save sentences with mistakes" hint="Adds them to the sentence notebook." :disabled="!options.collectWrong" v-model="options.sentenceErrors"/>
          <SettingRow title="Mistakes before a word joins the notebook"><span class="stepper"><button aria-label="Fewer mistakes" :disabled="options.notebookThreshold<=1" @click="step('notebookThreshold',-1,1,20)"><Minus/></button><output>{{options.notebookThreshold}}</output><button aria-label="More mistakes" :disabled="options.notebookThreshold>=20" @click="step('notebookThreshold',1,1,20)"><Plus/></button></span></SettingRow>
        </div>
        <h4>From Zotero highlights</h4>
        <div class="pref-group">
          <SettingRow title="Highlight color for new words" hint="Words and phrases of up to eight words are added. Longer highlights are skipped.">
            <span class="swatches" role="group" aria-label="Highlight color"><button v-for="[hex,name] in HIGHLIGHT_COLORS" :key="hex" class="swatch" :title="name" :aria-label="name" :aria-pressed="options.notebookColor===hex" :style="{backgroundColor:hex}" @click="options.notebookColor=hex"></button></span>
          </SettingRow>
        </div>
      </template>

      <template v-else>
        <div class="pref-group">
          <SettingRow toggle title="Sync progress through Zotero" hint="Keeps one note per paper with your place and typed sentences, but none of the paper’s text." v-model="options.syncNote"/>
        </div>
        <h4>Backup</h4>
        <div class="pref-group">
          <SettingRow title="Export a backup" hint="Words, reviews, history, drafts and settings are only on this computer. The file can include sentences from your papers.">
            <button class="secondary" :disabled="!backup||busy" @click="backupData('save')"><Download/>Export…</button>
          </SettingRow>
          <SettingRow title="Restore a backup" hint="Replaces all Type Papers data here and closes its tabs. Your current data is saved in the Zotero profile first.">
            <button class="secondary" :disabled="!backup||busy" @click="backupData('restore')"><Upload/>Restore…</button>
          </SettingRow>
          <p v-if="status" role="status" class="pref-status">{{status}}</p>
          <p v-else-if="!backup" class="pref-status">Backup works when Type Papers runs inside Zotero.</p>
        </div>
        <div class="pref-group">
          <SettingRow title="Reset settings" hint="Your progress, words and notes stay."><button class="secondary" @click="reset">Reset…</button></SettingRow>
        </div>
        <p class="pref-about">Type Papers is free software under GPL-3.0 and includes article components from TypeWords.</p>
      </template>
    </div>
  </section>
</dialog>
</template>
