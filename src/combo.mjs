// Speak like a match-three game: the accuracy of a sentence gives one to three stars, and sentences in a
// row with a star build a combo. The praise grows with the combo. Speech recognition errs too, so a word
// or two does not end a combo.
const STARS=[1,.9,.7]
// The praise from this combo on, with its letter color and the darker edge below it.
const PRAISE=[
  [10,'Unbelievable','#ff4d8d','#a81355'],
  [7,'Amazing','#a45cf5','#5c23a6'],
  [4,'Excellent','#ff8a1f','#ad4a00'],
  [2,'Great','#22b573','#0b6b41'],
  [1,'Good','#2f9bf4','#0f589c'],
  [0,'Oops','#8b97a8','#535d6c']
]
export function judge(combo,said,total){
  const accuracy=total?said/total:1,stars=STARS.filter(least=>accuracy>=least).length
  const praise=n=>PRAISE.find(([from])=>n>=from),before=combo
  combo=stars?combo+1:0
  const [,word,color,edge]=praise(combo)
  // Fireworks for a new word of praise, and later for every tenth sentence.
  const party=combo>1&&(praise(before)[1]!==word||combo%10===0)
  return {stars,combo,word,color,edge,party,percent:Math.floor(accuracy*100)}
}
