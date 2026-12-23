<script setup>
// What has to happen before Speak can hear you: one download of the speech model, or permission to use the microphone.
import {computed} from 'vue'
import {Download,Settings2} from 'lucide-vue-next'
import {ear,system,downloadEar} from './ear.js'
const props=defineProps({bridge:Object})
const emit=defineEmits(['system'])
// Which switch of Windows is off: 'off' for the first one, 'desktop-off' for desktop apps.
const access=computed(()=>ear.state==='failed'&&props.bridge?.microphone?.access())
</script>
<template>
<div class="ear-setup" role="status">
  <template v-if="ear.state==='offer'">
    <span>To hear you, Type Papers needs a speech model: one download of about 65 MB. After that it works offline and your voice stays on this computer.</span>
    <button type="button" class="primary" id="ear-download" @click="downloadEar"><Download/>Download</button>
  </template>
  <template v-else-if="ear.state==='failed'">
    <span v-if="system==='mac'">Your Mac does not let Type Papers use the microphone. In System Settings, turn on <b>Type Papers</b> under Microphone, then come back here. Listening starts by itself.</span>
    <span v-else-if="!system">{{ear.error}} Allow it in the privacy settings of your system, then click the microphone again.</span>
    <span v-else>Windows does not let Zotero use the microphone. In Windows settings, turn on <b>{{access==='off'?'Microphone access and Let apps access your microphone':'Let desktop apps access your microphone'}}</b>, then come back here. Listening starts by itself.</span>
    <template v-if="system">
      <button type="button" class="secondary" id="ear-system" :title="system==='mac'?'Starts the dictation of your Mac':'Opens the voice typing window of Windows'" @click="emit('system')">Use {{system==='mac'?'Mac':'Windows'}} dictation</button>
      <button type="button" class="primary" id="ear-settings" @click="bridge?.microphone?.settings()"><Settings2/>Open {{system==='mac'?'System Settings':'Windows settings'}}</button>
    </template>
  </template>
  <template v-else>
    <span>Downloading the speech model. Listening starts when it is ready.</span>
    <div class="voice-progress"><div role="progressbar" aria-label="Download" :aria-valuenow="ear.percent" aria-valuemax="100"><i :style="{width:ear.percent+'%'}"></i></div><small>{{ear.percent}}%</small></div>
  </template>
</div>
</template>
