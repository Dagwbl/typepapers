<script setup>
// Asks once before the speech model is downloaded, and shows how far the download is.
import {Download} from 'lucide-vue-next'
import {ear,downloadEar} from './ear.js'
</script>
<template>
<div class="ear-setup" role="status">
  <template v-if="ear.state==='offer'">
    <span>To hear you, Type Papers needs a speech model: one download of about 65 MB. After that it works offline and your voice stays on this computer.</span>
    <button type="button" class="primary" id="ear-download" @click="downloadEar"><Download/>Download</button>
  </template>
  <template v-else>
    <span>Downloading the speech model. Listening starts when it is ready.</span>
    <div class="voice-progress"><div role="progressbar" aria-label="Download" :aria-valuenow="ear.percent" aria-valuemax="100"><i :style="{width:ear.percent+'%'}"></i></div><small>{{ear.percent}}%</small></div>
  </template>
</div>
</template>
