import {createApp} from 'vue'
import TypingArticle from './TypingArticle.vue'
import './style.css'
const app = createApp(TypingArticle).mount('#app')
Object.assign(window, {pickSection:app.pickSection,suspendPractice:app.suspendPractice,chooseSource:app.chooseSource,openPanel:app.openPanel,connectPaper:app.connectPaper,configure:app.configure,stopAudio:app.stopAudio,setTitle:app.setTitle, showError:app.showError, startPractice:app.startPractice})
window.frameElement?.dispatchEvent(new CustomEvent("typepapers-ready"))



