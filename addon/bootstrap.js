let chromeHandle, observer, section, dictionary, pluginVersion = "";
const backup = {}, sidebarScript = {}, dictation = {}, recorder = {}, epubScript = {}, localTextScript = {};
const sessions = new Map();
const filters = new Map();
const base = "chrome://typepapers/content/";

function install() {}
function uninstall() {}

function onMainWindowLoad({window}) {
  const doc = window.document;
  if (!doc.querySelector('link[href="typepapers.ftl"]')) {
    window.MozXULElement.insertFTLIfNeeded("typepapers.ftl");
  }
}

async function startup({id, version, rootURI}) {
  pluginVersion = version;
  Services.scriptloader.loadSubScript(rootURI + "content/backup.js", backup);
  Services.scriptloader.loadSubScript(rootURI + "content/epub.js", epubScript);
  Services.scriptloader.loadSubScript(rootURI + "content/local-text.js", localTextScript);
  Services.scriptloader.loadSubScript(rootURI + "content/sidebar.js", sidebarScript);
  Services.scriptloader.loadSubScript(rootURI + "content/dictation.js", dictation);
  Services.scriptloader.loadSubScript(rootURI + "content/windows-microphone.js", recorder);
  Services.scriptloader.loadSubScript(rootURI + "content/mac-microphone.js", recorder);
  const manager = Components.classes["@mozilla.org/addons/addon-manager-startup;1"]
    .getService(Components.interfaces.amIAddonManagerStartup);
  chromeHandle = manager.registerChrome(Services.io.newURI(rootURI + "manifest.json"),
    [["content", "typepapers", rootURI + "content/"]]);
  await Zotero.initializationPromise;
  for (const window of Zotero.getMainWindows()) onMainWindowLoad({window});
  observer = Zotero.Notifier.registerObserver({
    notify(event, type, ids) {
      if (type === "item") return itemsChanged(event, ids);
      if (event !== "select") return;
      for (const {win,frame,id} of sessions.values()) {
        if (frame.isConnected && win.Zotero_Tabs.selectedID !== id) frame.contentWindow.suspendPractice?.();
      }
      // Typing in the practice tab changes the numbers, so read them again on the way back.
      refreshPanels(true);
    }
  }, ["tab", "item"], "typepapers");
  registerEntryPoints(id);
  registerSidebar(id);
}

// 20px line icon drawn to match the reader's own toolbar icons.
const ICON_SVG = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M2.25 4H17.75C18.44 4 19 4.56 19 5.25V14.75C19 15.44 18.44 16 17.75 16H2.25C1.56 16 1 15.44 1 14.75V5.25C1 4.56 1.56 4 2.25 4ZM2.25 5.25V14.75H17.75V5.25H2.25Z" fill="currentColor"/><path d="M4 7H5.5V8.5H4V7ZM7 7H8.5V8.5H7V7ZM10 7H11.5V8.5H10V7ZM13 7H14.5V8.5H13V7ZM5.5 9.75H7V11.25H5.5V9.75ZM8.5 9.75H10V11.25H8.5V9.75ZM11.5 9.75H13V11.25H11.5V9.75ZM14.5 9.75H16V11.25H14.5V9.75ZM6 12.5H14V13.75H6V12.5Z" fill="currentColor"/></svg>';
const menuIDs = [];
const readerListeners = [];

// A supported document to practice from a library row or its best attachment.
const isEPUB = item => !!(item?.isEPUBAttachment?.() || (item?.isAttachment?.() && item.attachmentContentType === "application/epub+zip"));
function localTextFormat(item) {
  if(!item?.isAttachment?.() || item.deleted || item.isFileAttachment?.()===false || item.attachmentLinkMode===3)return null;
  const mime=String(item.attachmentContentType||"").toLowerCase().split(";")[0].trim();
  const name=String(item.attachmentFilename||"");
  if(["text/markdown","text/x-markdown"].includes(mime))return "markdown";
  if(["text/html","application/xhtml+xml"].includes(mime))return "html";
  if(!mime || ["text/plain","application/octet-stream"].includes(mime)){
    if(/\.(?:md|markdown|mdown)$/i.test(name))return "markdown";
    if(/\.(?:html?|xhtml)$/i.test(name))return "html";
    if(mime==="text/plain" || /\.txt$/i.test(name))return "txt";
  }
  return null;
}
const supported = item => !!(item && !item.deleted && (item.isPDFAttachment?.() || isEPUB(item) || localTextFormat(item)));
async function openSource(win,item,page,annotation){
  if(!supported(item))return;
  if(localTextFormat(item)){
    const path=await item.getFilePathAsync();
    if(!path || !await IOUtils.exists(path))throw Error("The local attachment is not downloaded");
    // Zotero's native attachment opener handles the file type and local snapshot.
    return win.ZoteroPane.viewAttachment(item.id,null,true);
  }
  return Zotero.Reader.open(item.id,annotation?{annotationID:annotation}:!isEPUB(item)&&Number.isInteger(page)?{pageIndex:page}:null);
}
async function pdfFor(item) {
  if (!item || item.deleted) return null;
  if (supported(item)) return item;
  if (!item.isRegularItem()) return null;
  let doc = await item.getBestAttachment();
  if (!supported(doc)) {
    doc = item.getAttachments().map(id => Zotero.Items.get(id)).find(a => supported(a));
  }
  return supported(doc) ? doc : null;
}

const practicable = item => !!(item && !item.deleted && (item.isRegularItem() || supported(item)));

// Open the first paper; several papers become the practice queue, in order.
async function practiceItems(win, items, showHighlights = false) {
  try {
    const pdfs = [], seen = new Set();
    for (const item of items) {
      const pdf = await pdfFor(item);
      if (!pdf || seen.has(pdf.id) || (pdfs.length && pdf.libraryID !== pdfs[0].libraryID)) continue;
      seen.add(pdf.id);
      pdfs.push(pdf);
    }
    if (!pdfs.length) {
      Zotero.alert(win, "Type Papers", "None of the selected items has a PDF, EPUB, TXT, Markdown or HTML to practice.");
      return;
    }
    if (pdfs.length > 1) {
      const prefix = "typepapers.library." + pdfs[0].libraryID + ".";
      Zotero.Prefs.set(prefix + "queue", JSON.stringify(pdfs.map(p => p.key)));
      Zotero.Prefs.set(prefix + "section", "null");
    }
    openPractice(win, pdfs[0], showHighlights);
  } catch (err) {
    Zotero.logError(err);
    Zotero.alert(win, "Type Papers", "Could not open practice. Try opening the document first.");
  }
}

