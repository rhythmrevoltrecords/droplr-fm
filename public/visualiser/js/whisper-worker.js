// Speech to text for lyrics, run on this device with Whisper (Transformers.js).
// Everything loads from this site: the code, the runtime and the model files in models/.
// The audio never leaves the browser.
import { pipeline, env } from '../vendor/transformers.min.js';

// Transformers.js treats any http(s) model location as "remote", so this site is set as the
// remote host. Nothing is fetched from Hugging Face.
env.allowLocalModels = false;
env.allowRemoteModels = true;
env.remoteHost = new URL('../models/', import.meta.url).href;
env.remotePathTemplate = '{model}/';
// Copies that can't host the model files themselves (the studio copy on Claude) use the
// droplr visualiser's own Netlify site, which allows that with a CORS header.
const FALLBACK_MODELS = 'https://revolt-visualiser.netlify.app/models/';
let hostChecked = false;
async function pickHost(){
  if(hostChecked) return; hostChecked = true;
  try { const r = await fetch(env.remoteHost + 'onnx-community/whisper-base_timestamped/config.json', {method: 'HEAD'}); if(r.ok) return; } catch(e){}
  env.remoteHost = FALLBACK_MODELS;
}
env.backends.onnx.wasm.wasmPaths = new URL('../vendor/ort/', import.meta.url).href;

// Files over the hosts' size limits are stored in parts; join them back into one response.
const SPLIT = {'decoder_model_merged_quantized.onnx': 2};
const baseFetch = env.fetch || fetch;
env.fetch = async (url, init) => {
  const u = String(url), name = u.split('?')[0].split('/').pop(), n = SPLIT[name];
  if(!n) return baseFetch(url, init);
  // Size checks ask for one byte (Range: bytes=0-0); answer them from the parts' sizes without downloading.
  const range = init && init.headers && (init.headers.get ? init.headers.get('Range') : init.headers.Range);
  if(range){
    const heads = await Promise.all(Array.from({length: n}, (_, i) => baseFetch(`${u}.part${i + 1}`, {method: 'HEAD'})));
    if(heads.some(r => !r.ok)) return new Response(null, {status: 404});
    const total = heads.reduce((a, r) => a + (+r.headers.get('content-length') || 0), 0);
    return new Response(new Uint8Array(1), {status: 206, headers: {'content-range': `bytes 0-0/${total}`, 'content-length': '1', 'content-type': 'application/octet-stream'}});
  }
  const parts = await Promise.all(Array.from({length: n}, (_, i) => baseFetch(`${u}.part${i + 1}`, init)));
  const bad = parts.find(r => !r.ok); if(bad) return bad;
  const total = parts.reduce((a, r) => a + (+r.headers.get('content-length') || 0), 0);
  let i = 0, reader = null;
  const body = new ReadableStream({async pull(c){
    for(;;){
      if(!reader){ if(i >= parts.length){ c.close(); return; } reader = parts[i++].body.getReader(); }
      const {done, value} = await reader.read();
      if(done){ reader = null; continue; }
      c.enqueue(value); return;
    }
  }});
  return new Response(body, {status: 200, headers: total ? {'content-length': String(total), 'content-type': 'application/octet-stream'} : {'content-type': 'application/octet-stream'}});
};

const MODEL = 'onnx-community/whisper-base_timestamped';
let pipe = null, pipeKey = '';

async function load(model, device){
  const key = model + '|' + device;
  if(pipe && pipeKey === key) return pipe;
  if(pipe){ try{ await pipe.dispose(); }catch(e){} pipe = null; }
  await pickHost();
  const files = {};
  pipe = await pipeline('automatic-speech-recognition', MODEL, {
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
