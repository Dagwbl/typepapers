// What an empty field for speaking says: how to start, or what to do now.
const KEYS={mac:'press the microphone key',win:'press Win + H'}
const capital=text=>text[0].toUpperCase()+text.slice(1)
export function speakPrompt({system,own,ear,listening,act}){
  const key=KEYS[system]
  if(!own)return listening?capital(act):(key?capital(key):'Start dictation')+', then '+act
  if(ear.state==='on')return capital(act)
  if(ear.state==='starting')return ear.asking?'Your Mac is asking about the microphone. Click Allow, then '+act:'Starting the microphone…'
  if(ear.state==='failed')return ear.error+' Click the microphone to try again'+(key?', or '+key+' for the dictation of your system.':'.')
  return 'Click the microphone, then '+act
}