function practiceReader(reader, showHighlights = false) {
  const item = Zotero.Items.get(reader.itemID);
  const win = reader._window?.Zotero_Tabs ? reader._window : Zotero.getMainWindow();
  if (supported(item)) practiceItems(win, [item], showHighlights);
  else Zotero.alert(win, "Type Papers", "Type Papers works with PDF, EPUB, TXT, Markdown and HTML attachments.");
}

function registerEntryPoints(pluginID) {
  const icon = base + "menu.svg";
  const itemMenu = Zotero.MenuManager.registerMenu({
    menuID: "typepapers-item", pluginID, target: "main/library/item",
    menus: [{
      menuType: "submenu", l10nID: "typepapers-menu", icon,
      onShowing(event, {items, setVisible}) { setVisible(!!items?.some(practicable)); },
      menus: [
        {
          menuType: "menuitem", l10nID: "typepapers-menu-practice",
          onShowing(event, {items, setL10nArgs}) {
            setL10nArgs(JSON.stringify({count: (items || []).filter(practicable).length}));
          },
          onCommand(event, {items}) {
            practiceItems(event.target.ownerDocument.defaultView, (items || []).filter(practicable));
          }
        },
        {
          menuType: "menuitem", l10nID: "typepapers-menu-highlights",
          onShowing(event, {items, setVisible}) { setVisible((items || []).filter(practicable).length === 1); },
          onCommand(event, {items}) {
            practiceItems(event.target.ownerDocument.defaultView, (items || []).filter(practicable), true);
          }
        }
      ]
    }]
  });
  const collectionMenu = Zotero.MenuManager.registerMenu({
    menuID: "typepapers-collection", pluginID, target: "main/library/collection",
    menus: [{
      menuType: "menuitem", l10nID: "typepapers-menu-collection", icon,
      onShowing(event, {collectionTreeRows, setVisible}) {
        setVisible(collectionTreeRows?.length === 1 && collectionTreeRows[0].isCollection());
      },
      onCommand(event, {collectionTreeRows}) {
        const collection = collectionTreeRows?.[0]?.ref;
        if (collection) practiceItems(event.target.ownerDocument.defaultView, collection.getChildItems().filter(practicable));
      }
    }]
  });
  for (const menuID of [itemMenu, collectionMenu]) if (menuID) menuIDs.push(menuID);

  const toolbar = event => {
    const {reader, doc, append} = event;
    if (!["pdf","epub","snapshot"].includes(reader.type) || !supported(Zotero.Items.get(reader.itemID))) return;
    const button = doc.createElement("button");
    button.className = "toolbar-button typepapers-toolbar-button";
    button.title = "Practice this paper in Type Papers";
    button.setAttribute("aria-label", button.title);
    button.innerHTML = ICON_SVG;
    button.addEventListener("click", () => practiceReader(reader));
    append(button);
  };
  const viewMenu = event => {
    const {reader, append} = event;
    if (!["pdf","epub","snapshot"].includes(reader.type) || !supported(Zotero.Items.get(reader.itemID))) return;
    append({label: "Practice This Paper", onCommand: () => practiceReader(reader)});
    append({label: "Practice Highlights", onCommand: () => practiceReader(reader, true)});
  };
  for (const [type, handler] of [["renderToolbar", toolbar], ["createViewContextMenu", viewMenu]]) {
    Zotero.Reader.registerEventListener(type, handler, pluginID);
    readerListeners.push([type, handler]);
  }
}

function unregisterEntryPoints() {
  for (const menuID of menuIDs.splice(0)) Zotero.MenuManager.unregisterMenu(menuID);
  for (const [type, handler] of readerListeners.splice(0)) Zotero.Reader.unregisterEventListener(type, handler);
  for (const reader of Zotero.Reader._readers || []) {
    reader._iframeWindow?.document.querySelectorAll(".typepapers-toolbar-button").forEach(b => b.remove());
  }
}

// The section in Zotero's right sidebar: progress, the words marked in this paper, and this week.
// One panel per place that shows the section: the library, and every open reader tab.
const panels = new Map();
let refreshTimer, noteWanted = false;

function hasPDF(item) {
  try {
    if (!practicable(item)) return false;
    return supported(item) || item.getAttachments().some(id => supported(Zotero.Items.get(id)));
  } catch { return true; } // attachments not loaded yet: paintPanel finds out
}

function registerSidebar(pluginID) {
  dictionary = sidebarScript.TypePapersSidebar.dictionary(() => new Worker(base + "dictionary-worker.js"));
  const icons = size => ({icon: base + "sidebar-" + size + "-light.svg", darkIcon: base + "sidebar-" + size + "-dark.svg"});
  section = Zotero.ItemPaneManager.registerSection({
    pluginID, paneID: "typepapers",
    header: {l10nID: "typepapers-header", ...icons(16)},
    sidenav: {l10nID: "typepapers-side", ...icons(20)},
    onItemChange({body, item, setEnabled}) { setEnabled(hasPDF(item)); shownAgain(body); },
    onToggle({body}) { shownAgain(body); },
    onDestroy({body}) { panels.delete(body); },
    onRender({doc, body, item, setSectionSummary}) {
      const panel = panels.get(body) || {};
      if (panel.item !== item) {
        // Never leave another paper's numbers on screen.
        body.replaceChildren();
        setSectionSummary("");
        Object.assign(panel, {pdf: null, remote: null, drawn: "", open: null});
      }
      Object.assign(panel, {doc, body, item, setSectionSummary});
      panels.set(body, panel);
      paintPanel(panel, true);
    }
  });
}

// Zotero keeps the drawn section while it is hidden, so catch up on what changed in the meantime.
function shownAgain(body) { if (panels.get(body)?.missed) refreshPanels(true); }

// A reader tab shows its own PDF, which may not be the parent item's best one.
async function panelPDF({body, item}) {
  const reader = Zotero.Reader.getByTabID(body.closest("item-details")?.tabID);
  return pdfFor(reader ? await Zotero.Items.getAsync(reader.itemID) : item);
}

function savedSettings() {
  try { return JSON.parse(Zotero.Prefs.get("typepapers.settings") || "{}") || {}; } catch { return {}; }
}

