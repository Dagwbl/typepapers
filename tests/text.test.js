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

test("plain text: running heads with page numbers, tables and equations are not typed",()=>{
  const raw=["1. Introduction","Grouts seal the borehole and carry heat between the ground and the pipes, so working fluids may","",
    " leak from the pipes into the water. Cement-based grouts are common.","Table 1. Mix proportions.","Mixtures w/c s/c","100 OPC 0.5 2.0 100 0 0 0.4","Journal of Sustainable Materials 679","",
    " the samples were cured for seven days before testing in the laboratory.","DLx 1⁄4 Lt − L0","L0","100 (1)","AH3 þ 3CH þ 3CS 2H þ 20H ! C6AS3H32 (2)","680 J. Zhao et al.","",
    " Results showed that cementbased grouts were stable.","Journal of Sustainable Materials 681","",
    " The main conclusions are: 1. The grouts flowed well. 2. They did not shrink.","Nomenclature","ACI American Concrete Institute","682 J. Zhao et al."].join("\n");
  const rows=parsePaper(raw).flatMap(s=>s.rows.map(r=>r.text));
  assert.deepEqual(rows,["Grouts seal the borehole and carry heat between the ground and the pipes, so working fluids may leak from the pipes into the water.",
    "Cement-based grouts are common.","the samples were cured for seven days before testing in the laboratory.",
    "Results showed that cement-based grouts were stable.","The main conclusions are: The grouts flowed well.","They did not shrink."]);
});

test("structured blocks: skip furniture and auxiliary blocks, join parts split by a page break, keep list items apart",()=>{
  const blocks=[{type:"heading",text:"1. Introduction",page:0,index:0},
    {type:"paragraph",text:"Working fluids may",page:0,index:1},
    {type:"paragraph",text:"Journal of Sustainable Materials, 2024",page:0,index:2,flowClass:"excluded"},
    {type:"table",text:"SiO2 19.9",page:1,index:3,flowClass:"auxiliary"},
    {type:"math",text:"DLx 1⁄4 Lt",page:1,index:4,flowClass:"auxiliary"},
    {type:"paragraph",text:"Leakage contaminates water.",page:1,index:5,previousPart:1},
    {type:"listitem",text:"1. The grouts flowed well.",page:1,index:6},
    {type:"listitem",text:"2. They did not shrink.",page:1,index:6},
    {type:"heading",text:"Nomenclature",page:1,index:7},
    {type:"listitem",text:"ACI American Concrete Institute",page:1,index:8}];
  const rows=parsePaper("",blocks).flatMap(s=>s.rows.map(r=>r.text));
  assert.deepEqual(rows,["Working fluids may Leakage contaminates water.","The grouts flowed well.","They did not shrink."]);
});

test("structured blocks: the PDF outline names sections, keeps levels and lists empty parents",()=>{
  const blocks=[{type:"heading",text:"1. Introduction",index:0,page:0},
    {type:"paragraph",text:"Grouts seal boreholes. They also carry heat.",index:1,page:0},
    {type:"paragraph",text:"Shrinkage is a problem.",index:2,page:0},
    {type:"heading",text:"2. Materials and methods",index:3,page:1},
    {type:"heading",text:"2.1. Materials",index:4,page:1},
    {type:"paragraph",text:"Cement was used.",index:5,page:1},
    {type:"heading",text:"Figure-like heading guessed by layout",index:6,page:1},
    {type:"paragraph",text:"Sand was also used.",index:7,page:1}];
  const outline=[{title:"1. Introduction",level:1,index:0},{title:"2. Materials and methods",level:1,index:3},{title:"2.1. Materials",level:2,index:4}];
  const s=parsePaper("",blocks,false,outline);
  assert.deepEqual(s.map(x=>[x.number,x.name,x.level,x.rows.length]),[["1","Introduction",1,3],["2.1","Materials",2,2]]);
  assert.deepEqual(s.outline.map(h=>[h.name,h.section]),[["Introduction",0],["Materials and methods",null],["Materials",1]]);
  assert.deepEqual(s[0].rows.map(r=>r.para),[1,1,2]);
});

test("a word broken in a table cell does not put a hyphen in the text",()=>{
  const p=(text,more)=>({type:"paragraph",text,...more})
  const rows=parsePaper("",[p("The superplasticizer was added to the cement-based grout."),
    p("Mix superpl-asticizer w/c",{type:"table",flowClass:"auxiliary"}),
    p("Modelling of the cementbased grout used one modelling tool. The modelling worked, and model-ling is fast."),p("It was shown before. [18].")],true).flatMap(s=>s.rows)
  assert.deepEqual(rows.map(r=>r.text),["The superplasticizer was added to the cement-based grout.",
    "Modelling of the cement-based grout used one modelling tool.","The modelling worked, and modelling is fast.","It was shown before."])
  assert.equal(rows[0].was,"The superpl-asticizer was added to the cement-based grout.")
  assert.ok(!("was" in rows[3]))
})
