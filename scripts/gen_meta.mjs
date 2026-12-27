// Writes the manifest into plugin.js as a plain JSON literal (the marketplace
// reads it without running the plugin). Usage: node scripts/gen_meta.mjs [repo]
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const repo = resolve(process.argv[2] || ".");
const file = repo + "/plugin.js";
const p = await import(pathToFileURL(file).href + "?t=" + Date.now());
const IMAGES = Object.keys(p.IMAGE_MODELS);
const VIDEOS = Object.keys(p.VIDEO_MODELS);

const manifest = {
  apiVersion: 1,
  key: p.PLUGIN_KEY,
  name: { en: "Volcengine Ark", zh: "火山方舟" },
  version: "1.3.0",
  // Kept from the current manifest (the GitHub login of the publisher).
  author: p.meta.author,
  description: {
    en: "Ark text, embeddings, Seedream and Seedance, plus a separate Doubao Speech channel",
    zh: "火山方舟文本、向量、Seedream 图片、Seedance 视频及独立豆包语音渠道",
  },
  icon: "Volcengine.Color",
  website: "https://www.volcengine.com/docs/82379",
  baseUrl: "https://ark.cn-beijing.volces.com",
  auth: {type:"api_key"},
  upstreams: ["vendor", "new_api"],
  models: p.MODEL_IDS,
  fetchMode: "per_task",
  submitResponseTypes: ["json", "sse"],
  usageProfiles: p.capabilityUsageProfiles(p.VIDEO_MODELS, p.seedanceUsageSchema, p.seedanceUsageExamples).concat(
    p.capabilityUsageProfiles(p.IMAGE_MODELS, p.seedreamUsageSchema, p.seedreamUsageExamples),
    {models:p.ASR,schema:{seconds:{type:"number",unit:"credit",description:{en:"Recording second unit price",zh:"录音每秒单价"}}},examples:[{label:"60 s",facts:{seconds:60}}]},
    {models:[p.TTS_NATIVE],schema:{characters:{type:"number",unit:"credit",description:{en:"Character unit price",zh:"字符单价"}}},examples:[{label:"100 characters",facts:{characters:100}}]}
  ),
  routes: [
    {method:"POST",path:"/api/v3/auc/bigmodel/submit",type:"submit",models:p.ASR,decode:"recognize",render:"recognition"},
    {method:"GET",path:"/api/v3/auc/bigmodel/query/:task_id",type:"query",render:"recognition"},
    ...["", "/sse"].map(end => ({method:"POST",path:"/api/v3/tts/unidirectional"+end,type:"submit",models:[p.TTS,p.TTS_NATIVE],decode:"synthesize",render:"synthesisResult",retainResult:false})),
    { method: "POST", path: "/api/v3/contents/generations/tasks", type: "submit", models: VIDEOS, decode: "createTask", render: "taskCreated" },
    { method: "GET", path: "/api/v3/contents/generations/tasks/:task_id", type: "query", render: "taskStatus" },
    { method: "POST", path: "/api/v3/images/generations", type: "submit", models: IMAGES, decode: "createImage", render: "imageCreated", retainResult: false },
  ],
  protocols: [
    { name: "openai_image", models: IMAGES },
    { name: "openai_video", models: VIDEOS },
  ],
  relay: [
    {incoming_path:"/v1/audio/speech",upstream_path:"/api/v3/tts/unidirectional/sse",models:[p.TTS],converter:"plugin",auth:{type:"none"}},
    { incoming_path: "/v1/chat/completions", upstream_path: "/api/v3/chat/completions" },
    { incoming_path: "/v1/responses", upstream_path: "/api/v3/responses" },
    { incoming_path: "/v1/messages", upstream_path: "/api/compatible/v1/messages" },
    { incoming_path: "/v1/embeddings", upstream_path: "/api/v3/embeddings/multimodal", converter: "plugin" },
    { incoming_path: "/v1/models", upstream_path: "/api/v3/models", converter: "plugin" },
  ],
  channelConfig: {
    type: "object",
    properties: {
      upstreamType: {
        type: "string",
        title: { en: "Upstream type", zh: "上游类型" },
        description: {
          en: "Volcengine Ark: the Base URL is Ark's (blank = https://ark.cn-beijing.volces.com). OpenAI-compatible relay: the Base URL is the root of a relay that speaks OpenAI's API; text, embeddings, the model list and images go there, Seedance video is refused. Speech needs https://openspeech.bytedance.com and its own X-Api-Key.",
          zh: "火山方舟：Base URL 为方舟地址（留空即 https://ark.cn-beijing.volces.com）。OpenAI 兼容中转：Base URL 填兼容 OpenAI 接口的中转根地址，文本、向量、模型列表和图片都发往该地址，Seedance 视频不可用。豆包语音单独使用 https://openspeech.bytedance.com 和新版 X-Api-Key。",
        },
        enum: ["ark", "openai", "speech"],
        enumTitles: [
          { en: "Volcengine Ark", zh: "火山方舟" },
          { en: "OpenAI-compatible relay", zh: "OpenAI 兼容中转" },
          { en: "Doubao Speech", zh: "豆包语音" },
        ],
        default: "ark",
      },
    },
  },
  keyHint: {
    en: "Volcengine Speech X-Api-Key, Ark API key, or the relay's key when Upstream type is OpenAI-compatible relay",
    zh: "语音 X-Api-Key 或火山方舟 API Key；上游类型为 OpenAI 兼容中转时填中转的 Key",
  },
};

// One property per line at the top level, nested values compact where short.
function render(value, indent) {
  const pad = " ".repeat(indent);
  const inner = " ".repeat(indent + 2);
  const flat = JSON.stringify(value);
  if (flat.length + indent <= 120 || value === null || typeof value !== "object") return flat.replace(/":/g, '": ').replace(/,"/g, ', "').replace(/^\{"/, '{ "').replace(/"\}$/, '" }');
  if (Array.isArray(value)) return "[\n" + value.map((v) => inner + render(v, indent + 2)).join(",\n") + "\n" + pad + "]";
  return "{\n" + Object.keys(value).map((k) => inner + JSON.stringify(k) + ": " + render(value[k], indent + 2)).join(",\n") + "\n" + pad + "}";
}

const text = "export const meta = " + render(manifest, 0) + ";";
// Rendering must stay valid JSON with identical content.
if (JSON.stringify(JSON.parse(text.slice(20, -1))) !== JSON.stringify(manifest)) throw new Error("render mismatch");
const src = readFileSync(file, "utf8");
const next = src.replace(/export const meta = \{[\s\S]*?\n?\};/, text);
if (next === src && !src.includes(text)) throw new Error("meta block not found");
writeFileSync(file, next);
console.log("meta written:", manifest.models.length, "models,", manifest.usageProfiles.length, "usage profiles");