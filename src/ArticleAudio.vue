<!-- Adapted TypeWords ArticleAudio.vue controls and ended handling for sentence TTS.
     GPL-3.0, 2026-12-20. A separate listening cursor preserves typing progress. -->
<script setup>
import {ref} from 'vue'
import {Play,Pause,SkipForward,SkipBack,X,Headphones} from 'lucide-vue-next'
const props=defineProps({sentences:Array,settings:Object,play:Function,stop:Function,error:String,status:String})
const emit=defineEmits(['focus'])
const dialog=ref(),cursor=ref(0),running=ref(false),finished=ref(false)
function pause(){
  running.value=false
  props.stop()
}
function play(){
  if(finished.value) cursor.value=0
  finished.value=false
  running.value=true
  props.play({sentence:props.sentences[cursor.value],next:props.sentences[cursor.value+1],handle:true,failed:pause,ended:()=>{
    if(!running.value)return
    if(cursor.value+1>=props.sentences.length){running.value=false;finished.value=true;return}
    cursor.value++
    play()
  }})
}
function seek(i){
  finished.value=false
  cursor.value=Number(i)
  if(running.value)play()
}
function open(i){
  seek(i)
  dialog.value.showModal()
  play()
}
defineExpose({open,pause})
</script>
<template>
<dialog ref="dialog" class="listen settings" @close="pause();emit('focus')" @keydown.space.self.prevent="running?pause():play()">
  <h2><Headphones/>Listen<button title="Close player" @click="dialog.close()"><X/></button></h2>
  <small>Sentence {{cursor+1}} of {{sentences.length}} · {{finished?'Finished':running?'Playing':'Paused'}}</small>
  <div class="listen-text">{{sentences[cursor]}}</div>
  <p class="error" v-if="error">{{error}}</p>
  <p v-else-if="status" role="status">{{status}}</p>
  <input type="range" aria-label="Seek to sentence" min="0" :max="sentences.length-1" :value="cursor" @input="seek($event.target.value)">
  <div class="transport">
    <button title="Previous sentence" :disabled="!cursor" @click="seek(cursor-1)"><SkipBack/></button>
    <button class="primary" id="audio-toggle" @click="running?pause():play()"><Pause v-if="running"/><Play v-else/>{{running?'Pause':finished?'Restart':'Play'}}</button>
    <button title="Next sentence" :disabled="cursor===sentences.length-1" @click="seek(cursor+1)"><SkipForward/></button>
  </div>
  <label>Speed · {{settings.articleSoundSpeed}}×<input type="range" min=".5" max="2" step=".1" v-model.number="settings.articleSoundSpeed" @change="seek(cursor)"></label>
  <label>Volume · {{settings.articleSoundVolume}}%<input type="range" min="0" max="100" v-model.number="settings.articleSoundVolume" @change="seek(cursor)"></label>
  <label>Plays per sentence<select v-model.number="settings.repeats"><option v-for="n in 5" :key="n" :value="n">{{n}}</option></select></label>
  <label>Gap · {{settings.delay}}s<input type="range" min="0" max="5" step=".25" v-model.number="settings.delay"></label>
  <p>Playback resumes at the beginning of the sentence. Your typing position stays in place.</p>
</dialog>
</template>
