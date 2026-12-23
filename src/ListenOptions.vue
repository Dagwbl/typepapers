<!-- The gear in the bar for speaking: a card to choose what listens. A click in it leaves the focus in the field. -->
<script setup>
import {ref,onMounted,onUnmounted} from 'vue'
import {Settings2} from 'lucide-vue-next'
import SegmentedControl from './SegmentedControl.vue'
import {ENGINES,listenHint} from './settings.mjs'
import {system} from './ear.js'
defineProps({engine:String})
const emit=defineEmits(['choose'])
const root=ref(),opened=ref(false)
const close=()=>{const was=opened.value;opened.value=false;return was}
defineExpose({close})
function outside(e){if(!root.value?.contains(e.target))close()}
onMounted(()=>document.addEventListener('pointerdown',outside))
onUnmounted(()=>document.removeEventListener('pointerdown',outside))
</script>
<template>
<div ref="root" class="listen-options">
  <button id="listen-options" type="button" :class="{selected:opened}" aria-haspopup="dialog" :aria-expanded="opened" :title="opened?null:'Choose what listens'" aria-label="Choose what listens" @click="opened=!opened"><Settings2/></button>
  <div v-if="opened" class="translate-card" role="dialog" aria-label="Listen with">
    <div class="translate-head"><b>Listen with</b></div>
    <SegmentedControl label="Listen with" :choices="ENGINES" :model-value="engine" @update:model-value="value=>emit('choose',value)"/>
    <p>{{listenHint(engine,system)}}</p>
  </div>
</div>
</template>
