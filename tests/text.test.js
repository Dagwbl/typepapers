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

const {isMetadata}=require("../addon/content/text.js");

test("drops author contacts, copyright and publisher lines from the body",()=>{
  const raw=["Title","1. Introduction","Thermal insulation matters in deep mines.",
    "* Corresponding author. Email: someone@example.edu",
    "ß 2024 Informa UK Limited, trading as Taylor & Francis Group",
    "Heat flows from the rock into the airway.","\f2 A. AUTHOR ET AL.",
    "The mortar layer reduces this flow.","References","Entry"].join("\n");
  assert.equal(paperText(raw),"Thermal insulation matters in deep mines. Heat flows from the rock into the airway. The mortar layer reduces this flow.");
});

test("strips metadata glued to prose and keeps ordinary sentences",()=>{
  const raw="Introduction\nWe tested mortar. Corresponding author. Email: a.b@uni.ca © 2024 Elsevier Ltd. All rights reserved.\nIt worked.";
  assert.equal(paperText(raw),"We tested mortar. It worked.");
  for(const t of ["© 2023 The Authors. Published by Elsevier Ltd.","CONTACT Jane Doe jane@x.org Department of Mining",
    "Received 12 January 2024","ARTICLE HISTORY","2024, VOL. 38, NO. 5, 345-360","E-mail address: x@y.com","ISSN 1234-5678"])
    assert.ok(isMetadata(t),t);
  for(const t of ["Contact angle was measured with water.","Correspondence analysis grouped the samples.",
    "Citation counts were not used.","Samples were received from the mine in 2020.","Copyright law is not discussed here."])
    assert.ok(!isMetadata(t),t);
});

test("removes running headers repeated across form-feed pages",()=>{
  const page=n=>"Journal of Mining Studies\nSentence "+n+" is here.\n";
  const raw="Introduction\n"+[1,2,3,4].map(page).join("\f");
  assert.equal(paperText(raw),"Sentence 1 is here. Sentence 2 is here. Sentence 3 is here. Sentence 4 is here.");
});
