<script setup>
// Offers a natural voice once, right after a system voice has read something.
import {ref,computed,watch,onUnmounted} from 'vue'
import {X,Volume2,Square,Check} from 'lucide-vue-next'
import {isNatural,loadNatural,playSample,naturalPercent,NATURAL_PREFIX,NATURAL_VOICES} from './natural.js'
const props=defineProps({options:Object,speaking:Boolean,systemSpoke:Boolean,concise:Boolean})
const emit=defineEmits(['stop','focus','settings'])
const open=ref(false),step=ref('offer'),playing=ref(false),unplayable=ref(false)  // step: offer, loading, ready or failed
let stopClip,closing,asked=0
watch(()=>props.speaking,on=>{
  if(on)return quiet()
  if(props.systemSpoke&&props.options.voiceInvite&&!isNatural(props.options.voice)&&!props.concise)open.value=true
})
// Choosing a natural voice in Settings answers the invitation.
watch(()=>props.options.voice,voice=>{if(isNatural(voice)&&step.value!=='ready'){props.options.voiceInvite=false;open.value=false}})
function quiet(){asked++;stopClip?.();stopClip=null;playing.value=false}
async function listen(){
  if(playing.value)return quiet()
  emit('stop')
  quiet()
  const id=asked
  playing.value=true
  unplayable.value=false
  try{
    const end=await playSample(props.options.articleSoundVolume/100,()=>{if(id===asked)quiet()})
    if(id===asked)stopClip=end
    else end()
  }catch{if(id===asked){quiet();unplayable.value=true}}
}
async function use(){
  quiet()
  const before=props.options.voice
  step.value='loading'
  try{await loadNatural()}
  catch(err){
    console.warn('Type Papers natural voice',err)
    step.value='failed'
    // Only a card that was closed during the download needs to come back with the news.
    if(!isNatural(props.options.voice))open.value=true
    return
  }
  // A voice picked in Settings during the download wins.
  if(props.options.voice!==before)return close()
  step.value='ready'
  props.options.voice=NATURAL_PREFIX+NATURAL_VOICES[0][0]
  props.options.voiceInvite=false
  closing=setTimeout(close,8000)
}
function close(){
  clearTimeout(closing)
  quiet()
  open.value=false
  // Closing during the download only hides the card. The voice still takes over.
  if(step.value!=='loading')props.options.voiceInvite=false
}
onUnmounted(()=>{clearTimeout(closing);quiet()})
defineExpose({loading:computed(()=>open.value&&!props.concise&&step.value==='loading')})
</script>
<template>
<section v-if="open&&!concise" class="voice-invite" aria-label="Natural voice" @click.stop>
  <button class="voice-close" :title="step==='loading'?'Hide. The download continues.':'Close. Voices are in Settings, under Speech.'" aria-label="Close" @click="close();emit('focus')"><X/></button>
  <div role="status">
    <template v-if="step==='offer'"><b>Try a more natural voice</b><p>Kokoro sounds much closer to a person. It is free, downloads once (about 90 MB) and then works offline.</p><p v-if="unplayable" class="error">The sample could not be played.</p></template>
    <template v-else-if="step==='loading'"><b>Getting the natural voice</b><p>Keep practicing. It takes over when it is ready.</p></template>
    <template v-else-if="step==='ready'"><b class="success"><Check/>The natural voice is on</b><p>More voices are in Settings.</p></template>
    <template v-else><b>The voice could not be downloaded</b><p>Check your connection and try again. Your system voice keeps reading.</p></template>
  </div>
  <div v-if="step==='loading'" class="voice-progress"><div role="progressbar" aria-label="Download" :aria-valuenow="naturalPercent" aria-valuemax="100"><i :style="{width:naturalPercent+'%'}"></i></div><small>{{naturalPercent}}%</small></div>
  <div v-else class="voice-actions">
    <button v-if="step==='offer'" class="secondary" title="Hear a short sample. Nothing is downloaded." @click="listen();emit('focus')"><Square v-if="playing"/><Volume2 v-else/>{{playing?'Stop':'Listen'}}</button>
    <button v-if="step==='ready'" class="secondary" @click="close();emit('settings')">Choose another voice</button>
    <button v-else class="primary" @click="use();emit('focus')">{{step==='failed'?'Try again':'Use this voice'}}</button>
  </div>
</section>
</template>
