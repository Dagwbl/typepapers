// Playful ideas for the blanks of a pattern: "However, sleepy penguins often come at the expense of free coffee."
// The pattern stays the paper's own, so the pattern is what has to be remembered, and the sentence is new every time.
import {pieces,wordsOf} from './patterns.mjs'

// An adjective and a thing are picked apart, like the names LocalSend gives to devices.
const THINGS=`🐧 penguin penguins|🐙 octopus octopuses|🦆 duck ducks|🐼 panda pandas|🦉 owl owls|🐢 turtle turtles|🦀 crab crabs|🐌 snail snails|🦙 llama llamas
🐝 bee bees|🦔 hedgehog hedgehogs|🐈 cat cats|🐐 goat goats|🦖 dinosaur dinosaurs|👻 ghost ghosts|🤖 robot robots|🧙 wizard wizards|🦥 sloth sloths
👽 alien aliens|🐉 dragon dragons|🥔 potato potatoes|🍍 pineapple pineapples|🥑 avocado avocados|🥟 dumpling dumplings|🍩 donut donuts|🍕 pizza pizzas
🚲 bicycle bicycles|🪑 chair chairs|🎈 balloon balloons|🎻 violin violins|🧦 sock socks|🌵 cactus cactuses`.split(/[|\n]/).map(t=>t.split(' '))
// Things nobody counts: "free coffee", never "a free coffee".
const STUFF='☕ coffee|🍜 soup|🧀 cheese|🍯 honey|🍫 chocolate|🍿 popcorn|🎵 music|😂 laughter|💤 sleep|🧋 bubble tea|🍦 ice cream|💌 gossip|🍝 spaghetti|✨ magic|🧈 butter'
  .split('|').map(t=>[t.slice(0,t.indexOf(' ')),t.slice(t.indexOf(' ')+1)])
const MOODS='sleepy grumpy brave tiny giant polite dramatic lazy curious invisible jealous confused famous suspicious hungry fearless nervous elegant angry excited ambitious noisy lonely clumsy'.split(' ')
const TASTES='free cold ancient suspicious imported secret forbidden cheap expensive homemade midnight instant leftover unlimited'.split(' ')

const DETERMINER=/^(?:the|a|an|this|that|these|those|its|their|our|both|each|every|such|any|some|no)$/i
const LINK=/^(?:of|in|for|with|from|between|on|at|under|by|to|and|or)$/i
// After these the thing needs no adjective of its own: "higher coffee", not "higher free coffee".
const GRADE=/^(?:low|high|larg|small|great|strong|weak|short|long|earl)(?:e|y|er|est|ier|iest)?$/i
const lead=words=>DETERMINER.test(words[0]||'')?words[0].toLowerCase():''

// What a blank holds: 'many' ("these gains"), 'one' ("a porous aggregate") or 'stuff' ("thermal insulation").
// null when a thing would not fit: "was [measured]", "28 days", or a blank with its own verb.
// look(word) gives its dictionary entry, whose fourth field is the base form.
export function kindOf(blank,previous,look){
  const all=blank.trim().split(/\s+/),own=lead(all),words=own?all.slice(1):all
  if(!words[0]||words.length>8||/\d/.test(blank))return null
  const kinds=word=>[...(look(word.toLowerCase())?.[1]||'').matchAll(/(?:^|\n|\s)(n|vt|vi|v|a|adj|ad|adv|prep|conj|pron|num|art|aux)\./g)].map(m=>m[1])
  if(words.some(w=>!LINK.test(w)&&!DETERMINER.test(w)&&kinds(w).length&&kinds(w).every(k=>/^(?:v|vt|vi|adv?|aux|pron|conj)$/.test(k))))return null
  // "porosity controls the strength" is a clause, not a thing.
  if(words.some((w,i)=>i&&DETERMINER.test(w)&&!LINK.test(words[i-1])))return null
  const link=words.findIndex(w=>LINK.test(w)),head=words[(link<0?words.length:link)-1]
  if(!head)return null
  const found=kinds(head)
  if(found.length&&found[0]!=='n')return null
  // "suggest that sensors": here "that" opens a clause. "Water absorption" is one name, half of it in the frame.
  const last=previous.trim().split(/\s+/).at(-1),before=own||(/^that$/i.test(last)?'':lead([last]))
  if(!own&&/^water$/i.test(last))return null
  if(/^(?:these|those|both)$/.test(before)||words.some(w=>/^and$/i.test(w)))return 'many'
  if(/^(?:a|an|this|that|each|every)$/.test(before))return 'one'
  const base=look(head.toLowerCase())?.[3]
  if(base?base!==head.toLowerCase()&&/s$/.test(head):!found.length&&/[^su]s$/.test(head))return 'many'
  return before&&before!=='no'&&before!=='any'&&before!=='some'?'one':'stuff'
}

// The sentence with new ideas: {text, keep, ideas}. ideas follow the blanks; null keeps the paper's own.
export function playful(text,keep,look,random=Math.random){
  const list=pieces(text,keep),gone=new Set(),same=new Map()
  const pick=(from,fits=()=>true)=>{
    const left=from.filter(x=>!gone.has(x)&&fits(x)),one=left[Math.floor(random()*left.length)]
    gone.add(one)
    return one
  }
  const stays=[],ideas=[]
  let out='',before=''
  for(const p of list){
    let words=p.text
    if(!p.stays){
      const kind=kindOf(p.text,before,look),key=p.text.toLowerCase()
      let idea=null
      if(kind&&!same.has(key)){
        const all=p.text.split(/\s+/),own=lead(all),given=own?'':lead([before.trim().split(/\s+/).at(-1)])
        const vowel=x=>/^[aeiou]/.test(x)
        const graded=!own&&GRADE.test(before.trim().split(/\s+/).at(-1))
        const mood=graded?'':pick(kind==='stuff'?TASTES:MOODS,m=>given==='a'?!vowel(m):given==='an'?vowel(m):true)
        const thing=pick(kind==='stuff'?STUFF:THINGS)
        const article=own==='a'||own==='an'?(vowel(mood)?'an':'a'):own
        idea={emoji:thing[0],text:[article,mood,kind==='many'?thing[2]:thing[1]].filter(Boolean).join(' ')}
        same.set(key,idea)
      }else if(kind)idea=same.get(key)
      if(idea&&!out&&/^\p{Lu}/u.test(p.text))idea={...idea,text:idea.text[0].toUpperCase()+idea.text.slice(1)}
      if(idea)words=idea.text
      ideas.push(idea)
    }
    out+=p.open
    if(p.stays)stays.push([out.length,out.length+words.length])
    out+=words+p.close+(p.space?' ':'')
    before+=p.open+p.text+p.close+' '
  }
  const kept=wordsOf(out).flatMap((w,i)=>stays.some(([a,b])=>w.start<b&&w.end>a)?[i]:[])
  return {text:out.trim(),keep:kept,ideas}
}
export const vocabulary=(text,keep)=>[...new Set(pieces(text,keep).filter(p=>!p.stays).flatMap(p=>p.text.toLowerCase().split(/\s+/)).filter(w=>/^[a-z][a-z-]*$/.test(w)))]
