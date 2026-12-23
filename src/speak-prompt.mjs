// What an empty field for speaking says: how to start, or what to do now.
const KEYS={mac:'press the microphone key',win:'press Win + H'}
const capital=text=>text[0].toUpperCase()+text.slice(1)
export function speakPrompt({system,own,ear,dictation,act}){
  const key=KEYS[system]
  if(!own&&dictation.state==='starting')return 'Starting dictation…'
  if(!own&&dictation.state==='ended')return 'Click the microphone, then '+act
  if(!own)return dictation.state==='on'?capital(act):(key?capital(key):'Start dictation')+', then '+act
  if(ear.state==='on')return capital(act)
  if(ear.state==='starting')return ear.asking?'Your Mac is asking about the microphone. Click Allow, then '+act:'Starting the microphone…'
  if(ear.state==='failed')return ear.error+' Click the microphone to try again'+(key?', or '+key+' for the dictation of your system.':'.')
  return 'Click the microphone, then '+act
}
