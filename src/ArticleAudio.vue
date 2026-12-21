<!-- Read-aloud bar. Reads the passage from the start or from a clicked sentence
     without moving the typing position. Playback ending adapted from TypeWords
     ArticleAudio.vue, GPL-3.0. -->
<script setup>
import {Play,Pause,Square,SkipBack,Headphones} from 'lucide-vue-next'
const props=defineProps({reader:Object,total:Number,settings:Object,error:String,status:String})
const speeds=[.75,.9,1,1.15,1.3,1.5]
function setSpeed(value){
  props.settings.articleSoundSpeed=Number(value)
  if(props.reader.running.value)props.reader.start(props.reader.cursor.value)
}
</script>
<template>
<div v-if="reader.active.value" class="read-aloud" role="region" aria-label="Read aloud">
  <Headphones class="lead"/>
  <span class="where" role="status">
    <b>{{reader.running.value?'Reading aloud':'Paused'}}</b>
    <small>Sentence {{reader.cursor.value+1}} of {{total}} · Click any sentence to read from there</small>
    <small v-if="error" class="error">{{error}}</small>
    <small v-else-if="status">{{status}}</small>
  </span>
  <button title="Read from the beginning" @click="reader.start(0)"><SkipBack/></button>
  <button class="primary" :title="reader.running.value?'Pause':'Resume'" @click="reader.running.value?reader.pause():reader.resume()"><Pause v-if="reader.running.value"/><Play v-else/></button>
  <select aria-label="Reading speed" :value="settings.articleSoundSpeed" @change="setSpeed($event.target.value)">
    <option v-if="!speeds.includes(settings.articleSoundSpeed)" :value="settings.articleSoundSpeed">{{settings.articleSoundSpeed}}×</option>
    <option v-for="s in speeds" :key="s" :value="s">{{s}}×</option>
  </select>
  <button title="Stop reading aloud (Esc)" @click="reader.end()"><Square/></button>
</div>
</template>
