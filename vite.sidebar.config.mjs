// Builds the right sidebar section as a plain script for addon/bootstrap.js.
export default {
  build:{outDir:'addon/content',emptyOutDir:false,copyPublicDir:false,
    lib:{entry:'src/sidebar.mjs',formats:['iife'],name:'TypePapersSidebar',fileName:()=>'sidebar.js'}}
}
