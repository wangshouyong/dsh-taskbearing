import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { apply } from '../src/host/index.js';
import { CompassApi } from '../src/client/api.js';

test('项目中心 HTTP：真实客户端请求、双端同步、重载后目标与审查持久化', {timeout:15000}, async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'compass-http-'));
  const original=process.env.DSH_COMPASS_HOME, fetchImpl=globalThis.fetch;
  process.env.DSH_COMPASS_HOME=dir;
  let handler;
  const server=createServer((req,res)=>handler(req,res));
  t.after(async()=>{
    globalThis.fetch=fetchImpl;
    if(original===undefined)delete process.env.DSH_COMPASS_HOME;else process.env.DSH_COMPASS_HOME=original;
    await new Promise(done=>server.close(done));await fs.rm(dir,{recursive:true,force:true});
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  globalThis.fetch=(url,opts)=>fetchImpl(new URL(url,`http://127.0.0.1:${server.address().port}/`),opts);
  const tools={};const load=()=>apply({on(){},tools:{register:def=>{tools[def.name]=def}},inject:([key],fn)=>{if(key==='webServer')fn({webServer:{register:def=>{handler=def.handler}}})}});
  load();
  const session={header:{cwd:dir,id:'session-http'},deriveMessages:()=>[{role:'user',content:'保留任务记录'}]};
  const call=async (tool,args)=>JSON.parse((await tools[tool].execute(args,{agent:{session}})).text);
  await call('compass_init',{});
  const {requirement_id:taskId}=await call('compass_require',{title:'可恢复性',surface:'保留任务记录',human_line:'保留任务记录',original_text:'保留任务记录'});
  const goal={title:'任务可恢复',criteria:'重开项目后仍可读取',constraints:'保留历史',reason:'用户需要交接'};
  const proposal=await CompassApi.saveProject(dir,{action:'propose',revision:0,key:'project-goal',title:goal.title,scope:'项目',options:[],goal});
  assert.equal(proposal.goals.length,0);
  const saved=await CompassApi.saveProject(dir,{action:'resolve',revision:1,id:'D-001',result:'已同意'});
  assert.equal(saved.goals[0].version,1);
  await call('compass_project',{action:'review',taskId,revision:2,version:1,status:'方向正常',current:'核对持久化',next:'重载',chain:'验证重载后保留记录',reason:'已写入',plan:'恢复后核对结束'});
  load();
  const restored=await CompassApi.project(dir);
  assert.equal(restored.reviews[0].taskId,taskId);assert.deepEqual(restored.goals,saved.goals);
  assert.deepEqual(restored,await call('compass_project',{action:'read'}));
});
