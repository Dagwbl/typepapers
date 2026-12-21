import vue from '@vitejs/plugin-vue'
export default {
  plugins:[vue({template:{transformAssetUrls:false}})],
  define:{'process.env.NODE_ENV':'"production"'},
  build:{outDir:'addon/content',emptyOutDir:false,
    lib:{entry:'src/main.js',formats:['iife'],name:'TypePapers',fileName:()=> 'practice.js',cssFileName:'style'}}
}
