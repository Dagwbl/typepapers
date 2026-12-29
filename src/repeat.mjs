// macOS can finish dictating after the input context has been deactivated.
// Bound the wait for systems that do not report the state reliably.
export async function waitForDictation(bridge,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
  for(let attempt=0;attempt<20;attempt++){
    let active
    try{active=bridge.dictating?.()}catch{active=null}
    if(active==null)return wait(450)
    if(!active)break
    await wait(50)
  }
  // Allow the audio device to switch back to playback after dictation ends.
  await wait(200)
}
