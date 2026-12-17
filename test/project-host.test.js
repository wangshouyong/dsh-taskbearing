import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {apply} from '../src/host/index.js';

test('项目中心：宿主消息、工具、界面共用修订号，导出恢复且不覆盖旧裁决',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'compass-center-'));
  const prev=process.env.DSH_COMPASS_HOME;
  process.env.DSH_COMPASS_HOME=root;
  t.after(async()=>{if(prev===undefined) delete process.env.DSH_COMPASS_HOME;else process.env.DSH_COMPASS_HOME=prev;await fs.rm(root,{recursive:true,force:true})});
  const cwd=path.join(root,'a'), other=path.join(root,'b');
  await Promise.all([cwd,other].map(p=>fs.mkdir(p)));
  const tools={},events={};let route;
  apply({tools:{register:d=>{tools[d.name]=d}},on:(k,f)=>{events[k]=f},inject:([key],f)=>{if(key==='webServer') f({webServer:{register:d=>{route=d.handler}}})}});
  const session={header:{cwd,id:'s1'},deriveMessages:()=>[]};
  const call=async(name,args)=>JSON.parse((await tools[name].execute(args,{agent:{session}})).text);
  const run=args=>call('compass_project',args);
  async function http(endpoint,body,dir=cwd,site='same-origin'){
    let status,payload;
    await route({url:'/api/compass/'+endpoint+'?cwd='+encodeURIComponent(dir),method:body?'POST':'GET',body:body?{cwd:dir,...body}:null,headers:{'content-type':'application/json','sec-fetch-site':site}}, {writeHead:n=>{status=n},end:v=>{payload=JSON.parse(v)}});
    return {status,payload};
  }
  const message=(str,time)=>events['session/event'](session,{type:'user/message',time,data:{role:'user',content:[{type:'text',text:str}],source:{kind:'user'}}});
  events['session/event'](session,{type:'turn/start',data:{turn:1}});
  await call('compass_init',{});
  message('继续',Date.now()-1000);
  const initial=await run({action:'read'});assert.equal(initial.revision,0);
  const p=await run({action:'propose',revision:0,key:'docs',scope:'项目',title:'说明文档',options:['补充使用说明']});
  const record={action:'record',revision:1,id:p.decisions[0].id,result:'已同意',choice:'补充使用说明',basis:'上下文同意'};
  await assert.rejects(run(record),/新用户回复/);
  message('继续',Date.now()+1);
  const saved=await run(record);assert.equal(saved.decisions[0].quote,'继续');
  const goal={title:'减少重复劳动',criteria:'同题不重复提问',constraints:'不跳过必需审批',reason:'明确目标'};
  const proposed=await run({action:'propose',revision:2,key:'project-goal',scope:'项目',options:[],title:goal.title,goal});
  const resolve={action:'resolve',id:'D-002',revision:3,result:'已同意'};
  await assert.rejects(run(resolve));assert.equal(proposed.goals.length,0);
  assert.equal((await http('project',resolve,cwd,'cross-site')).status,403);
  const result=await Promise.all([http('project',resolve),http('project',resolve)]);
  assert.deepEqual(result.map(x=>x.status).sort(),[200,409]);
  const state=await run({action:'read'});assert.equal(state.goals[0].version,1);
  assert.deepEqual((await http('project')).payload,state);
  const {payload:bundle}=await http('export');assert.deepEqual(bundle.project,state);
  const restore={bundle,confirm:'IMPORT'};
  const out=await http('import',restore,other);assert.equal(out.status,200,JSON.stringify(out.payload));
  assert.deepEqual((await http('project',null,other)).payload,state);
  assert.notEqual((await http('import',restore,other)).status,200);

  // AI 可修订待确认目标；用户在会话中明确答复后生效，随后可审查真实任务链。
  const nextGoal={title:'减少重复确认',criteria:'同题只决定一次',constraints:'保留原话',reason:'目标演进'};
  await run({action:'propose',revision:4,key:'project-goal',scope:'项目',options:[],title:nextGoal.title,goal:nextGoal});
  const revisedGoal={...nextGoal,criteria:'同题只决定一次，项目中心复用桌面侧栏',reason:'根据讨论修正'};
  const revised=await run({action:'revise',revision:5,id:'D-003',title:revisedGoal.title,goal:revisedGoal});
  assert.equal(revised.decisions[2].proposalHistory.length,1);
  assert.equal(revised.goals.length,1);
  await assert.rejects(run({action:'record',revision:6,id:'D-003',result:'已同意',basis:'明确选择'}),/新用户回复/);
  message('同意修正后的目标',Date.now()+2000);
  const accepted=await run({action:'record',revision:6,id:'D-003',result:'已同意',basis:'明确选择'});
  assert.equal(accepted.goals.at(-1).version,2);
  assert.equal(accepted.decisions[2].source,'chat');
  assert.equal(accepted.decisions[2].quote,'同意修正后的目标');
  const requirement=await call('compass_require',{title:'项目中心验证',human_line:'验证目标审查',surface:'验证审查',original_refs:'current'});
  const task=await call('compass_plan',{parent_id:requirement.requirement_id,title:'核对任务链',human_line:'核对任务链'});
  const reviewed=await run({action:'review',revision:7,version:2,taskId:task.task_id,status:'方向正常',current:'核对真实任务',next:'完成回归',chain:'任务链服务于当前目标',reason:'范围一致',plan:'继续验证'});
  assert.equal(reviewed.reviews[0].taskId,task.task_id);
});