// readNote: also look for progress synced from another computer.
async function paintPanel(panel, readNote = false) {
  const turn = panel.turn = (panel.turn || 0) + 1;
  const stale = () => panel.turn !== turn || !panel.body.isConnected;
  const {TypePapersSidebar: view} = sidebarScript;
  panel.missed = false;
  try {
    const {doc, body} = panel, win = doc.defaultView;
    const pdf = await panelPDF(panel);
    if (stale()) return;
    panel.pdf = pdf;
    if (!pdf) return view.message(doc, body, "This item has no PDF, EPUB, TXT, Markdown or HTML to practice.");
    const settings = savedSettings();
    const journal = await openJournal(pdf.libraryID);
    const library = libraryBridge(win, pdf, journal), storage = practiceStorage(pdf);
    if (readNote && settings.syncNote !== false) panel.remote = await progressNote(win, pdf).load().catch(() => null);
    const color = settings.notebookColor || "#aaaaaa";
    const data = view.summarize({
      pdf: pdf.key, local: storage.progress(), remote: panel.remote, point: storage.point("paper"),
      marks: await library.markedWords(color, pdf.id), vocabulary: library.vocabulary(), state: library.state,
      settings, read: studyStore(pdf.libraryID).read, goals: journal.read("goals")
    });
    data.colorName = (view.HIGHLIGHT_COLORS.find(c => c[0] === color)?.[1] || "your notebook color").toLowerCase();
    if (stale()) return;
    panel.setSectionSummary(view.headline(data));
    const show = name => () => openPractice(win, pdf, false, undefined, name);
    const act = {
      practice: show(), report: show("report"), review: show("review"), notebook: show("notebook"),
      open: word => library.source(pdf.key, word.page, word.annotation),
      // Read again, because a new voice does not redraw the section.
      listen: word => view.pronounce(win, word.text, savedSettings()),
      opened: word => {
        const saved = savedSettings();
        if (saved.wordSound ?? saved.articleSound ?? true) view.pronounce(win, word.text, saved);
      },
      known: (word, done) => {
        library.rate(word.key, done ? "mastered" : "active", word.state);
        panel.drawn = "";
      }
    };
    const paint = meanings => {
      const drawn = JSON.stringify([pdf.id, data, [...meanings]]);
      if (panel.drawn === drawn && body.firstChild) return;
      panel.drawn = drawn;
      view.draw(doc, body, data, meanings, panel, act);
    };
    // The dictionary takes a moment the first time. Never keep the progress and its button waiting for it.
    const terms = data.words.filter(w => w.kind === "word").map(w => w.key);
    if (!body.firstChild) paint(dictionary.seen(terms));
    const meanings = await dictionary.lookup(terms);
    if (!stale()) paint(meanings);
  } catch (err) {
    Zotero.logError(err);
    if (!stale()) view.message(panel.doc, panel.body, "Type Papers could not read this paper's progress.");
  }
}

function refreshPanels(readNote = false) {
  clearTimeout(refreshTimer);
  noteWanted ||= readNote;
  refreshTimer = setTimeout(() => {
    const note = noteWanted;
    noteWanted = false;
    for (const [body, panel] of panels) {
      if (!body.isConnected) panels.delete(body);
      else if (body.getClientRects().length) paintPanel(panel, note);
      else panel.missed = true;
    }
  }, 200);
}

// A new grey highlight should show up at once, and so should progress that Zotero syncs from another computer:
// its note, or the PDF itself, can arrive after the paper is already on screen.
// Deleted items can no longer say what they were.
function itemsChanged(event, ids) {
  if (!panels.size) return;
  if (["delete", "trash"].includes(event)) return refreshPanels();
  if (!["add", "modify"].includes(event)) return;
  const shown = new Set([...panels.values()].flatMap(p => [p.pdf?.id, p.pdf?.parentItemID, p.item?.id]).filter(Boolean));
  let marks = false, note = false;
  for (const id of ids) {
    const item = Zotero.Items.get(id);
    if (item?.isAnnotation?.()) marks ||= shown.has(item.parentID);
    // The progress note of a PDF without a parent item stands alone.
    else if (item?.isNote?.() || item?.isAttachment?.()) note ||= !item.parentItemID || shown.has(item.parentItemID);
  }
  if (marks || note) refreshPanels(note);
}

function unregisterSidebar() {
  clearTimeout(refreshTimer);
  if (section) Zotero.ItemPaneManager.unregisterSection(section);
  section = null;
  panels.clear();
  dictionary?.stop();
}

// Keep Zotero objects in bootstrap. The practice tab receives plain text and IDs.
async function readPaper(pdf) {
  const localFormat=localTextFormat(pdf);
  if(localFormat){
    const path=await pdf.getFilePathAsync();
    if(!path || !await IOUtils.exists(path))throw Error("The local attachment is not downloaded");
    const {size}=await IOUtils.stat(path);
    if(size>20*1024*1024)throw Error("Local text document is too large");
    return localTextScript.TypePapersLocalText.readLocalText(await IOUtils.readUTF8(path),localFormat);
  }
  if (isEPUB(pdf)) {
    const path = await pdf.getFilePathAsync();
    if (!path) throw Error("EPUB is not downloaded");
    const file = Components.classes["@mozilla.org/file/local;1"].createInstance(Components.interfaces.nsIFile);
    file.initWithPath(path);
    const zip = Components.classes["@mozilla.org/libjar/zip-reader;1"].createInstance(Components.interfaces.nsIZipReader);
    zip.open(file);
    try {
      const read = name => {
        const entry = zip.getEntry(name);
        if (entry.realSize > 32 * 1024 * 1024) throw Error("EPUB component is too large");
        const stream = Components.classes["@mozilla.org/binaryinputstream;1"].createInstance(Components.interfaces.nsIBinaryInputStream);
        stream.setInputStream(zip.getInputStream(name));
        try { return new (Zotero.getMainWindow().TextDecoder)("utf-8").decode(Uint8Array.from(stream.readByteArray(entry.realSize))); }
        finally { stream.close(); }
      };
      const parser = new (Zotero.getMainWindow().DOMParser)();
      return epubScript.readEPUB(read, (text,type) => parser.parseFromString(text,type));
    } finally { zip.close(); }
  }
  try {
    const reader = await Zotero.SDT?.getReader(pdf.id, {isPriority:true});
    if (reader) {
      const catalog = await reader.getCatalog();
      const blocks = [];
      const flatten = node => node.text ?? (node.content || []).map(flatten).join("");
      for (let i=0, count=reader.getTopLevelBlockCount(); i<count; i+=128) {
        const batch = await reader.getBlocks(i, Math.min(i+127,count-1)); // end index is inclusive
        batch.forEach((block, j) => {
          const page = block.anchor?.pageRects?.[0]?.[0];
          // flowClass marks page furniture ("excluded") and captions, tables and math ("auxiliary").
          // previousPart links a paragraph to its start before a column or page break.
          const info = {type:block.type, page, label:catalog.pages?.[page]?.label, flowClass:block.flowClass,
            index:i+j, previousPart:block.previousPart?.[0]};
          if (block.type === "list") {
            for (const item of block.content || []) {
              const text = flatten(item).trim();
              if (text) blocks.push({...info, text, type:"listitem"});
            }
            return;
          }
          const text = flatten(block).trim();
          if (text) blocks.push({...info, text});
        });
      }
      if (blocks.some(b=>b.type==="paragraph")) {
        // The PDF's own bookmarks name the sections and point at their heading blocks.
        const outline = [];
        const walk = (items, level) => {
          for (const item of items || []) {
            if (item.title) outline.push({title:String(item.title), level, index:Array.isArray(item.ref) ? item.ref[0] : null});
            walk(item.children, level+1);
          }
        };
        walk(catalog.outline, 1);
        return {text:blocks.map(b=>b.text).join("\n"), blocks, outline};
      }
    }
  } catch (e) { Zotero.debug("Type Papers structured extraction unavailable: "+e); }
  const {text} = await Zotero.PDFWorker.getFullText(pdf.id,null,true);
  return {text,blocks:[],outline:[]};
}

