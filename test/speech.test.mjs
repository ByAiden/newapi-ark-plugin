import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../plugin.js';
globalThis.utils = {uuid:()=>crypto.randomUUID()};
const baseUrl = 'https://openspeech.bytedance.com';
const speech = {baseUrl, config:{upstreamType:'speech'}, apiKey:'mock', publicTaskId:'public'};
const tts = 'seed-tts-2.0', asr = ['volc.seedasr.auc','volc.bigasr.auc'];
test('speech is isolated in both directions', () => {
  assert.equal(p.upstreamType(speech),'speech');
  assert.equal(p.checkKey(speech,'mock'),undefined);
  for (const ctx of [{...speech,baseUrl:p.meta.baseUrl},{baseUrl},{baseUrl,config:{upstreamType:'openai'}}]) {
    assert.ok(p.checkKey(ctx,'mock').error);
    assert.throws(()=>p.prepareRequest(ctx,{path:'/v1/chat/completions'}));
  }
  assert.throws(()=>p.prepareRequest(speech,{path:'/v1/messages'}));
  assert.throws(()=>p.buildSubmitRequest({...speech,model:p.meta.models[0],requestBody:{}}),/speech/);
});const ttsBody = {model:tts,req_params:{text:'你🙂 ',speaker:'zh_female_vv_uranus_bigtts',audio_params:{format:'mp3',sample_rate:24000}}};
const decode = value => p.native.synthesize({body:{kind:'json',value}});
test('native TTS reserves code points and settles on final SSE words',()=>{
  const ctx = {...speech,...decode(ttsBody)};
  assert.deepEqual(p.extractUsage(ctx),{characters:3});
  const req = p.buildSubmitRequest(ctx);
  assert.equal(req.url,baseUrl+'/api/v3/tts/unidirectional/sse');
  assert.equal(req.headers['X-Api-Key'],'mock');
  assert.ok(!req.headers.Authorization);
  assert.equal(req.headers['X-Control-Require-Usage-Tokens-Return'],'text_words');
  const first = p.parseSubmitEvent(ctx,{data:'{"code":0,"data":"YQ=="}'});
  const end = p.parseSubmitEvent(ctx,{data:'{"code":20000000,"usage":{"text_words":2}}'},first.state);
  const r = p.parseSubmitResponse(ctx,{body:end.state});
  assert.equal(r.immediate.status,'SUCCESS');
  assert.deepEqual(p.extractUsageOnComplete(ctx,r.immediate,r.taskData),{characters:2});
  assert.equal(p.parseSubmitResponse(ctx,{body:first.state}).immediate.status,'FAILURE');
  assert.throws(()=>decode({...ttsBody,callback_url:'bad'}));
  assert.throws(()=>p.buildSubmitRequest({...ctx,upstreamModel:asr[0]}));
});const request = model => ({model,audio:{url:'https://example.org/a.wav',format:'wav'},request:{model_name:'bigmodel',enable_itn:true}});
const recognize = value => p.native.recognize({body:{kind:'json',value}});
const code = value => ({headers:{'x-api-status-code':String(value)}});
test('standard ASR uses header ID and status, full hold, actual milliseconds and public ID only',()=>{
  for (const model of asr) {
    const ctx = {...speech,...recognize(request(model))};
    assert.deepEqual(p.extractUsage(ctx),{seconds:18000});
    const req = p.buildSubmitRequest(ctx);
    assert.equal(req.headers['X-Api-Resource-Id'],model);
    assert.equal(req.headers['X-Api-Sequence'],'-1');
    const taskId = req.headers['X-Api-Request-Id'];
    const response = {headers:{'X-Api-Request-Id':[taskId],'X-Api-Status-Code':['20000000']},body:{}};
    assert.equal(p.parseSubmitResponse(ctx,response).taskId,taskId);
    assert.throws(()=>p.parseSubmitResponse(ctx,code(45000001)));
    assert.equal(p.buildQueryRequest({...ctx,taskId}).headers['X-Api-Request-Id'],taskId);
    const body = {audio_info:{duration:12345},result:{text:'hi',task_id:taskId}};
    for(const [c,status] of [[20000000,'SUCCESS'],[20000001,'IN_PROGRESS'],[20000002,'QUEUED'],[45000151,'FAILURE'],[999,'UNKNOWN']]) assert.equal(p.parseTaskResult(ctx,body,code(c)).status,status);
    assert.deepEqual(p.extractUsageOnComplete(ctx,{status:'SUCCESS'},body),{seconds:12.345});
    const view = p.native.recognition({}, {task_id:'public',data:body,status:'SUCCESS'});
    assert.ok(!JSON.stringify(view).includes(taskId));
    const outer = {...ctx,config:{},baseUrl:'https://middle.example',upstream:{kind:'new_api'}};
    assert.equal(p.parseTaskResult(outer,view).status,'SUCCESS');
    assert.equal(p.buildQueryRequest({...outer,taskId:'public'}).url,outer.baseUrl+'/'+p.PLUGIN_KEY+'/api/v3/auc/bigmodel/query/public');
    assert.throws(()=>recognize({...request(model),duration:1}));
  }
});const path = '/v1/audio/speech';
const audioCtx = {...speech,path};
const audioReq = {path,model:tts,body:{model:tts,input:'你好',voice:ttsBody.req_params.speaker}};
test('OpenAI audio uses dedicated SSE and rejects cross-pricing, unsupported uploads and model discovery before send',()=>{
  const req = p.convertRequest(audioCtx,audioReq);
  assert.equal(req.path,'/api/v3/tts/unidirectional/sse');
  assert.equal(req.body.req_params.text,'你好');
  assert.equal(p.signRequest(speech,{url:baseUrl+req.path}).headers['X-Api-Key'],'mock');
  assert.throws(()=>p.signRequest(speech,{url:baseUrl+'/api/v3/models'}));
  assert.throws(()=>p.convertRequest({...audioCtx,path:'/v1/audio/transcriptions'},audioReq));
  assert.throws(()=>p.convertRequest(audioCtx,{...audioReq,model:tts+'-native'}));
  assert.throws(()=>p.convertRequest({...audioCtx,baseUrl:p.meta.baseUrl,config:{}},audioReq));
  const out=p.convertStreamEvent({...audioCtx,state:req.state},{data:'{"code":0,"data":"YQ=="}'});
  assert.deepEqual(out.chunks,[{bodyBase64:'YQ=='}]);
  assert.ok(p.convertStreamEvent({...audioCtx,state:req.state},{data:'{"code":45000001}'}).error);
});test('five hour reservation fits the declared host ceiling',()=>{
  const profile = id => p.meta.usageProfiles.find(x=>x.models.includes(id)).schema;
  assert.equal(profile(asr[0]).seconds.unit,'credit');
  assert.equal(profile(p.TTS_NATIVE).characters.unit,'credit');
});test('Ark discovery and text routes never offer speech pricing',()=>{
  for(const model of [tts,p.TTS_NATIVE,...asr]) {
    assert.equal(p.servedModel({id:model}),false);
    assert.throws(()=>p.prepareRequest({baseUrl:p.meta.baseUrl},{model,path:'/v1/responses'}));
    const r = p.modelListReply({body:JSON.stringify({data:[{id:model},{id:'text'}]})},p.meta.baseUrl+'/api/alt');
    assert.deepEqual(r.body.data.map(x=>x.id),['text']);
  }
});test('wrong actions and model mappings cannot cross task families',()=>{
  const ctx={...speech,...recognize(request(asr[0]))};
  assert.throws(()=>p.buildSubmitRequest({...ctx,action:'synthesize'}));
  assert.throws(()=>p.buildSubmitRequest({...ctx,config:{},baseUrl:p.meta.baseUrl,model:tts,action:'video',requestBody:{prompt:'hello'}}));
  assert.throws(()=>p.buildSubmitRequest({...ctx,config:{},baseUrl:p.meta.baseUrl,model:Object.keys(p.VIDEO_MODELS)[0],upstreamModel:tts,action:'video',requestBody:{prompt:'hello'}}));
  assert.throws(()=>decode({...ttsBody,user:{uid:42}}));
  assert.throws(()=>recognize({...request(asr[0]),user:{other:'bad'}}));
});
test('business error terminates native SSE and explicitly releases the hold',()=>{
  const ctx={...speech,...decode(ttsBody)};
  const end=p.parseSubmitEvent(ctx,{data:'{"code":45000001}'});
  assert.equal(end.done,true);
  assert.equal(p.parseSubmitResponse(ctx,{body:end.state}).immediate.status,'FAILURE');
});
