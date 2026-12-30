// Moonshine base writes down what was said, Silero VAD tells speech from noise.
export const SPEECH = 'onnx-community/moonshine-base-ONNX', VOICE = 'onnx-community/silero-vad'
const at = (model, file) => `https://huggingface.co/${model}/resolve/main/${file}`
const upstream = 'https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/'
export const TINY_FILES = [
  ['web/tinyasr.wasm', 885977, 'feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7'],
  ['models/en-ru-uk.tzf.gz', 33400935, '5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53'],
  ['models/silero_vad.onnx.gz', 1936861, '4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13'],
].map(([path, size, hash]) => ({url: upstream + path, size, hash}))

export const LISTENERS = {
  own: {name: 'Moonshine', download: 'about 80 MB', worker: 'listener.js', files: [at(SPEECH, 'onnx/encoder_model_quantized.onnx'), at(SPEECH, 'onnx/decoder_model_merged_quantized.onnx'), at(VOICE, 'onnx/model.onnx')]},
  tinyasr: {name: 'TinyASR', download: 'about 36 MB', worker: 'tiny-listener.js', files: TINY_FILES.map(file => file.url)},
}
export const listener = id => id === 'tinyasr' ? LISTENERS.tinyasr : LISTENERS.own
