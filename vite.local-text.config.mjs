// Inert local-text parsers are bundled as a bootstrap script, not a browser page.
export default {
  build:{outDir:'addon/content',emptyOutDir:false,copyPublicDir:false,
    lib:{entry:'src/local-text.mjs',formats:['iife'],name:'TypePapersLocalText',fileName:()=>'local-text.js'}}
}
