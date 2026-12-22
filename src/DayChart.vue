<!-- One small chart of the last seven days: bars for amounts, a line for rates. -->
<script setup>
import {computed} from 'vue'
// days: [{date,name,value,text}]. A day without typing has the value null or 0.
const props=defineProps({title:String,days:Array,line:Boolean,active:String})
const emit=defineEmits(['pick'])
const points=computed(()=>{
  const known=props.days.map(d=>d.value).filter(v=>v)
  const max=Math.max(...known,1),min=props.line?Math.min(...known,max):0
  // A line shows change, so it uses the range of the week. Bars start at zero.
  const at=v=>props.line?(max===min?50:15+70*(v-min)/(max-min)):100*v/max
  return props.days.map((d,i)=>({...d,x:(i+.5)*100/props.days.length,y:d.value?at(d.value):0}))
})
const path=computed(()=>points.value.filter(p=>p.value).map(p=>p.x+','+(100-p.y)).join(' '))
</script>
<template>
<figure class="day-chart">
  <figcaption>{{title}}</figcaption>
  <div class="plot" @pointerleave="emit('pick',null)">
    <svg v-if="line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline :points="path"/></svg>
    <div v-for="(p,i) in points" :key="p.date" class="day" :class="{active:active===p.date,today:i===points.length-1}" role="img" :aria-label="p.text" @pointerenter="emit('pick',p.date)">
      <template v-if="p.value">
        <i :class="line?'dot':'bar'" :style="line?{bottom:p.y+'%'}:{height:p.y+'%'}"></i>
        <b :style="{bottom:p.y+'%'}">{{p.value}}</b>
      </template>
    </div>
  </div>
  <div class="days" aria-hidden="true"><small v-for="(p,i) in points" :key="p.date" :class="{active:active===p.date||i===points.length-1}">{{p.name}}</small></div>
</figure>
</template>
