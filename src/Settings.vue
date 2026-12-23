<script setup>
import {ref,computed,nextTick} from 'vue'
import {X,Keyboard,ALargeSmall,Volume2,BookA,RefreshCw,Filter,Square,Minus,Plus,Check,ChevronRight,Download,Upload,Info,Coffee,ExternalLink} from 'lucide-vue-next'
import SettingRow from './SettingRow.vue'
import SegmentedControl from './SegmentedControl.vue'
import {skipEntries,skipPreview,entryKind} from './academic.mjs'
import {FILLS,TYPING_LEVELS,typingLevel,addRules,switchRule,removeRule,autoRead,typingSounds,resetSettings,sampleParts} from './settings.mjs'
import {HIGHLIGHT_COLORS} from './notebook.mjs'
import {LINKS,PAY_CODES} from './about.mjs'
import {NATURAL_VOICES,NATURAL_PREFIX,naturalDownloading} from './natural.js'
import {WORD_VOICES} from './youdao.mjs'
import {system} from './ear.js'
const props=defineProps({options:Object,voices:Array,voiceStatus:String,audioError:String,speaking:Boolean,canListen:Boolean,sentences:Array,backup:Object,about:Object,beforeBackup:Function})
const emit=defineEmits(['open','close','listen','stop','reading'])
const pages=[['typing','Typing',Keyboard],['skip','Filter',Filter],['speech','Speech',Volume2],['words','Words',BookA],['data','Sync and backup',RefreshCw],['about','About',Info]]
const panel=ref(),body=ref(),page=ref('typing')
const pageName=computed(()=>pages.find(p=>p[0]===page.value)[1])
const reading=computed({get:()=>autoRead.get(props.options),set:v=>autoRead.set(props.options,v)})
const sounds=computed({get:()=>typingSounds.get(props.options),set:v=>typingSounds.set(props.options,v)})
const level=computed({get:()=>typingLevel.get(props.options),set:v=>typingLevel.set(props.options,v)})
const levelHint=computed(()=>TYPING_LEVELS.find(l=>l.id===level.value)?.hint||'Your own mix, chosen below.')
const rules=computed(()=>props.options.rules.map(rule=>({...rule,kind:entryKind(rule.text),count:skipPreview([rule.text],props.sentences||[]).count})))
const places=n=>n+(n===1?' place':' places')
const sample=computed(()=>sampleParts(props.options))
const entry=ref('')
const preview=computed(()=>entry.value.trim()?skipPreview(skipEntries(entry.value),props.sentences||[]):null)
const shorten=s=>s.length>40?s.slice(0,39)+'…':s
function add(){
  if(!preview.value||preview.value.error)return
  addRules(props.options,entry.value)
  entry.value=''
}
function remove(text){
  removeRule(props.options,text)
  nextTick(()=>panel.value.querySelector('#skip-entry')?.focus())
}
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
function visit(name){
  const url=LINKS[name]
  if(props.about)props.about.open(url)
  else window.open(url,'_blank','noopener')
}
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
    <button class="prefs-reading" title="Text size, spacing, alignment and theme, beside your paper" @click="panel.close();emit('reading')"><ALargeSmall/>Custom layout<ChevronRight/></button>
  </nav>
  <section class="prefs-main">
    <header><h3>{{pageName}}</h3><button title="Close settings" aria-label="Close settings" @click="panel.close()"><X/></button></header>
    <div ref="body" id="prefs-page" class="prefs-body" role="tabpanel" :aria-labelledby="'prefs-tab-'+page">

      <template v-if="page==='typing'">
        <div class="pref-group">
          <SettingRow toggle title="Go to the next sentence automatically" hint="When off, press Enter to continue." v-model="options.autoAdvance"/>
          <SettingRow toggle title="Stop at a wrong key" hint="When off, the wrong key stays in red and you keep typing." v-model="options.stopOnError"/>
          <SettingRow toggle title="Ignore capital letters" v-model="options.ignoreCase"/>
          <SettingRow toggle title="Allow missing spaces" v-model="options.skipSpace"/>
        </div>
        <h4>Sounds</h4>
        <div class="pref-group">
          <SettingRow title="Typing sounds"><SegmentedControl label="Typing sounds" v-model="sounds" :choices="[['off','Off'],['mistakes','Mistakes'],['keys','Keys'],['both','Both']]"/></SettingRow>
          <SettingRow v-if="sounds!=='off'" title="Sound volume"><input type="range" aria-label="Sound volume" min="0" max="100" v-model.number="options.effectVolume"><output>{{options.effectVolume}}%</output></SettingRow>
        </div>
      </template>

      <template v-else-if="page==='skip'">
        <div class="pref-sample"><p><span v-for="(p,i) in sample" :key="i" :class="{filled:p.filled}">{{p.text}}</span></p><small>Example. Grey text is filled in for you.</small></div>
        <div class="pref-group">
          <SettingRow title="How much you type" :hint="levelHint"><SegmentedControl label="How much you type" v-model="level" :choices="TYPING_LEVELS.map(l=>[l.id,l.name])"/></SettingRow>
        </div>
        <h4 id="fills-label">Filled in for you</h4>
        <div class="pref-group">
          <div class="pref pref-stack">
            <div class="chips" role="group" aria-labelledby="fills-label">
              <button v-for="[key,name,sampleText] in FILLS" :key="key" :aria-pressed="options[key]" @click="options[key]=!options[key]"><Check v-if="options[key]"/><Plus v-else/>{{name}}<small>{{sampleText}}</small></button>
            </div>
          </div>
          <SettingRow toggle title="Hide citation markers" hint="Removes [12] and (Smith et al., 2020). In “shown in [4]” it stays as a small superscript." v-model="options.hideCitations"/>
        </div>
        <h4>Rules</h4>
        <div class="pref-group">
          <div class="pref pref-stack">
            <form class="skip-add" @submit.prevent="add"><input id="skip-entry" v-model="entry" maxlength="300" :aria-invalid="!!preview?.error" placeholder="MPa, et al." aria-label="Never type" aria-describedby="skip-hint" autocomplete="off" spellcheck="false"><button class="secondary" :disabled="!preview||!!preview.error">Add rule</button></form>
            <small id="skip-hint" class="skip-preview" role="status">
              <template v-if="!preview">A word, a symbol, or a regex between slashes, such as <code>/\d+ days?/</code>. You can also right-click a word in the paper.</template>
              <span v-else-if="preview.error" class="error">This pattern does not work: {{preview.error}}.</span>
              <template v-else-if="preview.count">Fills in {{places(preview.count)}} here: <span v-for="(text,i) in preview.examples" :key="i"><q>{{shorten(text)}}</q>{{i<preview.examples.length-1?', ':''}}</span></template>
              <template v-else>Nothing in this text matches yet.</template>
            </small>
          </div>
          <div v-for="rule in rules" :key="rule.text" class="pref skip-rule" :class="{paused:!rule.on}">
            <span class="skip-text">{{rule.name||rule.text}}<code v-if="rule.name">{{rule.text}}</code></span>
            <small>{{rule.kind}}</small>
            <small>{{rule.count?places(rule.count):'No match here'}}</small>
            <button v-if="!rule.name" :title="'Remove '+rule.text" :aria-label="'Remove '+rule.text" @click="remove(rule.text)"><X/></button><span v-else></span>
            <input class="switch" type="checkbox" role="switch" :aria-label="'Use '+(rule.name||rule.text)" :checked="rule.on" @change="switchRule(options,rule.text,$event.target.checked)">
          </div>
        </div>
      </template>

      <template v-else-if="page==='speech'">
        <div class="pref-group">
          <SettingRow title="Voice" class="pref-voice">
            <template #hint><span v-if="audioError" class="error" role="status">{{audioError}}</span><span v-else-if="voiceStatus" role="status">{{voiceStatus}}<template v-if="naturalDownloading&&voices.length">. The system voice reads until then.</template></span><template v-else>Natural voices download about 90 MB once, then work offline.</template></template>
            <select aria-label="Voice" v-model="options.voice">
              <optgroup label="Natural voices (Kokoro)">
                <option v-for="[id,name] in NATURAL_VOICES" :key="id" :value="NATURAL_PREFIX+id">{{name}}</option>
              </optgroup>
              <optgroup label="System voices">
                <option value="">Automatic English</option>
                <option v-for="v in voices" :key="v.voiceURI" :value="v.voiceURI">{{v.name}}</option>
              </optgroup>
            </select>
            <button class="secondary" :disabled="!canListen" title="Hear the current sentence" @click="speaking?emit('stop'):emit('listen')"><Square v-if="speaking"/><Volume2 v-else/>{{speaking?'Stop':'Listen'}}</button>
          </SettingRow>
          <SettingRow title="Voice for words and phrases" :hint="options.wordVoice?'Youdao receives each word or short phrase you play, never sentences. If it has no recording, the voice above is used.':'Youdao plays dictionary pronunciations online.'">
            <select aria-label="Voice for words and phrases" v-model="options.wordVoice">
              <option value="">Same as sentences</option>
              <option v-for="[id,name] in WORD_VOICES" :key="id" :value="id">{{name}}</option>
            </select>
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
          <SettingRow toggle title="Pronounce words when I open them" hint="In a paper, the word notebook and the Zotero sidebar." v-model="options.wordSound"/>
        </div>
        <template v-if="system">
          <h4>When you speak</h4>
          <div class="pref-group">
            <SettingRow v-if="system==='win'" title="Listen with" :hint="options.listenWith==='system'?'Windows shows its own window while it listens and sends your voice to Microsoft. No download, and light on slow computers.':'No extra window. Downloads about 65 MB once, then works offline. Your voice stays on this computer.'"><SegmentedControl label="Listen with" v-model="options.listenWith" :choices="[['own','Type Papers'],['system','Windows']]"/></SettingRow>
            <SettingRow v-else title="Listen with" :hint="options.listenWith==='system'?'Your Mac shows its own microphone while it listens. No download. Apple\'s privacy terms apply.':'One click, no extra window. Your Mac asks once to allow the microphone. Downloads about 65 MB once, then works offline. Your voice stays on this Mac.'"><SegmentedControl label="Listen with" v-model="options.listenWith" :choices="[['own','Type Papers'],['system','Mac']]"/></SettingRow>
          </div>
        </template>
      </template>

      <template v-else-if="page==='words'">
        <h4>Word cards</h4>
        <div class="pref-group">
          <SettingRow title="Front of the card" hint="Word: see the word, recall its meaning. Meaning: see the meaning, recall the word. Both: alternate between the two."><SegmentedControl label="Front of the card" v-model="options.cardFront" :choices="[['word','Word'],['meaning','Meaning'],['both','Both']]"/></SettingRow>
          <SettingRow title="Once you know a word" hint="After two good reviews in a row: type it into the blank in its sentence, or keep flipping cards and rate yourself."><SegmentedControl label="Once you know a word" v-model="options.cardAnswer" :choices="[['type','Type it'],['flip','Flip and rate']]"/></SettingRow>
          <SettingRow title="Sentence on the front" hint="Tap to show keeps it hidden until you click it or press S. The back always shows it."><SegmentedControl label="Sentence on the front" v-model="options.cardSentence" :choices="[['show','Show'],['tap','Tap to show'],['hide','Hide']]"/></SettingRow>
          <SettingRow title="Meaning"><SegmentedControl label="Meaning" v-model="options.cardMeaning" :choices="[['both','Chinese and English'],['zh','Chinese'],['en','English']]"/></SettingRow>
          <SettingRow title="New words a day" hint="Reviews of words you have already seen are never held back."><span class="stepper"><button aria-label="Fewer new words" :disabled="options.newWords<=0" @click="step('newWords',-5,0,200)"><Minus/></button><output>{{options.newWords}}</output><button aria-label="More new words" :disabled="options.newWords>=200" @click="step('newWords',5,0,200)"><Plus/></button></span></SettingRow>
        </div>
        <h4>From typing</h4>
        <div class="pref-group">
          <SettingRow toggle title="Collect words I mistype" hint="Kept on this computer for review." v-model="options.collectWrong"/>
          <SettingRow toggle title="Skip common words" hint="Leaves out words such as “the” and “with”." :disabled="!options.collectWrong" v-model="options.ignoreSimple"/>
          <SettingRow toggle title="Save sentences with mistakes" hint="Adds them to the sentence notebook." :disabled="!options.collectWrong" v-model="options.sentenceErrors"/>
          <SettingRow title="Separate mistakes before a word joins the notebook" hint="Typing slips and words Speak did not hear, counted once per attempt at a sentence."><span class="stepper"><button aria-label="Fewer mistakes" :disabled="options.notebookThreshold<=1" @click="step('notebookThreshold',-1,1,20)"><Minus/></button><output>{{options.notebookThreshold}}</output><button aria-label="More mistakes" :disabled="options.notebookThreshold>=20" @click="step('notebookThreshold',1,1,20)"><Plus/></button></span></SettingRow>
        </div>
        <h4>From Zotero highlights</h4>
        <div class="pref-group">
          <SettingRow title="Highlight color for new words" hint="Words and phrases of up to eight words are added. Longer highlights are skipped.">
            <span class="swatches" role="group" aria-label="Highlight color"><button v-for="[hex,name] in HIGHLIGHT_COLORS" :key="hex" class="swatch" :title="name" :aria-label="name" :aria-pressed="options.notebookColor===hex" :style="{backgroundColor:hex}" @click="options.notebookColor=hex"></button></span>
          </SettingRow>
        </div>
      </template>

      <template v-else-if="page==='data'">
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
      </template>

      <template v-else>
        <div class="about-head">
          <img src="icon.svg" width="52" height="52" alt="">
          <div><strong>Type Papers</strong><small v-if="about?.version">Version {{about.version}}</small><p>Learn academic writing by typing out the papers you already read.</p></div>
        </div>
        <div class="pref-group">
          <SettingRow title="Source code" hint="Free and open source under GPL-3.0."><button class="secondary" @click="visit('source')">GitHub<ExternalLink/></button></SettingRow>
          <SettingRow title="What’s new" hint="Zotero installs updates from Tools → Plugins."><button class="secondary" @click="visit('releases')">Releases<ExternalLink/></button></SettingRow>
          <SettingRow title="Report a problem or share an idea" hint="Opens the issue list on GitHub."><button class="secondary" @click="visit('issues')">Issues<ExternalLink/></button></SettingRow>
        </div>
        <h4>Support Type Papers</h4>
        <div class="pref-group">
          <SettingRow title="Buy me a coffee" hint="If Type Papers helps your writing, a tip on Ko-fi is welcome."><button class="secondary" @click="visit('kofi')"><Coffee/>Ko-fi<ExternalLink/></button></SettingRow>
          <div class="pay-codes">
            <figure v-for="c in PAY_CODES" :key="c.id">
              <svg role="img" :aria-label="c.name+' QR code'" :viewBox="`-3 -3 ${c.size+6} ${c.size+6}`" shape-rendering="crispEdges"><path :d="c.path"/></svg>
              <figcaption>{{c.name}} <span lang="zh">{{c.local}}</span></figcaption>
            </figure>
          </div>
        </div>
        <p class="pref-about">Includes article components from TypeWords, the ECDICT dictionary, Kokoro voices and other open-source work.</p>
      </template>
    </div>
  </section>
</dialog>
</template>