async function readHighlights(pdf) {
  if (localTextFormat(pdf) && localTextFormat(pdf)!=="html") return [];
  await pdf.loadDataType("childItems");
  const ids = pdf.getAnnotations(false,true);
  if (!ids.length) return [];
  const items = await Zotero.Items.getAsync(ids);
  await Zotero.Items.loadDataTypes(items, ["annotation","annotationDeferred"]);
  return items.filter(a=>a.annotationType==="highlight" && a.annotationText?.trim()).map(a=>{
    let page;
    try {page=JSON.parse(a.annotationPosition).pageIndex;} catch {}
    return {key:a.key,text:a.annotationText,color:a.annotationColor||"#ffd400",
      label:a.annotationPageLabel,page,order:a.annotationSortIndex};
  }).sort((a,b)=>(a.page??0)-(b.page??0)||String(a.order).localeCompare(String(b.order)));
}

async function savePhrase(pdf, data) {
  const library=Zotero.Libraries.get(pdf.libraryID);
  const parent=pdf.parentItem;
  if (!library.editable || pdf.deleted || parent?.deleted || (parent && !parent.isEditable())) {
    throw new Error("The source item is unavailable or read-only.");
  }
  const escape=s=>Zotero.Utilities.htmlSpecialChars(String(s||""));
  const phrase=data.phrase.trim();
  if (!phrase) throw new Error("Enter a phrase first.");
  const path=library.libraryType==="group" ? "groups/"+Zotero.Groups.getGroupIDFromLibraryID(pdf.libraryID) : "library";
  const params=[];
  if(!localTextFormat(pdf) && !isEPUB(pdf) && Number.isInteger(data.page) && data.page>=0)params.push("page="+(data.page+1));
  if(data.key && /^[A-Z0-9]{8}$/.test(data.key))params.push("annotation="+data.key);
  const link=localTextFormat(pdf) ? "zotero://select/"+path+"/items/"+pdf.key : "zotero://open-"+(isEPUB(pdf)?"epub":"pdf")+"/"+path+"/items/"+pdf.key+(params.length?"?"+params.join("&"):"");
  const note=new Zotero.Item("note");
  note.libraryID=pdf.libraryID;
  if(parent)note.parentID=parent.id;
  const source=[(parent||pdf).getField("title"),data.section,data.label?"p. "+data.label:""].filter(Boolean).join(" · ");
  note.setNote("<h2>"+escape(phrase)+"</h2>"+
    (data.context && data.context!==phrase?"<blockquote><p>"+escape(data.context)+"</p></blockquote>":"")+
    (data.pattern?"<p><strong>Writing pattern</strong></p><p>"+escape(data.pattern).replace(/\n/g,"<br>")+"</p>":"")+
    '<p><a href="'+escape(link)+'">'+escape(source||"Open document")+"</a></p>");
  note.addTag(data.imitation?"Type Papers Imitation":"Type Papers");
  if(!parent) note.addRelatedItem(pdf);
  await note.saveTx({skipSelect:true});
  return note.key;
}

