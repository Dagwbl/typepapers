<script setup>
import {SPEAKER_COUNT} from './palettes.mjs'
defineProps({speaker:Object})
</script>

<template>
  <span class="speaker" :style="{backgroundColor:`var(--speaker-${speaker.slot%SPEAKER_COUNT})`}">{{speaker.name}}</span>
</template>

<style>
.line .speaker{
  display:inline-block;vertical-align:baseline;text-align:center;
  font:500 .81em/1.35 var(--ui);color:var(--speaker-ink);
  border-radius:.45em;
  min-width:5.2em;max-width:100%;padding:.24em .7em;
  margin-inline-end:.85em;overflow-wrap:anywhere;
}
</style>
