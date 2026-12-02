Whisper base (timestamped), ONNX, 8-bit quantised, served by droplr.fm for the Revolt Visualiser's
Listen and write. Files from https://huggingface.co/onnx-community/whisper-base_timestamped, unmodified
except that decoder_model_merged_quantized.onnx is split into two parts (.part1, .part2) to stay under
file-size limits; js/whisper-worker.js joins them when loading.

Model: OpenAI Whisper base, https://github.com/openai/whisper, MIT License, Copyright (c) 2022 OpenAI.
ONNX conversion: onnx-community / Xenova (Transformers.js).
