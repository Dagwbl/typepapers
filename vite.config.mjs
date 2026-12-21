import vue from '@vitejs/plugin-vue'
// Put all CSS inside practice.js, so Zotero can never pair new code with a stale cached stylesheet.
const inlineCss={name:'inline-css',apply:'build',enforce:'post',generateBundle(_,bundle){
  const css=Object.keys(bundle).filter(k=>k.endsWith('.css'))
  const js=Object.values(bundle).find(c=>c.type==='chunk'&&c.isEntry)
  if(!css.length||!js)return
  const text=css.map(k=>bundle[k].source).join('\n')
  for(const k of css)delete bundle[k]
  js.code=`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(text)};document.head.append(s)})();\n`+js.code
}}
export default {
  plugins:[vue({template:{transformAssetUrls:false}}),inlineCss],
  define:{'process.env.NODE_ENV':'"production"'},
  build:{outDir:'addon/content',emptyOutDir:false,
    lib:{entry:'src/main.js',formats:['iife'],name:'TypePapers',fileName:()=> 'practice.js'}}
}
