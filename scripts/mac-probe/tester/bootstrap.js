function install(){} function uninstall(){} function shutdown(){}
function startup(){run()}
async function run(){
 const F="/tmp/tp/run/"; let log=[]
 const say=async(...a)=>{log.push(a.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" "));await IOUtils.writeUTF8(F+"log.txt",log.join("\n")+"\n")}
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const shot=async n=>{await wait(700);await IOUtils.writeUTF8(F+"want",n);for(let i=0;i<60&&await IOUtils.exists(F+"want");i++)await wait(200)}
 const conslog=[];{}
 try{const st=Cc["@mozilla.org/consoleAPI-storage;1"].getService(Ci.nsIConsoleAPIStorage);st.addLogEventListener(m=>{const a=m.wrappedJSObject||m;conslog.push(a.level+" "+[...(a.arguments||[])].map(String).join(" "))},Services.scriptSecurityManager.getSystemPrincipal())}catch(e){conslog.push("no listener "+e)}
 try{
  await Zotero.initializationPromise; await Zotero.uiReadyPromise; await wait(3000)
  const win=Zotero.getMainWindow(),ZP=win.ZoteroPane; await say("version",Zotero.version);for(const w of Services.wm.getEnumerator(null))if(w!==win&&!/zoteroPane|hiddenWindow/.test(w.location.href))w.close();win.moveTo(0,0);win.resizeTo(1500,950);win.document.querySelector("#post-upgrade-container")?.remove()
  const {AddonManager}=ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs")
  const ad=await AddonManager.getAddonByID("typepapers@typepapers.local"); await say("plugin",ad&&{v:ad.version,active:ad.isActive,app:ad.isCompatible,dis:ad.appDisabled})
  const it=new Zotero.Item("journalArticle"); it.setField("title","Street trees and heat"); await it.saveTx()
  const pdf=await Zotero.Attachments.importFromFile({file:"/tmp/tp/paper.pdf",parentItemID:it.id})
  const T=win.Zotero_Tabs,until=async(f,ms=15000)=>{for(let t=0;t<ms;t+=100){try{const v=f();if(v)return v}catch{}await wait(100)}throw Error("timed out")}
  const step=async(name,f)=>{try{await say(name+":",await f()??"ok")}catch(e){await say("FAIL "+name,String(e))}}
  await ZP.selectItem(it.id);await wait(1500)
  const D=win.document
  const menu=async(id,pick)=>{const m=D.getElementById(id);const ev={target:m,preventDefault(){},stopPropagation(){},screenX:300,screenY:300}
    await (id==="zotero-itemmenu"?ZP.onItemsContextMenuOpen(ev,300,300):ZP.onCollectionsContextMenuOpen(ev,300,300,ZP.collectionsView.selection.focused))
    let all=()=>[...m.querySelectorAll("menuitem,menu")].filter(x=>/^typepapers/.test(x.dataset.l10nId||"")&&!x.hidden)
    await until(()=>all().length&&all().every(x=>x.label||x.getAttribute("label")),4000).catch(()=>{});const sub=all().find(x=>x.localName==="menu");if(sub){sub.menupopup.openPopup(sub,"end_before");await wait(700)}
    const out=all().map(x=>x.label||x.getAttribute("label")),item=all().find(x=>x.localName==="menuitem"&&pick.test(x.label||x.getAttribute("label")));if(!item){m.hidePopup();throw Error("no item: "+JSON.stringify(out))}item.doCommand();m.hidePopup();await wait(300);return out}
  const start=()=>[...D.querySelectorAll("#zotero-item-pane button, #zotero-item-pane toolbarbutton")].find(b=>/^(Start|Continue)/.test(b.textContent.trim())&&b.closest('.tp-side,[data-pane*="typepapers"]'))
  await step("start",async()=>{const b=await until(start,20000);b.scrollIntoView();b.click();return b.textContent.trim()})
  const frame=()=>[...win.document.querySelectorAll("iframe,browser")].find(f=>/typepapers/.test(f.src||f.getAttribute("src"))&&f.closest("#"+T.selectedID))
  await until(()=>frame().contentDocument.querySelector("#target .caret"));const w=frame().contentWindow,d=w.document
  win.focus();frame().focus();w.focus()
  const line=()=>d.querySelector("#target .ln").dataset.n,cnt=()=>d.querySelector(".speak-count").innerText.replace(/\s+/g,""),red=()=>[...d.querySelectorAll("#target .input-missed")].map(e=>e.innerText)


  const field=()=>d.getElementById("speak-input"),live=()=>d.querySelector("#speak.live")
  const show=()=>[line(),cnt(),field()?.value,red().join(" "),live()?"live":d.querySelector(".ear-setup")?.innerText||field()?.placeholder].join(" | ")

  const t0=Date.now(),ev=[]
  for(const t of ["beforeinput","input","compositionstart","compositionupdate","compositionend","focus","blur"])w.addEventListener(t,e=>{if(e.target.id==="speak-input"||e.target===w)ev.push(((Date.now()-t0)/1000).toFixed(1)+" "+t+" "+(e.target.id||"window")+" "+(e.data??""))},true)
  const mic=async()=>{d.getElementById("speak").click();await wait(2500)},state=n=>step(n,()=>[!!field(),field()?.value,field()?.placeholder,d.activeElement.id,ev.splice(0)])


  const {ctypes}=ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs"),own={}
  Services.scriptloader.loadSubScript(ad.getResourceURI("content/dictation.js").spec,own)
  const active=()=>{try{return own.dictationActive({ctypes,platform:"mac"})}catch(e){return String(e)}}
  let was;const T0=Date.now(),timer=win.setInterval(()=>{const a=active()+" button:"+(d.querySelector("#speak").className);if(a!==was){was=a;say("   "+((Date.now()-T0)/1000).toFixed(1),"state",a)}},100)
  const at=n=>say(((Date.now()-T0)/1000).toFixed(1)+" "+(Date.now()/1000%1000).toFixed(1),n,!!field(),field()?.value,ev.splice(0))
  const click=async(n,ms)=>{d.getElementById("speak").click();await at(n);await wait(ms)}


  await click("on",3500);await shot("asked");await IOUtils.writeUTF8(F+"ok","1");await wait(6000);await at("after OK");await shot("answered")
  await IOUtils.writeUTF8(F+"away","1");await wait(4500);await at("away and back")
  if(d.querySelector("#speak").className.includes("selected"))await click("off",1500)
  else {await click("restart",2500);await click("off",1500)}
  for(let n=1;n<3;n++){await click("ROUND "+n,n%2?2500:4000);await click("off",n%2?300:2000)}
  await click("on",2500);d.getElementById("listen-options").click();await wait(300);await shot("gear")
  d.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));await at("after gear")
  // Repeat: the voice reads, dictation is off meanwhile, then it listens
  const spk=()=>w.speechSynthesis?.speaking
  const cue=()=>[line(),"voice:"+spk(),"dictation:"+active(),field()?.placeholder,field()?.value,d.querySelector(".hint")?.innerText]
  const said=t=>{const e=field();e.value=t;e.dispatchEvent(new w.InputEvent("input",{bubbles:true}))}
  await say("voices",w.speechSynthesis?.getVoices().length)
  d.querySelector(".speak-repeat .switch").click()
  for(let n=0;n<4;n++){
    const b=Date.now(),t=()=>((Date.now()-b)/1000).toFixed(1);await wait(900);await say("REPEAT",n,t(),cue());if(n==1)await shot("listening")
    await until(()=>/Repeat the/.test(field().placeholder)&&active()===true,40000).catch(()=>{});await say("  your turn",t(),cue(),ev.splice(0).slice(-4));if(n==1)await shot("yourturn")
    said(d.querySelector("#target").innerText.replace(/^\s*\d+/,"").replace(/\s+/g," ").split(" ").slice(0,-1).join(" ")+" wrong");await wait(300);await say("  said",t(),cue());await wait(1300)
  }
  await click("off",1500);win.clearInterval(timer)
 }catch(e){await say("ERROR",String(e),e.stack||"")}
 try{await IOUtils.writeUTF8(F+"errors.txt",Zotero.getErrors(true).join("\n---\n"))}catch{}
 await IOUtils.writeUTF8(F+"done","1")
}