// Read v0.5 and later tagged notes without changing them. Only return text fields.
// One child note per PDF carries typing progress between computers through Zotero sync.
// It stores sentence fingerprints and the last position, never the sentences themselves.
const PROGRESS_TAG="Type Papers Progress";
const progressWrites=new Map();
function progressNote(win,pdf){
  const parse=note=>{
    const template=win.document.implementation.createHTMLDocument("").createElement("template");
    template.innerHTML=note.getNote();
    for(const pre of template.content.querySelectorAll("pre")){
      try{
        const data=JSON.parse(pre.textContent);
        if(data?.v===1&&data.pdf===pdf.key&&Array.isArray(data.done))return data;
      }catch{}
    }
    return null;
  };
  async function find(){
    const search=new Zotero.Search();
    search.libraryID=pdf.libraryID;
    search.addCondition("itemType","is","note");
    search.addCondition("tag","is",PROGRESS_TAG);
    const ids=await search.search();
    if(!ids.length)return null;
    const notes=await Zotero.Items.getAsync(ids);
    await Zotero.Items.loadDataTypes(notes,["note"]);
    let best=null;
    const completed=new Set(),spoken=new Set();
    for(const note of notes){
      if(note.deleted || !note.getNote().includes(pdf.key))continue;
      const data=parse(note);
      if(!data)continue;
      for(const id of data.done)completed.add(id);
      if(Array.isArray(data.spoken))for(const id of data.spoken)spoken.add(id);
      if(!best || (data.updated||0)>(best.data.updated||0) ||
         ((data.updated||0)===(best.data.updated||0) && note.key<best.note.key))best={note,data};
    }
    if(!best)return null;
    // Keep the newest position and recover completions from other copies.
    best.storedCount=best.data.done.length;
    best.data.done=[...completed];
    best.storedSpoken=best.data.spoken?.length||0;
    best.data.spoken=[...spoken];
    return best;
  }
  const escape=s=>Zotero.Utilities.htmlSpecialChars(String(s??""));
  async function write(incoming){
      const library=Zotero.Libraries.get(pdf.libraryID);
      const parent=pdf.parentItem;
      if(!library.editable||pdf.deleted||(parent&&(parent.deleted||!parent.isEditable())))return false;
      const found=await find();
      const old=found?.data;
      const done=[...new Set([...(old?.done||[]),...(incoming.done||[])])];
      const speech=new Set([...(old?.spoken||[]),...(incoming.spoken||[])]);
      const newer=old && old.updated>incoming.updated;
      const position=(newer && old.position)||incoming.position||old?.position||null;
      const sentences=(newer && old.sentences)||incoming.sentences||old?.sentences||0;
      const ids=new Set(done);
      const typed=incoming.sentenceIDs && !newer
        ? incoming.sentenceIDs.filter(id=>ids.has(id)).length
        : Math.min(sentences,Math.max(old?.typed||0,incoming.typed||0,done.length));
      const spokenCount=incoming.sentenceIDs && !newer
        ? incoming.sentenceIDs.filter(id=>speech.has(id)).length
        : Math.min(sentences,Math.max(old?.spokenCount||0,speech.size));
      if(old && found.storedSpoken===speech.size && (old.spokenCount||0)===spokenCount && found.storedCount===done.length && old.typed===typed && old.sentences===sentences &&
         JSON.stringify(old.position)===JSON.stringify(position))return false;
      const data={v:1,pdf:pdf.key,updated:Math.max(incoming.updated||0,old?.updated||0)||Date.now(),
        sentences,typed,position,done,spoken:[...speech],spokenCount};
      const title=(parent||pdf).getField("title")||pdf.attachmentFilename||pdf.key;
      const percent=sentences?Math.floor(100*typed/sentences):0;
      const path=library.libraryType==="group" ? "groups/"+Zotero.Groups.getGroupIDFromLibraryID(pdf.libraryID) : "library";
      const action=localTextFormat(pdf)?"select":isEPUB(pdf)?"open-epub":"open-pdf";
      const link="zotero://"+action+"/"+path+"/items/"+pdf.key;
      const summary=spokenCount ? percent+"% typed · "+Math.floor(100*spokenCount/sentences)+"% spoken" : percent+"%";
      const html="<h2>Type Papers · "+summary+" · "+escape(title)+"</h2>"+
        "<p><strong>"+typed+" of "+sentences+" typed"+(spokenCount?" · "+spokenCount+" of "+sentences+" spoken":"")+"</strong> · Last practiced "+escape(new Date(data.updated).toLocaleString())+"</p>"+
        '<p><a href="'+escape(link)+'">'+escape(pdf.attachmentFilename||"Open attachment")+"</a></p>"+
        "<p><em>Sync data · Please leave unchanged</em></p>"+
        "<pre>"+escape(JSON.stringify(data))+"</pre>";
      let note=found?.note;
      if(!note){
        note=new Zotero.Item("note");
        note.libraryID=pdf.libraryID;
        if(parent)note.parentID=parent.id;
        note.addTag(PROGRESS_TAG);
        if(!parent)note.addRelatedItem(pdf);
      }
      note.setNote(html);
      await note.saveTx({skipSelect:true,skipNotifier:false});
      return true;
  }
  return {
    load:async()=>(await find())?.data||null,
    async save(incoming){
      // Serialize lookup and creation across practice tabs for this attachment.
      const key=pdf.libraryID+":"+pdf.key;
      const previous=progressWrites.get(key)||Promise.resolve();
      const pending=previous.catch(()=>{}).then(()=>write(incoming));
      progressWrites.set(key,pending);
      try{return await pending;}
      finally{if(progressWrites.get(key)===pending)progressWrites.delete(key);}
    }
  };
}

