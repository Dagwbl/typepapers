const test = require("node:test");
const assert = require("node:assert/strict");
const {paperText, splitPaper} = require("../addon/content/text.js");

test("extracts body and rejoins wrapped words", () => {
  const raw = "Title\nAuthors\n1 Introduction\nAn ex-\nperiment.\n2\nResults\nIt worked.\nReferences\nEntry";
  assert.equal(paperText(raw), "An experiment. It worked.");
  assert.match(paperText(raw, false), /Entry$/);
});

test("keeps prose when headings are absent", () => {
  assert.equal(paperText("The references are useful.\nWe ﬁnd “evidence”."),
    'The references are useful. We find "evidence".');
});

test("keeps figure references and decimal values together", () => {
  assert.deepEqual(splitPaper("See Fig. 2 for 3.5 units. Next sentence."),
    ["See Fig. 2 for 3.5 units.", "Next sentence."]);
});

test("handles scans and oversized passages", () => {
  assert.deepEqual(splitPaper(paperText(" \n ")), []);
  const text = "words ".repeat(200).trim();
  const parts = splitPaper(text);
  assert.ok(parts.every(s => s.length <= 500));
  assert.equal(parts.join(" "), text);
});

const {parsePaper,highlightedRows} = require("../addon/content/text.js");

test("recognizes inline and numbered sections, preserving abstract and discarding front matter",()=>{
  const raw="Title\nAuthors\nAbstract—A concise summary.\nKeywords: words\nI. INTRODUCTION\nPrior work [1, 3–5] was helpful.\n2.1 Sample selection\nWe included 35 people.\n3 Results\nIt worked.\nReferences\nIgnored.";
  const parts=parsePaper(raw);
  assert.deepEqual(parts.map(s=>s.name),["Abstract","INTRODUCTION","Sample selection","Results"]);
  assert.equal(parts[1].rows[0].text,"Prior work was helpful.");
  assert.equal(parts[0].rows.length,1);
  assert.equal(parts[2].rows[0].text,"We included 35 people.");
});

test("structured blocks keep source pages and remove repeated headers, tables and captions",()=>{
  const blocks=[{type:"heading",text:"Introduction",page:0}];
  for(let page=0;page<3;page++){
    blocks.push({page,text:"Learning journal, page "+(page+1)});
    blocks.push({type:"table",text:"Table data",page});
    blocks.push({type:"caption",text:"A figure.",page});
    blocks.push({type:"paragraph",page,label:"S"+page,text:"Sample "+(page+1)+" worked."});
  }
  const rows=parsePaper("",blocks)[0].rows;
  assert.equal(rows.length,3);
  assert.equal(rows[1].label,"S1");
  assert.equal(rows[1].page,1);
});

test("expansion respects page, color, uniqueness and exact mode",()=>{
  const rows=[{text:"We used a large sample.",page:0},{text:"A large sample improved precision.",page:1}];
  const a={text:"large sample",key:"AAA",page:1,color:"yellow"};
  const b={text:"precision",key:"BBB",page:1,color:"green"};
  assert.equal(highlightedRows([a,b],rows).length,1);
  assert.equal(highlightedRows([a,b],rows,"green")[0].key,"BBB");
  assert.equal(highlightedRows([a],rows)[0].text,rows[1].text);
  assert.equal(highlightedRows([a],rows,"",false)[0].text,a.text);
  assert.equal(highlightedRows([{...a,page:null}],rows)[0].text,a.text);
  assert.equal(highlightedRows([{...a,text:"ample"}],rows)[0].text,"ample");
  assert.equal(highlightedRows([a],[])[0].text,a.text);
});
