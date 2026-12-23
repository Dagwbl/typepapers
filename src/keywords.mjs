// Words worth a note beside the sentence: the less common ones, in the order they appear.
import {simple,citations,visibleWords} from './academic.mjs'
export const everyday=new Set(`about above across after again against almost along already although always among another around because become
been before began begin behind being below better between beyond both bring called cannot change could does doing done down during each
early either enough even every example fact find first five following four further general given good great greater greatest group half high higher however
important into just large larger last later least less level like likely little long longer lower made main make many means more most much
must near need never next number often once only other others over part people place point possible quite rather really result results
right same second seconds several shall should show showed shown shows similar since small smaller some something still studied studies study such taken
than that their them then there therefore these thing think third three through thus time times today together toward towards twice under
until upon used uses using usually value values very well were what whether which while whole whose will within without work would years
minutes minute different between always during paper water`.split(/\s+/))
export function keyWords(text,{limit=8,marked=()=>false}={}){
  const seen=new Set(),found=[]
  for(const {word} of visibleWords(text,citations(text))){
    const bare=word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu,'').replace(/['’]s$/,'')
    const key=bare.toLowerCase()
    if(!/^[a-z][a-z-]+$/.test(key)||bare.length>1&&bare===bare.toUpperCase()||seen.has(key)||simple.has(key))continue
    seen.add(key)
    const mine=marked(key)
    if(!mine&&(key.length<6||everyday.has(key)))continue
    found.push({word:key,mine,at:found.length})
  }
  // Notebook words first, then the longest, which are usually the least common.
  return found.sort((a,b)=>b.mine-a.mine||b.word.length-a.word.length).slice(0,limit)
    .sort((a,b)=>a.at-b.at).map(({word,mine})=>({word,mine}))
}
// The first general meanings of an ECDICT entry, without labels such as "[计]" lines.
export function shortGloss(entry){
  if(!entry)return ''
  const lines=(entry[1]||entry[2]||'').split('\n').map(l=>l.trim()).filter(Boolean)
  const general=lines.filter(l=>!l.startsWith('['))
  return (general.length?general:lines).slice(0,2)
    .map(l=>l.split(/[;；]\s*/).slice(0,2).join('; ')).join('  ')
}
// Minutes left at the reader's own speed. No estimate before there is enough typing to judge by.
export function minutesLeft(sentences,wpm,elapsed){
  if(!sentences.length||elapsed<20000||wpm<5)return null
  return Math.max(1,Math.round(sentences.reduce((n,s)=>n+s.length/5,0)/wpm))
}
