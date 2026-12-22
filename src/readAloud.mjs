// Read-aloud mode: reads the passage from a chosen sentence until the end,
// without moving the typing cursor. The player reports which sentence is heard.
import {ref,computed} from 'vue'

export function useReadAloud({sentences,play,stop}){
  const cursor=ref(-1),running=ref(false),waiting=ref(false)
  const spoken=ref(new Set())  // sentences already read in this session
  const active=computed(()=>cursor.value>=0)
  let player=null,session=0
  function start(i=0){
    const list=sentences()
    if(!list.length)return
    if(cursor.value<0)spoken.value=new Set()
    cursor.value=Math.max(0,Math.min(Number(i)||0,list.length-1))
    const id=++session, on=fn=>value=>{if(id===session)fn(value)}
    running.value=true
    waiting.value=false
    player=play({sentences:list,from:cursor.value,
      onsentence:on(next=>{
        if(next>cursor.value)spoken.value=new Set(spoken.value).add(cursor.value)
        cursor.value=next
      }),
      onwait:on(value=>{waiting.value=value}),
      ended:on(end),
      // Something else took over the voice (a word, Settings) or it failed: hold the place.
      stopped:on(()=>{player=null;running.value=false;waiting.value=false})})
    if(!running.value)player=null  // It failed at once.
  }
  function pause(){
    if(!running.value)return
    running.value=false
    player?.pause()
  }
  function resume(){
    if(cursor.value<0||!player)return start(cursor.value)
    running.value=true
    player.resume()
  }
  function toggle(){running.value?pause():resume()}
  function skip(step){
    const i=cursor.value+step
    if(active.value&&i>=0&&i<sentences().length)start(i)
  }
  function end(){
    if(!active.value&&!running.value)return
    session++
    player=null
    running.value=waiting.value=false
    cursor.value=-1
    spoken.value=new Set()
    stop()
  }
  return {cursor,running,waiting,active,spoken,start,pause,resume,toggle,skip,end}
}
