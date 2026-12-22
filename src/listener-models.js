// Moonshine base writes down what was said, Silero VAD tells speech from noise.
export const SPEECH = 'onnx-community/moonshine-base-ONNX', VOICE = 'onnx-community/silero-vad'
const at = (model, file) => `https://huggingface.co/${model}/resolve/main/${file}`
export const MODEL_FILES = [at(SPEECH, 'onnx/encoder_model_quantized.onnx'), at(SPEECH, 'onnx/decoder_model_merged_quantized.onnx'), at(VOICE, 'onnx/model.onnx')]
