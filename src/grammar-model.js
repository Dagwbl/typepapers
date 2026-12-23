// A small T5 model that writes a sentence again without its grammar mistakes (Unbabel/gec-t5_small, Apache-2.0),
// in the 8-bit form made for JonaWhisper. The revision is fixed, so the files can never change under the plugin.
export const GRAMMAR = 'JonaWhisper/jonawhisper-gec-t5-small-onnx', REVISION = '240e0e34d7638690212367d9ecfcd501c9327cc9'
const at = file => `https://huggingface.co/${GRAMMAR}/resolve/${REVISION}/${file}`
export const ENCODER = [at('encoder_model_int8.onnx'), 35518119], DECODER = [at('decoder_model_int8.onnx'), 58449240]
