<!-- One setting: name and hint on the left, control on the right. With v-model it is an on/off switch. -->
<script setup>
defineProps({title:String,hint:String,toggle:Boolean,disabled:Boolean})
const on=defineModel({type:Boolean})
</script>
<template>
<component :is="toggle?'label':'div'" class="pref" :class="{off:disabled}">
  <span class="pref-text"><span class="pref-name">{{title}}</span><small v-if="hint||$slots.hint"><slot name="hint">{{hint}}</slot></small></span>
  <input v-if="toggle" class="switch" type="checkbox" role="switch" v-model="on" :disabled="disabled">
  <span v-else class="pref-control"><slot/></span>
</component>
</template>