async function studyNotes(win,libraryID){
  const search=new Zotero.Search();
  search.libraryID=libraryID;
  search.addCondition("itemType","is","note");
  search.addCondition("tag","is","Type Papers");
  const ids=await search.search();
  if(!ids.length)return [];
  const notes=await Zotero.Items.getAsync(ids);
  await Zotero.Items.loadDataTypes(notes,["note"]);
  const result=[];
  for(const note of notes){
    if(note.deleted || note.parentItem?.deleted)continue;
    const html=note.getNote();
    if(!/zotero:\/\/(?:open-(?:pdf|epub)|select)\//.test(html))continue;
    // Template contents stay inert, including images embedded by the note editor.
    const template=win.document.implementation.createHTMLDocument("").createElement("template");
    template.innerHTML=html;
    const doc=template.content;
    const phrase=doc.querySelector("h2")?.textContent.trim();
    const link=Array.from(doc.querySelectorAll("a")).at(-1);
    if(!phrase || !link)continue;
    const heading=Array.from(doc.querySelectorAll("p")).find(el=>el.textContent.trim()==="Writing pattern");
    result.push({key:note.key,phrase,context:doc.querySelector("blockquote")?.textContent.trim()||phrase,
      pattern:heading?.nextElementSibling?.textContent.trim()||"",source:link.textContent.trim()});
  }
  return result;
}

// Only numeric practice counters and scheduling data live in local preferences.
function studyStore(libraryID) {
  const prefix="typepapers.study."+libraryID+".";
  function pref(name){
    if(!/^(day\.\d{4}-\d{2}-\d{2}|card\.[A-Z0-9]{8})$/.test(name))throw new Error("Invalid study key");
    return prefix+name;
  }
  function read(name){return JSON.parse(Zotero.Prefs.get(pref(name))||"{}");}
  function write(name,value){Zotero.Prefs.set(pref(name),JSON.stringify(value));}
  return {
    read,
    count(date,values){
      const name="day."+date;
      const data=read(name);
      for(const k of ["sentences","attempts","hits","ms","cloze","correct","reviews","imitation","readings","cards","cardCloze","newWords","recalled","recallTried","heard","heardTried"]){
        if(Number.isFinite(values[k]))data[k]=(data[k]||0)+values[k];
      }
      write(name,data);
    },
    rate(key,previous,next){
      const name="card."+key;
      if((read(name).reviews||0)!==previous)return false;
      write(name,{days:next.days,due:next.due,reviews:next.reviews,...(next.streak!=null?{streak:next.streak}:{}),...(next.fsrs?{fsrs:next.fsrs}:{})});
      return true;
    }
  };
}

function practiceStorage(pdf){
  const prefix="typepapers.practice."+pdf.libraryID+"."+pdf.key+".";
  function read(name, fallback=null){
    try{return JSON.parse(Zotero.Prefs.get(prefix+name)||"null")??fallback;}
    catch{return fallback;}
  }
  function write(name,value){Zotero.Prefs.set(prefix+name,JSON.stringify(value));}
  return {
    load:()=>read("latest"),
    progress:()=>read("progress"),
    saveProgress:value=>write("progress",value),
    point:id=>read("point."+id),
    persist:(id,point)=>{
      write("point."+id,point);
      if(read("latest")!==id)write("latest",id);
    },
    mistakes:()=>{
      const items=[];
      for(let i=0;i<read("count",0);i++)items.push(...read("words."+i,[]));
      return items;
    },
    saveWords:items=>{
      const count=Math.ceil(items.length/100);
      for(let i=0;i<count;i++)write("words."+i,items.slice(100*i,100*i+100));
      for(let i=count;i<read("count",0);i++)Zotero.Prefs.clear(prefix+"words."+i);
      write("count",count);
    }
  };
}

// TypeWords book/list navigation adapted to Zotero library IDs and attachment keys.
// Atomic profile-local storage, isolated per Zotero library.
const journals=new Map();
async function openJournal(id){
  if(journals.has(id))return journals.get(id);
  const load=(async()=>{
    const path=PathUtils.join(PathUtils.profileDir,"typepapers-"+id+".json");
    let data={version:1,entries:{},history:{},goals:{minutes:15,cards:10,imitation:1},sessions:{},drafts:{}},broken=false;
    try{
      if(await IOUtils.exists(path)){
        const saved=JSON.parse(await IOUtils.readUTF8(path));
        if(saved.version!==1||!saved.entries||!saved.sessions||!saved.history)throw Error("Unsupported learning data");
        Object.assign(data,saved);
      }
    }catch(e){Zotero.logError(e);broken=true}
    let writing=Promise.resolve(),pending=false,failed=broken;
    function flush(){
      pending=true;
      writing=writing.then(async()=>{
        if(!pending)return;
        pending=false;
        await IOUtils.writeUTF8(path,JSON.stringify(data),{tmpPath:path+".tmp",backupFile:path+".bak"});
        failed=false;
      }).catch(e=>{failed=true;Zotero.logError(e)});
    }
    const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
    return {
      error:()=>failed,
      read:(group,key)=>clone(key==null?data[group]:data[group]?.[key]),
      put:(group,key,value)=>{
        if(broken||!["entries","history","goals","sessions","drafts"].includes(group)||["__proto__","constructor","prototype"].includes(key))return false;
        if(value==null)delete data[group][key];else data[group][key]=clone(value);
        flush();
        return true;
      },
      drain:()=>writing,
      snapshot:()=>clone(data),
      replace:next=>{
        data=clone(next);
        broken=false;
        flush();
        return writing;
      }
    };
  })();
  journals.set(id,load);
  return load;
}

function libraryBridge(win,pdf,journal){
  const libraryID=pdf.libraryID;
  const prefix="typepapers.library."+libraryID+".";
  const read=(name,fallback)=>{try{return JSON.parse(Zotero.Prefs.get(prefix+name)||"null")??fallback}catch{return fallback}};
  const write=(name,data)=>Zotero.Prefs.set(prefix+name,JSON.stringify(data));
  const find=key=>Zotero.Items.getByLibraryAndKey(libraryID,key);
  const title=item=>(item.parentItem||item).getField("title")||item.attachmentFilename;
  const history="history."+pdf.key;
  const past=()=>journal?.read("history",pdf.key)??read(history,[]);
  return {
    key:pdf.key,
    journal,history:past,
    report:data=>{
      const records=[data,...past().filter(r=>r.id!==data.id)];
      if(!journal?.put("history",pdf.key,records))write(history,records.slice(0,50));
    },
    metadata:key=>{
      const doc=find(key);
      if(!doc||doc.deleted)return null;
      const parent=doc.parentItem;
      return {pdf:key,title:title(doc),author:parent?.getField("firstCreator")||"",year:parent?.getField("date")?.match(/\d{4}/)?.[0]||"",journal:parent?.getField("publicationTitle")||""};
    },
    saveWriting:(key,data)=>savePhrase(find(key),{...data,imitation:true}),
    state:word=>read("word."+encodeURIComponent(word),null),
    // extra holds other fields of the shared record, such as saved (added to the notebook by hand).
    rate:(word,status,state,extra)=>{const key="word."+encodeURIComponent(word);write(key,{...read(key,{}),...extra,status,state})},
    vocabulary:()=>{
      const root="extensions.zotero.typepapers.practice."+libraryID+".";
      const groups=[];
      for(const name of Services.prefs.getChildList(root)){
        if(!name.endsWith(".count"))continue;
        const key=name.slice(root.length).split(".")[0];
        const item=find(key);
        if(item&&!item.deleted)groups.push({key,title:title(item),words:practiceStorage(item).mistakes()});
      }
      return groups;
    },
    source:(key,page,annotation)=>{const item=find(key);if(item)return openSource(win,item,page,annotation)},
    // Word notebook: every highlight of one color across this library (grey by default), or in one PDF.
    markedWords:async(color,pdfID)=>{
      const types=[Zotero.Annotations.ANNOTATION_TYPE_HIGHLIGHT??1,Zotero.Annotations.ANNOTATION_TYPE_UNDERLINE??5];
      const ids=await Zotero.DB.columnQueryAsync("SELECT itemID FROM itemAnnotations JOIN items USING (itemID) WHERE libraryID=? AND type IN (?,?) AND LOWER(color)=?"+(pdfID?" AND parentItemID=?":""),
        [libraryID,...types,String(color||"#aaaaaa").toLowerCase(),...(pdfID?[pdfID]:[])]);
      if(!ids?.length)return [];
      const items=await Zotero.Items.getAsync(ids);
      await Zotero.Items.loadDataTypes(items,["annotation","annotationDeferred"]);
      return items.flatMap(a=>{
        const doc=a.parentItem;
        if(a.deleted||!doc||doc.deleted||!a.annotationText?.trim())return [];
        let page;
        try{page=JSON.parse(a.annotationPosition).pageIndex}catch{}
        return [{key:a.key,text:a.annotationText,comment:a.annotationComment||"",color:a.annotationColor,page,label:a.annotationPageLabel,
          pdf:doc.key,title:title(doc),added:Date.parse(a.dateAdded.replace(" ","T")+"Z")||0}];
      });
    },
    example:async key=>{const item=find(key);if(item)return readPaper(item)},
    copyList:csv=>Components.classes["@mozilla.org/widget/clipboardhelper;1"].getService(Components.interfaces.nsIClipboardHelper).copyString("word,errors,papers,status\n"+csv),
    grammar:()=>Zotero.launchURL("https://enpuz.com/"),
    collections:()=>Zotero.Collections.getByLibrary(libraryID,true).filter(c=>!c.deleted).map(c=>({id:c.id,name:c.name})),
    section:()=>read("section",null),
    queue:()=>read("queue",[]),
    list:async id=>{
      const collection=id?Zotero.Collections.get(Number(id)):null;
      const items=collection?collection.getChildItems():win.ZoteroPane.getSelectedItems();
      const result=new Map();
      for(const item of items){
        if(item.libraryID!==libraryID||item.deleted)continue;
        let doc=item.isRegularItem()?await item.getBestAttachment():item;
        if(item.isRegularItem()&&!supported(doc)){
          doc=item.getAttachments().map(id=>Zotero.Items.get(id)).find(a=>supported(a));
        }
        if(supported(doc))result.set(doc.key,{key:doc.key,title:title(doc)});
      }
      return [...result.values()];
    },
    open:(keys,key,section)=>{
      const item=find(key);
      if(!item||item.deleted)throw Error("Missing paper");
      write("queue",keys);
      write("section",section==="Paper"?null:section);
      openPractice(win,item,false,section);
    },
    describe:keys=>keys.flatMap(key=>{
      const item=find(key);
      if(!item||item.deleted)return [];
      const point=practiceStorage(item).point("paper");
      return [{key,title:title(item),completed:point?.run?.finished.length||0,total:point?.total||0}];
    })
  }
}


// panel: open the "report", the "notebook" for this paper, or a "review" of its due words.
function openPractice(win, pdf, showHighlights=false, sectionName, panel) {
  const tabs = win.Zotero_Tabs;
  // Zotero 10 cannot restore a custom tab without a built-in restore hook.
  if (!filters.has(tabs)) {
    const original = tabs.getState;
    const filtered = function (...args) {
      return original.apply(this, args).filter(tab => tab.type !== "typepapers");
    };
    tabs.getState = filtered;
    filters.set(tabs, {original, filtered});
  }
  const key = "typepapers.position." + pdf.libraryID + "." + pdf.key;
  const old = sessions.get(key);
  if (old && old.win === win && old.frame.isConnected) {
    tabs.select(old.id);
    old.frame.contentWindow.focus();
    if(sectionName){if(old.ready)old.frame.contentWindow.pickSection(sectionName);else old.sectionName=sectionName;}
    if(panel){if(old.ready)old.frame.contentWindow.openPanel(panel);else old.panel=panel;}
    if(showHighlights){
      if(old.ready)old.frame.contentWindow.chooseSource("highlights");
      else old.highlights=true;
    }
    return;
  }
  const title = (pdf.parentItem || pdf).getField("title") || pdf.attachmentFilename;
  const {id, container} = tabs.add({
    type: "typepapers", title: "Type Papers · " + title, data: {icon:"document"}, select:true,
    onClose() { if (!session.discard) frame.contentWindow?.suspendPractice?.(); if (sessions.get(key)?.id === id) sessions.delete(key); }
  });
  const frame = win.document.createElementNS("http://www.w3.org/1999/xhtml", "iframe");
  const session = {win,id,frame,sectionName,panel,highlights:showHighlights,ready:false};
  sessions.set(key,session);
  frame.style.cssText = "display:block;flex:1;width:100%;height:100%;border:0;min-height:0";
  frame.addEventListener("typepapers-ready", async () => {
    const ui = frame.contentWindow;
    try {
      ui.setTitle(title);
      ui.configure(Zotero.Prefs.get("typepapers.settings"), value => Zotero.Prefs.set("typepapers.settings", value));
      ui.connectPaper({
        highlights:()=>readHighlights(pdf),
        study:studyStore(pdf.libraryID),
        storage:practiceStorage(pdf),progress:progressNote(win,pdf),library:libraryBridge(win,pdf,await openJournal(pdf.libraryID)),
        copy:text=>Components.classes["@mozilla.org/widget/clipboardhelper;1"]
          .getService(Components.interfaces.nsIClipboardHelper).copyString(text),
        openPDF:(page,key)=>openSource(win,pdf,page,key),
        notes:()=>studyNotes(win,pdf.libraryID),
        savePhrase:data=>savePhrase(pdf,data),
        writable:Zotero.Libraries.get(pdf.libraryID).editable,
        child:!!pdf.parentItem,
        shared:Zotero.Libraries.get(pdf.libraryID).libraryType==="group",
        dictate:()=>systemDictation(win).catch(err=>{Zotero.logError(err);return false}),
        dictating:()=>systemDictation(win,"dictationActive"),
        stopDictation:()=>systemDictation(win,"stopDictation"),
        microphone:{access:microphoneAccess,open:Zotero.isWin?(...events)=>openWindowsMicrophone(win,...events):Zotero.isMac?(...events)=>openMacMicrophone(win,...events):null,
          settings:()=>Zotero.launchURL(Zotero.isMac?"x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone":"ms-settings:privacy-microphone")},
        backup:{save:()=>exportBackup(win),restore:()=>restoreBackup(win)},
        about:{version:pluginVersion,open:url=>{if(/^https:\/\//.test(url))Zotero.launchURL(url)}}
      });
      const {text,blocks,outline} = await readPaper(pdf);
      if (!frame.isConnected) return;
      await ui.startPractice(text, Zotero.Prefs.get(key) || 0,
        index => Zotero.Prefs.set(key, index), blocks, outline);
    } catch (err) {
      Zotero.logError(err);
      if (frame.isConnected) ui.showError("Could not read the document. Check that it is downloaded locally, readable and not protected by DRM.");
    } finally {
      session.ready=true;
      if(session.sectionName && frame.isConnected)ui.pickSection(session.sectionName);
      if(session.highlights && frame.isConnected)ui.chooseSource("highlights");
      if(session.panel && frame.isConnected)ui.openPanel(session.panel);
    }
  }, {once:true});
  frame.src = base + "practice.html";
  container.appendChild(frame);
}

// The microphone for Speak on Windows and Mac. See content/windows-microphone.js and mac-microphone.js.
const microphones=new Set();
function openWindowsMicrophone(win,onSound,onEnd){
  const {ctypes}=ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
  const microphone=recorder.openMicrophone({ctypes,onSound,onEnd,
    setInterval:win.setInterval.bind(win),clearInterval:win.clearInterval.bind(win)});
  const close=()=>{microphones.delete(close);microphone.close()};
  microphones.add(close);
  return {rate:microphone.rate,close};
}
async function openMacMicrophone(win,onSound,onEnd,onAsk){
  const {Subprocess}=ChromeUtils.importESModule("resource://gre/modules/Subprocess.sys.mjs");
  const run=async(command,args)=>{
    const program=await Subprocess.call({command,arguments:args,stderr:"stdout"});
    const said=await program.stdout.readString(),{exitCode}=await program.wait();
    if(exitCode)throw new Error(command+" "+exitCode+" "+said);
  };
  const source=await (await win.fetch(base+"mac-recorder.js")).text();
  const microphone=await recorder.openMacMicrophone({IOUtils,PathUtils,run,source,onSound,onEnd,onAsk,
    home:PathUtils.join(PathUtils.profileDir,"typepapers-microphone"),setTimeout:win.setTimeout.bind(win)});
  const close=()=>{microphones.delete(close);microphone.close()};
  microphones.add(close);
  return {rate:microphone.rate,close};
}

// What the privacy settings of Windows say about the microphone: "off", "desktop-off", "on", or "" if unknown.
function microphoneAccess(){
  if(!Zotero.isWin)return "";
  const read=(root,path)=>{
    const key=Components.classes["@mozilla.org/windows-registry-key;1"].createInstance(Components.interfaces.nsIWindowsRegKey);
    try{key.open(root,path,key.ACCESS_READ);return key.readStringValue("Value")}
    catch(err){return ""}
    finally{key.close()}
  };
  const {ROOT_KEY_LOCAL_MACHINE:machine,ROOT_KEY_CURRENT_USER:user}=Components.interfaces.nsIWindowsRegKey;
  const path="Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone";
  const all=[read(machine,path),read(user,path)],desktop=read(user,path+"\\NonPackaged");
  return all.includes("Deny")?"off":desktop==="Deny"?"desktop-off":all[1]==="Allow"?"on":"";
}

function systemDictation(win,what="startDictation"){
  const {ctypes}=ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
  return dictation[what]({ctypes,focused:()=>!!Services.focus.activeWindow,platform:Zotero.isWin?"win":Zotero.isMac?"mac":"",
    wait:ms=>new Promise(done=>win.setTimeout(done,ms))});
}

// Backups hold every Type Papers preference and each library's learning journal.
const journalPath=id=>PathUtils.join(PathUtils.profileDir,"typepapers-"+id+".json");
async function journalIDs(){
  const ids=new Set();
  for(const path of await IOUtils.getChildren(PathUtils.profileDir)){
    const m=PathUtils.filename(path).match(/^typepapers-(\d+)\.json$/);
    if(m)ids.add(m[1]);
  }
  for(const id of journals.keys())ids.add(String(id));
  return [...ids];
}
function readPrefs(){
  const prefs={},branch=Services.prefs;
  for(const name of branch.getChildList(backup.PREF_ROOT)){
    const type=branch.getPrefType(name);
    if(type===branch.PREF_STRING)prefs[name]=branch.getStringPref(name);
    else if(type===branch.PREF_INT)prefs[name]=branch.getIntPref(name);
    else if(type===branch.PREF_BOOL)prefs[name]=branch.getBoolPref(name);
  }
  return prefs;
}
async function collectBackup(){
  for(const journal of journals.values())await (await journal).drain();
  const data={};
  for(const id of await journalIDs()){
    try{
      const path=journalPath(id);
      if(journals.has(Number(id)))data[id]=(await journals.get(Number(id))).snapshot();
      else if(await IOUtils.exists(path))data[id]=JSON.parse(await IOUtils.readUTF8(path));
    }catch(e){Zotero.logError(e)}
  }
  return backup.buildBackup({prefs:readPrefs(),journals:data,pluginVersion});
}
async function pickFile(win,save){
  const {FilePicker}=ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
  const fp=new FilePicker();
  fp.init(win,save?"Export Type Papers backup":"Restore Type Papers backup",save?fp.modeSave:fp.modeOpen);
  fp.appendFilter("JSON","*.json");
  if(save)fp.defaultString=backup.backupFileName();
  const rv=await fp.show();
  return rv===fp.returnOK||rv===fp.returnReplace?fp.file:null;
}
async function exportBackup(win){
  const path=await pickFile(win,true);
  if(!path)return {cancelled:true};
  for(const {frame} of sessions.values())frame.contentWindow?.suspendPractice?.();
  const data=await collectBackup();
  await IOUtils.writeUTF8(path,JSON.stringify(data,null,1),{tmpPath:path+".tmp"});
  return {path,...backup.summarize(data)};
}
async function restoreBackup(win){
  const path=await pickFile(win,false);
  if(!path)return {cancelled:true};
  const incoming=backup.parseBackup(await IOUtils.readUTF8(path));
  const count=backup.summarize(incoming);
  const when=incoming.created?" from "+new Date(incoming.created).toLocaleString():"";
  if(!Services.prompt.confirm(win,"Restore Type Papers backup",
    "Replace all Type Papers data on this computer with the backup"+when+"?\n\n"+
    count.papers+" papers, "+count.libraries+" libraries, "+count.settings+" saved settings.\n\n"+
    "Open Type Papers tabs will close. A copy of your current data is saved in the Zotero profile first."))return {cancelled:true};
  // Keep a copy of the current data before anything changes.
  const safety=PathUtils.join(PathUtils.profileDir,"typepapers-before-restore-"+Date.now()+".json");
  await IOUtils.writeUTF8(safety,JSON.stringify(await collectBackup()),{tmpPath:safety+".tmp"});
  // Close practice tabs without saving their in-memory state over the restored data.
  for(const session of sessions.values()){
    session.discard=true;
    if(!session.win.closed)session.win.Zotero_Tabs.close(session.id);
  }
  sessions.clear();
  for(const name of Services.prefs.getChildList(backup.PREF_ROOT))Services.prefs.clearUserPref(name);
  for(const [name,value] of Object.entries(incoming.prefs)){
    if(typeof value==="boolean")Services.prefs.setBoolPref(name,value);
    else if(Number.isInteger(value)&&Math.abs(value)<2**31)Services.prefs.setIntPref(name,value);
    else Services.prefs.setStringPref(name,String(value));
  }
  const ids=new Set([...await journalIDs(),...Object.keys(incoming.journals)]);
  for(const id of ids){
    const next=incoming.journals[id]||backup.emptyJournal();
    if(journals.has(Number(id)))await (await journals.get(Number(id))).replace(next);
    else await IOUtils.writeUTF8(journalPath(id),JSON.stringify(next),{tmpPath:journalPath(id)+".tmp",backupFile:journalPath(id)+".bak"});
  }
  Services.prompt.alert(win,"Type Papers backup restored","Restored "+count.papers+" papers. Open a paper again to continue practicing.\n\nYour previous data was saved to:\n"+safety);
  return {path,safety,...count};
}

async function shutdown(data, reason) {
  if (reason === APP_SHUTDOWN) {
    for(const {frame} of sessions.values())frame.contentWindow?.suspendPractice?.();
    await Promise.all([...journals.values()].map(async j=>(await j).drain()));
    return;
  }
  if (observer) Zotero.Notifier.unregisterObserver(observer);
  unregisterEntryPoints();
  unregisterSidebar();
  for(const close of microphones)close();
  for (const {win, id} of sessions.values()) {
    if (!win.closed) win.Zotero_Tabs.close(id);
  }
  sessions.clear();
  await Promise.all([...journals.values()].map(async j=>(await j).drain()));
  for (const [tabs, {original, filtered}] of filters) {
    if (tabs.getState === filtered) tabs.getState = original;
  }
  filters.clear();
  chromeHandle?.destruct();
}











