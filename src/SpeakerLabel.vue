<script setup>
import {SPEAKER_COUNT} from './palettes.mjs'
const props=defineProps({speaker:Object})
const labelStyle=()=>{
  const slot=props.speaker.slot%SPEAKER_COUNT
  return {'--label':`var(--speaker-${slot})`,'--active-label':`var(--speaker-active-${slot})`}
}
</script>

<template>
  <span class="speaker" :style="labelStyle()">{{speaker.name}}</span>
</template>

<style>
.line .speaker{
  display:inline-block;vertical-align:baseline;text-align:center;
  font:500 .81em/1.35 var(--ui);color:var(--speaker-ink);
  background:var(--label);border-radius:.45em;
  min-width:5.2em;max-width:100%;padding:.24em .7em;
  margin-inline-end:.85em;overflow-wrap:anywhere;
}
.line:is(.sentence,.reading) .speaker{
  background:var(--active-label);
  color:var(--speaker-active-ink);
}
</style>
