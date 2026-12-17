"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const Core=require("./src/core"),Flow=require("./src/learning-core")(Core);
const root="personal-system-starter",today="2026-10-23",now=new Date("2026-10-23T07:00:00Z");
const codec = require("../../tests/yaml-codec");
class File{constructor(path,content){Object.assign(this,{path,content,extension:"md",basename:path.split("/").pop().replace(/\.md$/,""),stat:{mtime:1}});}}
class Vault{
 constructor(){this.files=new Map();this.beforeProcess=null;}
 getAbstractFileByPath(p){return this.files.get(p);}
 getMarkdownFiles(){return [...this.files.values()].filter(f=>f instanceof File);}
 async read(f){return f.content;}
 async createFolder(p){if(this.files.has(p))throw Error("exists");this.files.set(p,{path:p,children:[]});}
 async create(p,c){if(this.files.has(p))throw Error("exists");const f=new File(p,c);this.files.set(p,f);return f;}
 async process(f,fn){if(this.beforeProcess)this.beforeProcess(f);f.content=fn(f.content);return f.content;}
 add(path,fm,body="\n# 原文\n\n```python\nprint('保留原代码')\n```\n"){const f=new File(path,"---\n"+codec.stringifyYaml(fm)+"---\n"+body);this.files.set(path,f);return f;}
}
const meta=f=>Core.splitNote(f.content,codec).fm;
test("面试作答独立保存证据和复习，不生成算法每日计划或章节通过标记",async()=>{
 const v=new Vault(),f=v.add(root+"/04_学习/面试题库/题目/P01.md",{type:"knowledge",note_kind:"interview_question",status:"未开始",mastery:"未验收",custom:{keep:true},study_sync_pending:{keep:true}});
 const io={vault:v,codec},original=Core.splitNote(f.content,codec).body;
 const change={date:today,next:"2026-10-24",question:"解释事件循环",answer:"本人复述：阻塞任务会延迟其他就绪任务；用实际轨迹核对。",hint:"无提示",complete:true,verified:true,mastery:"",feedback:"再核对取消行为"};
 await assert.rejects(()=>Flow.recordInterview({root,file:f,expectedSource:f.content,change:{...change,verified:false},now},io),/复述或演示/);
 await Flow.recordInterview({root,file:f,expectedSource:f.content,change,now,id:"interview"},io);
 assert.equal(meta(f).status,"完成");assert.equal(meta(f).mastery,"未验收");assert.equal(meta(f).next_review,"2026-10-24");assert.equal(meta(f).chapter_passed,undefined);assert.deepEqual(meta(f).custom,{keep:true});assert.deepEqual(meta(f).study_sync_pending,{keep:true});assert.equal(v.getMarkdownFiles().length,1);assert(Core.splitNote(f.content,codec).body.startsWith(original.trimEnd()));
 const snapshot=f.content;f.content+="\n用户新增回答";
 await assert.rejects(()=>Flow.recordInterview({root,file:f,expectedSource:snapshot,change,now},io),/新修改/);assert(f.content.endsWith("用户新增回答"));
 const wrong=v.add(root+"/04_学习/资料.md",{type:"knowledge"});await assert.rejects(()=>Flow.recordInterview({root,file:wrong,expectedSource:wrong.content,change,now},io),/实际面试题/);
});
function fixture(){
 const v=new Vault();const f=v.add(root+"/06_刷题/题目/001 两数之和.md",{type:"exercise",status:"未开始",mastery:"未验收",assigned_date:"2026-10-22",source_url:"https://example.org/keep",custom:{keep:[1,2]}});
 const second=v.add(root+"/06_刷题/题目/217 存在重复元素.md",{type:"exercise",status:"未开始",assigned_date:"2026-10-22"});
 const daily=v.add(Flow.dailyPath(root,today),{type:"exercise_daily",study_date:today,status:"未开始",new_target:2,custom:"KEEP"},"\n# 当天\n\n- [ ] 第一题：[["+f.path.replace(/\.md$/,"")+"|打开笔记]]\n- [ ] 第二题：[["+second.path.replace(/\.md$/,"")+"|打开笔记]]\n\n```md\n- [ ] 代码示例：[["+f.path+"]]\n```\n");
 const io={vault:v,codec,resolve:target=>v.getAbstractFileByPath(target.endsWith(".md")?target:target+".md")};
 const change={date:today,next:"2026-10-24",question:"解释查找过程",answer:"我的实际代码与通过结果",hint:"无提示",complete:true,verified:true,mastery:"",feedback:"边界需要复习"};
 return {v,f,second,daily,io,change};
}
test("题库计划只改提醒安排，统一记录不创建每日文件，保留学习证据",async()=>{
 const {v,f,io,change}=fixture();v.add(root+"/06_刷题/刷题中心.md",{type:"dashboard",practice_mode:"题库计划"});
 v.files.delete(Flow.dailyPath(root,today));const original=Core.splitNote(f.content,codec).body;
 await Flow.updateSchedule({root,file:f,expectedSource:f.content,change:{date:"2026-10-24",time:"16:30",enabled:true}},io);
 assert.equal(meta(f).提醒时间,"2026-10-24 16:30");assert.equal(meta(f).启用提醒,true);assert.equal(meta(f).status,"未开始");assert.deepEqual(Core.splitNote(f.content,codec).body,original);
 const before=f.content;await assert.rejects(()=>Flow.updateSchedule({root,file:f,expectedSource:before,change:{date:"2026-02-30",time:"14:00",enabled:true}},io));
 await assert.rejects(()=>Flow.updateSchedule({root,file:f,expectedSource:before,change:{date:"2026-10-24",time:"24:30",enabled:true}},io));
 const r=await Flow.recordExercise({root,file:f,expectedSource:f.content,change,now},io);
 assert.equal(r.bank,true);assert.equal(meta(f).提醒时间,"2026-10-24 16:30");assert.equal(meta(f).mastery,"未验收");assert.equal(meta(f).study_sync_pending,undefined);assert(!v.getAbstractFileByPath(Flow.dailyPath(root,today)));
 const p=await Flow.preparePlan({root,now},io);assert.equal(p.bank,true);assert(!v.getAbstractFileByPath(Flow.dailyPath(root,today)));
 const snapshot=f.content;f.content+="\n并发输入";await assert.rejects(()=>Flow.updateSchedule({root,file:f,expectedSource:snapshot,change:{date:"2026-10-25",time:"14:00",enabled:true}},io),/新修改/);
 await Flow.updateSchedule({root,file:f,expectedSource:f.content,change:{date:"",time:"14:00",enabled:true}},io);assert.equal(meta(f).提醒时间,null);assert.equal(meta(f).启用提醒,false);
});
test("无提醒时刻时保留复习日期，不推断提醒时间",async()=>{
 const {v,f,io,change}=fixture();
 v.add(root+"/06_刷题/刷题中心.md",{type:"dashboard",practice_mode:"题库计划"});
 await Flow.updateSchedule({root,file:f,expectedSource:f.content,change:{date:"",time:"",enabled:false}},io);
 await Flow.recordExercise({root,file:f,expectedSource:f.content,change,now},io);
 assert.equal(meta(f).next_review,change.next);
 assert.equal(meta(f).提醒时间,null);
 assert.equal(meta(f).启用提醒,false);
});
test("题库视图按顺序列出全部题，日期筛选与到期复习独立",()=>{
 const rows=[{file:{path:"B"},fm:{practice_order:2,提醒时间:"2026-10-24 16:30",status:"未开始"}},{file:{path:"A"},fm:{practice_order:1,提醒时间:"2026-10-22 14:00",status:"完成",next_review:today}},{file:{path:"C"},fm:{practice_order:3,提醒时间:"2026-10-22 14:00",status:"学习中"}}];
 assert.deepEqual(Flow.scheduleRows(rows,today).map(r=>r.file.path),["A","B","C"]);
 assert.deepEqual(Flow.scheduleRows(rows,today,"today").map(r=>r.file.path),["C"]);assert.deepEqual(Flow.scheduleRows(rows,today,"review").map(r=>r.file.path),["A"]);
});
test("一次保存同步题目、当天勾选、日期，原文与未知属性保留，掌握不自动提高",async()=>{
 const {v,f,second,daily,io,change}=fixture(),original=Core.splitNote(f.content,codec).body;
 const r=await Flow.recordExercise({root,file:f,change,expectedSource:f.content,now,id:"first"},io);
 assert.equal(r.pending,false);assert.equal(meta(f).status,"完成");assert.equal(meta(f).first_studied,today);assert.equal(meta(f).last_practiced,today);assert.equal(meta(f).next_review,"2026-10-24");assert.equal(meta(f).mastery,"未验收");assert.deepEqual(meta(f).custom,{keep:[1,2]});assert.equal(meta(f).study_sync_pending,undefined);
 assert(Core.splitNote(f.content,codec).body.startsWith(original.trimEnd()));assert.equal(meta(daily).completed_count,1);assert.equal(meta(daily).status,"学习中");assert.equal(meta(daily).custom,"KEEP");assert(daily.content.includes("- [x] 第一题"));assert(daily.content.includes("- [ ] 代码示例"));
 await Flow.recordExercise({root,file:second,change,expectedSource:second.content,now},io);assert.equal(meta(daily).completed_count,2);assert.equal(meta(daily).status,"完成");
});
test("当天同步并发失败保留结果，重试不会重复追加学习记录",async()=>{
 const {v,f,daily,io,change}=fixture();let once=true;
 v.beforeProcess=file=>{if(file===daily&&once){once=false;file.content+="\n用户同时追加的内容\n";}};
 const r=await Flow.recordExercise({root,file:f,change,expectedSource:f.content,now,id:"retry"},io);
 assert.equal(r.pending,true);assert(meta(f).study_sync_pending);assert.equal((f.content.match(/\^study-retry/g)||[]).length,1);
 await assert.rejects(()=>Flow.recordExercise({root,file:f,change,expectedSource:f.content,now},io),/待同步/);
 await Flow.sync({root,file:f},io);await Flow.sync({root,file:f},io);
 assert.equal(meta(f).study_sync_pending,undefined);assert.equal((f.content.match(/\^study-retry/g)||[]).length,1);assert(daily.content.includes("用户同时追加"));assert.equal(meta(daily).completed_count,1);
});
test("未运行不能记完成，缺证据、未来日期、并发笔记、库外和归档均拒绝",async()=>{
 const {f,io,change}=fixture(),source=f.content;
 for(const invalid of [{...change,verified:false},{...change,answer:""},{...change,date:"2026-10-24"},{...change,next:"2026-02-30"},{...change,mastery:"能够应用",hint:"轻提示"}])await assert.rejects(()=>Flow.recordExercise({root,file:f,change:invalid,expectedSource:f.content,now},io));
 assert.equal(f.content,source);f.content+="\n用户新输入";
 await assert.rejects(()=>Flow.recordExercise({root,file:f,change,expectedSource:source,now},io),/新修改/);assert(f.content.endsWith("用户新输入"));
 const outside=io.vault.add("outside/ex.md",{type:"exercise"});await assert.rejects(()=>Flow.recordExercise({root,file:outside,change,expectedSource:outside.content,now},io),/只记录/);
 const archived=io.vault.add(root+"/06_刷题/题目/archived.md",{type:"exercise",archived:true});await assert.rejects(()=>Flow.recordExercise({root,file:archived,change,expectedSource:archived.content,now},io),/恢复/);
});
test("没有当天记录时创建练习记录，旧记录补记不覆盖较新日期与复习计划",async()=>{
 const {v,f,daily,io,change}=fixture();v.files.delete(daily.path);
 await Flow.recordExercise({root,file:f,change,expectedSource:f.content,now},io);assert(v.getAbstractFileByPath(daily.path));
 await Flow.recordExercise({root,file:f,change:{...change,date:"2026-10-22",next:"2026-10-22",complete:false},expectedSource:f.content,now},io);
 assert.equal(meta(f).first_studied,"2026-10-22");assert.equal(meta(f).last_practiced,today);assert.equal(meta(f).next_review,"2026-10-24");assert.equal(meta(f).status,"完成");
});
test("4 道旧题暂停新增，3 道恢复；排除今日、示例、取消和归档",async()=>{
 const rows=[1,2,3,4].map(n=>({file:{path:root+"/06_刷题/题目/"+n+".md"},fm:{assigned_date:"2026-10-22",status:"未开始"}}));
 let p=Flow.plan(rows,today);assert.equal(p.mode,"清理积压");assert.equal(p.newTarget,0);assert.equal(p.practice.length,2);
 rows[0].fm.status="完成";assert.equal(Flow.plan(rows,today).newTarget,2);
 rows.push({file:{path:"today.md"},fm:{assigned_date:today,status:"未开始"}},{file:{path:"archive.md"},fm:{assigned_date:"2026-10-01",archived:true}},{file:{path:"example.md"},fm:{assigned_date:"2026-10-01",is_example:true}},{file:{path:"cancel.md"},fm:{assigned_date:"2026-10-01",status:"取消"}});
 assert.equal(Flow.plan(rows,today).backlogCount,3);
});
test("准备积压日只引用旧题，重复调用沿用当天计划，不改分配或学习记录",async()=>{
 const v=new Vault();for(let n=1;n<=4;n++)v.add(root+"/06_刷题/题目/"+n+".md",{type:"exercise",status:"未开始",assigned_date:"2026-10-21",problem_url:"https://leetcode.cn/problems/two-sum/"});
 const io={vault:v,codec},before=v.getMarkdownFiles().map(f=>f.content);
 const r=await Flow.preparePlan({root,now},io);assert.equal(r.newTarget,0);assert.equal(meta(r.file).study_mode,"清理积压");assert.equal(meta(r.file).new_target,0);assert(r.file.content.includes("今天不分配新题"));
 assert.deepEqual(v.getMarkdownFiles().slice(0,4).map(f=>f.content),before);const text=r.file.content;
 const again=await Flow.preparePlan({root,now},io);assert.equal(again.existing,true);assert.equal(again.file.content,text);
});
test("章节逐项验收才通过，提供下一章方向，不推断掌握程度",async()=>{
 const {v,io,change}=fixture();const f=v.add(root+"/04_学习/Agent/第一章.md",{type:"learning",mastery:"未验收",status:"学习中",chapter_plan:{goals:["解释流程"],checks:["独立解释","实际演示"],next_title:"第二章 工具调用"},custom:"KEEP"});
 await assert.rejects(()=>Flow.recordChapter({root,file:f,change:{...change,checks:[true,false]},expectedSource:f.content,now},io),/逐项/);
 assert.equal(meta(f).chapter_passed,undefined);
 await Flow.recordChapter({root,file:f,change:{...change,checks:[true,true]},expectedSource:f.content,now},io);
 assert.equal(meta(f).chapter_passed,true);assert.equal(meta(f).chapter_passed_at,today);assert.equal(meta(f).status,"完成");assert.equal(meta(f).mastery,"未验收");assert.equal(Flow.chapterPlan(meta(f)).nextTitle,"第二章 工具调用");assert.equal(meta(f).custom,"KEEP");
});
class Element {
 constructor(tag="div",o={}){this.tag=tag;this.children=[];this.listeners={};this.value="";this.checked=false;this.text=o.text||"";this.attr=o.attr||{};}
 createEl(tag,o={}){const e=new Element(tag,o);this.children.push(e);return e;}
 createDiv(o={}){return this.createEl("div",o);}
 addEventListener(n,fn){this.listeners[n]=fn;}
 addClass(){}setText(t){this.text=t;}setAttr(k,v){this.attr[k]=v;}empty(){this.children=[];}focus(){}
}
class Modal{constructor(app){this.app=app;this.containerEl=new Element();this.contentEl=this.containerEl.createDiv();}close(){this.closed=true;}open(){this.onOpen();}}
const Views=require("./src/learning-views")({Modal,Notice:class{},MarkdownRenderChild:class{},Core,FlowCore:Flow,...codec});
test("安排学习表单使用通用提醒字段，失败保留输入；题库面板显示全部题与安排按钮",async()=>{
 const {v,f}=fixture(),calls=[];const plugin={app:{},updateExerciseSchedule:async(...args)=>calls.push(args)};
 const modal=new Views.ScheduleModal(plugin,f,f.content);modal.onOpen();modal.date.value="2026-10-24";modal.time.value="16:30";modal.enabled.checked=true;await modal.submit();assert.equal(calls[0][1].time,"16:30");assert.equal(modal.closed,true);
 const failed=new Views.ScheduleModal({...plugin,updateExerciseSchedule:async()=>{throw Error("冲突");}},f,f.content);failed.onOpen();failed.date.value="2026-10-25";await failed.submit();assert.equal(failed.date.value,"2026-10-25");assert.equal(failed.closed,undefined);
 const rows=[f,...Array.from({length:13},(_,i)=>v.add(root+"/06_刷题/题目/"+i+".md",{type:"exercise",status:"未开始",practice_order:i+2}))].map((file,i)=>({file,fm:{...meta(file),practice_order:i+1}}));
 const panelPlugin={settings:{root},app:{vault:v},exerciseRecords:()=>rows,exerciseBankMode:()=>true};
 const el=new Element(),panel=new Views.ExercisePanel(panelPlugin,el,root+"/06_刷题/刷题中心.md","center");panel.containerEl=el;panel.alive=true;await panel.render();
 const all=e=>[e,...e.children.flatMap(all)];assert.equal(all(el).filter(e=>e.tag==="h3").length,14);assert.equal(all(el).filter(e=>e.text==="安排学习").length,14);assert(all(el).some(e=>e.text==="全部题库"));
});
test("面试表单使用完整题目且说明实际复述",()=>{
 const v=new Vault(),f=v.add(root+"/04_学习/面试题库/Q.md",{type:"knowledge",note_kind:"interview_question",question:"请解释 GIL 与 asyncio"});
 const modal=new Views.SessionModal({app:{}},f,f.content);modal.onOpen();
 const all=e=>[e,...e.children.flatMap(all)];assert.equal(modal.question.value,"请解释 GIL 与 asyncio");assert(all(modal.contentEl).some(e=>e.text.includes("实际复述或演示")));assert(all(modal.contentEl).some(e=>e.text==="本题回答完成"));
});
test("统一表单只提交一次完整记录，保存失败时保留输入",async()=>{
 const {f,change}=fixture(),calls=[];const plugin={app:{},recordLearning:async(...args)=>{calls.push(args);return {pending:false};}};
 const modal=new Views.SessionModal(plugin,f,f.content);modal.onOpen();modal.answer.value="实际运行通过";modal.result.value="complete";modal.verified.checked=true;await modal.submit();
 assert.equal(calls.length,1);assert.equal(calls[0][1].answer,"实际运行通过");assert.equal(calls[0][1].complete,true);assert.equal(calls[0][1].mastery,"");assert.equal(modal.closed,true);
 const failed=new Views.SessionModal({...plugin,recordLearning:async()=>{throw Error("并发冲突");}},f,f.content);failed.onOpen();failed.answer.value="我的原始代码";await failed.submit();assert.equal(failed.answer.value,"我的原始代码");assert.equal(failed.closed,undefined);assert.equal(failed.error.text,"并发冲突");
});
test("实际章节面板展示目标与标准，只有验收通过后显示下一章入口",async()=>{
 const {v,io}=fixture();
 const next=v.add(root+"/04_学习/Agent/第二章.md",{type:"learning",topic:"Agent"});
 const chapter=v.add(root+"/04_学习/Agent/第一章.md",{type:"learning",topic:"Agent",mastery:"未验收",chapter_plan:{goals:["说明目标"],checks:["实际验证"],next_title:"第二章",next:Core.parentLink(next.path)}});
 const opened=[],recorded=[];
 const plugin={settings:{root},app:{vault:v,metadataCache:{getFileCache:f=>({frontmatter:meta(f),headings:[]}),getFirstLinkpathDest:io.resolve},workspace:{openLinkText:path=>opened.push(path)}},openLearningRecord:f=>recorded.push(f)};
 const StudyViews=require("./src/study-views")({Modal,Notice:class{},MarkdownRenderChild:class{constructor(el){this.containerEl=el;}},TFile:File,Core,StudyCore:require("./src/study-core")(Core),FlowCore:Flow,...codec});
 const panel=new StudyViews.StudyPanel(plugin,new Element(),chapter.path,"note");
 Object.assign(panel,{heading:new Element(),sub:new Element(),actions:new Element(),body:new Element()});
 const all=e=>[e,...e.children.flatMap(all)];
 panel.renderNote();assert(all(panel.body).some(e=>e.text==="说明目标"));assert(all(panel.body).some(e=>e.text==="实际验证"));assert(!all(panel.body).some(e=>e.text==="进入下一章 →"));
 all(panel.actions).find(e=>e.text==="记录本次学习").listeners.click();assert.equal(recorded[0],chapter);
 chapter.content=chapter.content.replace("mastery: 未验收","chapter_passed: true\nmastery: 未验收");
 panel.renderNote();const enter=all(panel.body).find(e=>e.text==="进入下一章 →");assert(enter);enter.listeners.click();assert.equal(opened[0],next.path);
});
