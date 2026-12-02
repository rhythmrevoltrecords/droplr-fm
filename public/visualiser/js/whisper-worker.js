// Speech to text for lyrics, run on this device with Whisper (Transformers.js).
// The audio never leaves the browser: only the model files are downloaded, once, from Hugging Face.
import { pipeline, env } from '../vendor/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = new URL('../vendor/ort/', import.meta.url).href;

const MODELS = {
  quick: 'onnx-community/whisper-base_timestamped',
  best: 'onnx-community/whisper-small_timestamped',
};
let pipe = null, pipeKey = '';

async function load(model, device){
  const key = model + '|' + device;
  if(pipe && pipeKey === key) return pipe;
  if(pipe){ try{ await pipe.dispose(); }catch(e){} pipe = null; }
  const files = {};
  pipe = await pipeline('automatic-speech-recognition', MODELS[model] || MODELS.quick, {
    device,
    dtype: {encoder_model: 'q8', decoder_model_merged: 'q8'},
    progress_callback: p => {
      if(p.status === 'progress' && p.total){ files[p.file] = [p.loaded, p.total]; let l = 0, t = 0; for(const k in files){ l += files[k][0]; t += files[k][1]; } postMessage({type: 'download', loaded: l, total: t}); }
    },
  });
  pipeKey = key; return pipe;
}

// Word timestamps that all sit on the same value mean the run went wrong (seen on some WebGPU setups).
const broken = ch => !ch.length || ch.filter(c => !c.timestamp || c.timestamp[0] == null).length > ch.length/2 || new Set(ch.map(c => c.timestamp && c.timestamp[0])).size < Math.min(4, ch.length);

async function run(audio, model, language, device){
  const p = await load(model, device);
  postMessage({type: 'status', text: 'Listening to the vocal…'});
  const out = await p(audio, {
    return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5,
    task: 'transcribe', ...(language && language !== 'auto' ? {language} : {}),
  });
  return out.chunks || [];
}

onmessage = async e => {
  const {audio, model, language, device} = e.data;
  try {
    const chunks = await run(audio, model, language, device);
    if(broken(chunks) && device === 'webgpu') throw new Error('word timing failed on the GPU');
    postMessage({type: 'done', words: chunks.map(c => ({w: String(c.text || '').trim(), s: c.timestamp ? c.timestamp[0] : null, e: c.timestamp ? c.timestamp[1] : null}))});
  } catch(err){
    postMessage({type: 'error', text: String(err && err.message || err)});
  }
};
