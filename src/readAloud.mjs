// Read-aloud mode: reads the passage sentence by sentence from a chosen position
// until the end, without moving the typing cursor.
import {ref,computed} from 'vue'

export function useReadAloud({sentences,play,stop,gap=.2}){
  const cursor=ref(-1),running=ref(false)
  const spoken=ref(new Set())  // sentences already read in this session
  const active=computed(()=>cursor.value>=0)
  function speak(){
    const list=sentences(),i=cursor.value
    play({sentence:list[i],next:list[i+1],handle:true,repeats:1,delay:gap,failed:pause,ended:()=>{
      if(!running.value||cursor.value!==i)return
      spoken.value=new Set(spoken.value).add(i)
      if(i+1>=list.length)return end()
      cursor.value=i+1
      speak()
    }})
  }
  function start(i=0){
    const list=sentences()
    if(!list.length)return
    if(cursor.value<0)spoken.value=new Set()
    cursor.value=Math.max(0,Math.min(Number(i)||0,list.length-1))
    running.value=true
    speak()
  }
  function pause(){
    running.value=false
    stop()
  }
  function resume(){
    if(cursor.value<0)return start(0)
    running.value=true
    speak()
  }
  function end(){
    if(cursor.value<0&&!running.value)return
    running.value=false
    cursor.value=-1
    spoken.value=new Set()
    stop()
  }
  return {cursor,running,active,spoken,start,pause,resume,end}
}
