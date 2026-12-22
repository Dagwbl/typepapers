<!-- A short list of choices shown at once. Radio inputs give it arrow keys and screen reader names. -->
<script setup>
import {useId} from 'vue'
defineProps({label:String,choices:Array})
const value=defineModel()
const name=useId()
</script>
<template>
<span class="segmented" role="radiogroup" :aria-label="label">
  <label v-for="[id,text] in choices" :key="String(id)"><input type="radio" :name="name" :value="id" v-model="value"><span>{{text}}</span></label>
</span>
</template>
