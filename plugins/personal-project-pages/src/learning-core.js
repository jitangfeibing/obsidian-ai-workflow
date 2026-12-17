"use strict";
module.exports = function learningCore(Core) {
  const HINTS = ["无提示", "轻提示", "步骤提示", "对照完整题解", "AI 完整示例"];
  const MASTERY = ["未验收", "有提示完成", "独立解释", "能够应用"];
  const STOPPED = new Set(["完成", "已完成", "取消", "已取消", "done", "completed", "cancelled", "canceled"]);
  function day(value) {
    if (value instanceof Date) value = value.toISOString().slice(0, 10);
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
    const d = new Date(value + "T00:00:00Z");
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value ? value : "";
  }
  function scoped(file, fm, root, type) {
    return file?.extension === "md" && fm?.type === type && fm.is_example !== true &&
      file.path.startsWith(root + (type === "exercise" ? "/06_刷题/题目/" : "/04_学习/")) &&
      !Core.isTemplate(file.path) && !file.path.split("/").some(p => p.startsWith(".") || /^99_迁移/.test(p));
  }
  function collect(files, meta, root) {
    return files.map(file => ({file, fm: meta(file) || {}})).filter(r => scoped(r.file, r.fm, root, "exercise") && r.fm.archived !== true);
  }
  function plan(records, today, threshold = 4) {
    if (!day(today)) throw new Error("学习日期无效。");
    const live = records.filter(r => r.fm.archived !== true && r.fm.is_example !== true);
    const backlog = live.filter(r => day(r.fm.assigned_date) && day(r.fm.assigned_date) < today && !STOPPED.has(String(r.fm.status).toLowerCase()))
      .sort((a,b) => day(a.fm.assigned_date).localeCompare(day(b.fm.assigned_date)) || a.file.path.localeCompare(b.file.path));
    const reviews = live.filter(r => day(r.fm.next_review) && day(r.fm.next_review) <= today && !["取消","已取消"].includes(r.fm.status))
      .sort((a,b) => day(a.fm.next_review).localeCompare(day(b.fm.next_review)) || a.file.path.localeCompare(b.file.path));
    const catchup = backlog.length >= threshold;
    const practice = catchup ? backlog.slice(0, 2) : live.filter(r => day(r.fm.assigned_date) === today);
    return {mode: catchup ? "清理积压" : "每日新题", newTarget: catchup ? 0 : 2, backlogCount: backlog.length,
      practice, reviews: reviews.filter(r => !practice.some(x => x.file.path === r.file.path)).slice(0,2)};
  }
  const pack = (fm, body, codec) => "---\n" + codec.stringifyYaml(fm).trimEnd() + "\n---\n" + body;
  const dailyPath = (root, date) => root + "/06_刷题/每日/" + date + " 每日两题.md";
  async function bankMode(root,io) {
    const center=io.vault.getAbstractFileByPath(root+"/06_刷题/刷题中心.md");
    return Boolean(center&&Core.splitNote(await io.vault.read(center),io.codec).fm.practice_mode==="题库计划");
  }
  function scheduleParts(fm) {
    const raw=typeof fm.提醒时间==="string"?fm.提醒时间:"",m=raw.match(/^(\d{4}-\d{2}-\d{2})[ T]([0-2]\d:[0-5]\d)$/);
    return m&&day(m[1])&&/^([01]\d|2[0-3]):[0-5]\d$/.test(m[2])?{date:m[1],time:m[2]}:{date:"",time:""};
  }
  function scheduleRows(records,today,tab="all") {
    return records.filter(r=>r.fm.archived!==true&&r.fm.is_example!==true&&!new Set(["取消","已取消","cancelled","canceled"]).has(String(r.fm.status).toLowerCase()))
      .filter(r=>tab==="today"?(scheduleParts(r.fm).date&&scheduleParts(r.fm).date<=today&&!STOPPED.has(String(r.fm.status).toLowerCase())):tab==="review"?day(r.fm.next_review)&&day(r.fm.next_review)<=today:true)
      .sort((a,b)=>Number(a.fm.practice_order||99999)-Number(b.fm.practice_order||99999)||a.file.path.localeCompare(b.file.path,"zh-CN"));
  }
  async function updateSchedule(options,io) {
    const {root,file,expectedSource,change}=options;assertCurrent(file,expectedSource,io);
    if(typeof change.date!=="string"||(change.date&&!day(change.date))||(change.date&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(change.time))||typeof change.enabled!=="boolean")throw new Error("请填写有效的学习日期、24 小时时间及提醒开关。");
    return io.vault.process(file,current=>{
      if(current!==expectedSource)throw new Error("笔记已有新修改，请重新打开；本次输入仍保留。");
      const doc=Core.splitNote(current,io.codec),fm={...doc.fm};
      if(!scoped(file,fm,root,"exercise"))throw new Error("请选择题库内的实际算法题。");writable(fm);
      fm.提醒时间=change.date?change.date+" "+change.time:null;fm.启用提醒=Boolean(change.date&&change.enabled);fm.重复规则="不重复";
      return pack(fm,doc.body,io.codec);
    });
  }
  function validate(change, today) {
    if (!day(change.date) || change.date > today) throw new Error("实际学习日期应为今天或过去的有效日期。");
    if (typeof change.next !== "string" || (change.next && (!day(change.next) || change.next < change.date))) throw new Error("下次复习应为本次学习当天或之后的日期，或留空。");
    for (const key of ["question", "answer"]) if (typeof change[key] !== "string" || !change[key].trim() || change[key].length > 50000) throw new Error("请填写本次练习内容及实际回答、代码或结果（每项最多 50000 字）。");
    if (!HINTS.includes(change.hint)) throw new Error("请选择本次提示程度。");
    if (change.mastery && !MASTERY.includes(change.mastery)) throw new Error("请选择有效的掌握程度，或保持原值。");
    if (change.mastery === "能够应用" && (!change.verified || change.hint !== "无提示")) throw new Error("能够应用需要本次无提示、实际验证的证据。");
    if (typeof change.complete !== "boolean" || typeof change.verified !== "boolean") throw new Error("请明确本次结果与验证情况。");
    if (typeof change.feedback !== "string" || change.feedback.length > 50000) throw new Error("反馈请控制在 50000 字以内。");
  }
  function history(body, change, id, label) {
    return body.trimEnd() + "\n\n## " + label + " · " + change.date + "\n\n记录来源：用户填写。提示程度：" + change.hint + "。\n\n" +
      "### 本次练习\n\n" + change.question + "\n\n### 实际回答、代码或结果\n\n" + change.answer + "\n\n" +
      "实际运行或验证：" + (change.verified ? "用户确认已验证" : "尚未验证") + "。本次结果：" + (change.complete ? "用户确认完成" : "继续学习") + "。\n" +
      (change.feedback.trim() ? "\n### 卡点与下一步\n\n" + change.feedback + "\n" : "") + "\n^study-" + id + "\n";
  }
  function assertCurrent(file, source, io) {
    if (!file || io.vault.getAbstractFileByPath(file.path) !== file) throw new Error("笔记已移动或删除，请重新打开。");
    if (typeof source !== "string") throw new Error("缺少笔记快照，请重新打开。");
  }
  function writable(fm) {
    if (fm.archived === true || ["取消","已取消"].includes(fm.status)) throw new Error("请先恢复笔记，再记录学习。");
    if (fm.active_session_id || fm.active_session_started_at) throw new Error("请先暂停或结束当前计时，再记录学习。");
  }
  function dates(fm, change, review) {
    for (const key of ["first_studied", "last_practiced", "last_review"]) if (fm[key] && !day(fm[key])) throw new Error("原学习日期无效，请先核对 " + key + "。");
    fm.first_studied = day(fm.first_studied) && day(fm.first_studied) < change.date ? day(fm.first_studied) : change.date;
    fm.last_practiced = day(fm.last_practiced) > change.date ? day(fm.last_practiced) : change.date;
    if (review) fm.last_review = day(fm.last_review) > change.date ? day(fm.last_review) : change.date;
    // A backfilled old session must not replace a newer review plan.
    if (!day(fm.last_study_date) || change.date >= day(fm.last_study_date)) {
      fm.next_review = change.next || null;
      fm.last_study_date = change.date;
      if (change.mastery) fm.mastery = change.mastery;
    }
  }
  function entries(body, sourcePath, root, resolve) {
    const result = []; let fence = null;
    const lines = body.split("\n");
    lines.forEach((line, index) => {
      const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
      if (f) { if (!fence) fence = f[1]; else if (f[1][0] === fence[0] && f[1].length >= fence.length) fence = null; return; }
      if (fence || !/^\s*[-*] \[[ xX]\] /.test(line)) return;
      const paths = [...line.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)]
        .map(m => resolve(m[1], sourcePath)).filter(f => f && f.path.startsWith(root + "/06_刷题/题目/"));
      const unique = [...new Set(paths.map(f => f.path))];
      if (unique.length === 1) result.push({index, path: unique[0], checked: /^\s*[-*] \[[xX]\]/.test(line)});
    });
    return {lines, result};
  }
  async function folders(vault, path) {
    let current = "";
    for (const part of path.split("/").slice(0,-1)) {
      current = current ? current + "/" + part : part;
      const old = vault.getAbstractFileByPath(current);
      if (old && !Array.isArray(old.children)) throw new Error("目录位置被文件占用。");
      if (!old) { try { await vault.createFolder(current); } catch(e) { if (!Array.isArray(vault.getAbstractFileByPath(current)?.children)) throw e; } }
    }
  }
  async function sync(options, io) {
    const {file, root} = options;
    const source = await io.vault.read(file), parsed = Core.splitNote(source, io.codec), pending = parsed.fm.study_sync_pending;
    if (!pending) return {pending: false};
    if (!scoped(file, parsed.fm, root, "exercise") || !day(pending.date) || typeof pending.complete !== "boolean" || pending.path !== dailyPath(root, pending.date)) throw new Error("待同步记录格式异常，请核对后重试。");
    let daily = io.vault.getAbstractFileByPath(pending.path);
    if (!daily) {
      await folders(io.vault, pending.path);
      const body = "\n```personal-exercise\ndaily\n```\n\n# " + pending.date + " 每日练习\n\n## 今日练习\n\n- [ ] " + file.basename + "：" + Core.parentLink(file.path) + "\n";
      try { daily = await io.vault.create(pending.path, pack({type:"exercise_daily",archived:false,created:pending.date,study_date:pending.date,status:"学习中",study_mode:"学习记录",new_target:0}, body, io.codec)); }
      catch(e) { daily = io.vault.getAbstractFileByPath(pending.path); if (!daily) throw e; }
    }
    const expected = await io.vault.read(daily);
    await io.vault.process(daily, current => {
      if (current !== expected) throw new Error("当天记录刚有新修改，请重试同步；学习结果已保留。");
      const doc = Core.splitNote(current, io.codec), fm = {...doc.fm};
      if (fm.type !== "exercise_daily" || fm.archived === true || day(fm.study_date) !== pending.date) throw new Error("当天记录类型、日期或归档状态不匹配，请核对；学习结果已保留。");
      const linked = entries(doc.body, daily.path, root, io.resolve);
      const matches = linked.result.filter(e => e.path === file.path);
      if (matches.length > 1) throw new Error("当天记录重复引用本题，请保留一个练习勾选后重试同步。");
      let body;
      if (matches.length === 1) {
        const at = matches[0].index;
        linked.lines[at] = linked.lines[at].replace(/^(\s*[-*] \[)[ xX](\])/, (_,a,b) => a + (pending.complete ? "x" : " ") + b);
        body = linked.lines.join("\n");
      } else body = doc.body.trimEnd() + "\n\n## 追加练习\n\n- [" + (pending.complete ? "x" : " ") + "] " + file.basename + "：" + Core.parentLink(file.path) + "\n";
      const all = entries(body, daily.path, root, io.resolve).result;
      fm.completed_count = all.filter(e => e.checked).length;
      fm.status = all.length && fm.completed_count === all.length ? "完成" : "学习中";
      return pack(fm, body, io.codec);
    });
    await io.vault.process(file, current => {
      const doc = Core.splitNote(current, io.codec), fm = {...doc.fm};
      if (fm.study_sync_pending?.id === pending.id) delete fm.study_sync_pending;
      return pack(fm, doc.body, io.codec);
    });
    return {pending:false, daily};
  }
  async function recordExercise(options, io) {
    const {file, root, expectedSource, change} = options, today = Core.localDate(options.now || new Date());
    validate(change, today); assertCurrent(file, expectedSource, io);
    if (change.complete && !change.verified) throw new Error("完成练习需要本次实际运行或提交结果，请确认已验证。");
    const bank=await bankMode(root,io);
    const id = options.id || Date.now().toString(36) + Math.random().toString(36).slice(2,10);
    await io.vault.process(file, current => {
      if (current !== expectedSource) throw new Error("笔记已有新修改，请重新打开；本次输入仍保留。");
      const doc = Core.splitNote(current, io.codec), fm = {...doc.fm};
      if (!scoped(file, fm, root, "exercise")) throw new Error("只记录刷题目录内的实际题目。");
      writable(fm);
      if (fm.study_sync_pending) throw new Error("上一条学习结果待同步，请先同步当天记录。");
      const review = Boolean(day(fm.first_studied) && day(fm.first_studied) < change.date);
      dates(fm, change, review);
      if (change.complete) fm.status = "完成";
      else if (!["完成","已完成"].includes(fm.status)) fm.status = "学习中";
      if(bank&&change.date>=day(fm.last_study_date)){
        const time = scheduleParts(fm).time;
        if(change.next && time)fm.提醒时间=change.next+" "+time;
        else if(change.complete)fm.启用提醒=false;
      }
      if(!bank)fm.study_sync_pending = {id,date:change.date,path:dailyPath(root,change.date),complete:change.complete};
      return pack(fm, history(doc.body,change,id,review ? "复习记录" : "本次学习"), io.codec);
    });
    if(bank)return {pending:false,bank:true};
    try { return await sync({file,root},io); }
    catch(error) { return {pending:true, message:"学习结果已保存，当天记录待同步：" + error.message}; }
  }
  function chapterPlan(fm) {
    const p = fm.chapter_plan && typeof fm.chapter_plan === "object" ? fm.chapter_plan : {};
    return {goals:Array.isArray(p.goals) ? p.goals.filter(x=>typeof x==="string") : [], checks:Array.isArray(p.checks) ? p.checks.filter(x=>typeof x==="string") : [], next:typeof p.next==="string" ? p.next : "", nextTitle:typeof p.next_title==="string" ? p.next_title : ""};
  }
  async function recordInterview(options,io) {
    const {file,root,expectedSource,change}=options;
    validate(change,Core.localDate(options.now||new Date()));assertCurrent(file,expectedSource,io);
    if(change.complete&&!change.verified)throw new Error("请先实际复述或演示，并确认本次结果已经验证。");
    return io.vault.process(file,current=>{
      if(current!==expectedSource)throw new Error("笔记已有新修改，请重新打开；本次输入仍保留。");
      const doc=Core.splitNote(current,io.codec),fm={...doc.fm};
      if(!scoped(file,fm,root,"knowledge")||fm.note_kind!=="interview_question")throw new Error("请选择实际面试题笔记。");
      writable(fm);dates(fm,change,Boolean(day(fm.first_studied)&&day(fm.first_studied)<change.date));
      if(change.complete)fm.status="完成";else if(!["完成","已完成"].includes(fm.status))fm.status="学习中";
      return pack(fm,history(doc.body,change,options.id||Date.now().toString(36)+Math.random().toString(36).slice(2,8),"面试作答与回顾"),io.codec);
    });
  }
  async function recordChapter(options, io) {
    const {file, root, expectedSource, change} = options;
    validate(change, Core.localDate(options.now || new Date())); assertCurrent(file,expectedSource,io);
    return io.vault.process(file, current => {
      if (current !== expectedSource) throw new Error("笔记已有新修改，请重新打开；本次输入仍保留。");
      const doc = Core.splitNote(current,io.codec), fm={...doc.fm};
      if (!scoped(file,fm,root,"learning")) throw new Error("只记录学习目录内的实际章节。");
      writable(fm); const p=chapterPlan(fm);
      if (change.complete && (!change.verified || !p.checks.length || !Array.isArray(change.checks) || change.checks.length!==p.checks.length || !change.checks.every(v=>v===true))) throw new Error("请按本章验收标准逐项验证，并留下实际证据。");
      dates(fm,change,Boolean(day(fm.first_studied) && day(fm.first_studied)<change.date));
      if (change.complete) { fm.chapter_passed=true;fm.chapter_passed_at=change.date;fm.status="完成"; }
      else if (fm.chapter_passed!==true) fm.status="学习中";
      return pack(fm,history(doc.body,change,options.id || Date.now().toString(36)+Math.random().toString(36).slice(2,8),"章节学习与验收"),io.codec);
    });
  }
  async function preparePlan(options,io) {
    const {root}=options,today=Core.localDate(options.now||new Date()),path=dailyPath(root,today);
    if(await bankMode(root,io))return {bank:true,file:io.vault.getAbstractFileByPath(root+"/06_刷题/刷题中心.md")};
    const existing=io.vault.getAbstractFileByPath(path);
    if(existing){
      const doc=Core.splitNote(await io.vault.read(existing),io.codec);
      if(doc.fm.type!=="exercise_daily"||doc.fm.archived===true||day(doc.fm.study_date)!==today)throw new Error("当天记录类型或日期异常，请先核对；未分配新题。");
      return {existing:true,file:existing,mode:doc.fm.study_mode||"每日新题"};
    }
    const rows=[];
    for(const file of io.vault.getMarkdownFiles()) {
      if(!file.path.startsWith(root+"/06_刷题/题目/")||file.extension!=="md")continue;
      const doc=Core.splitNote(await io.vault.read(file),io.codec);
      if(scoped(file,doc.fm,root,"exercise")&&doc.fm.archived!==true)rows.push({file,fm:doc.fm});
    }
    const selected=plan(rows,today);
    if(selected.mode!=="清理积压")return {...selected,file:null};
    let body="\n```personal-exercise\ndaily\n```\n\n# "+today+" 每日练习\n\n今天先清理积压：以前未完成 "+selected.backlogCount+" 道，达到 4 道阈值，今天不分配新题。\n\n## 今日练习\n\n";
    for(const r of selected.practice){
      const url=typeof r.fm.problem_url==="string"&&/^https:\/\/leetcode\.cn\/problems\/[a-z0-9-]+\/$/.test(r.fm.problem_url)?"[去力扣做题]("+r.fm.problem_url+") · ":"";
      body+="- [ ] "+r.file.basename+"："+url+Core.parentLink(r.file.path)+"\n";
    }
    body+="\n## 到期复习（额外，可选）\n\n";
    body+=selected.reviews.length?selected.reviews.map(r=>"- "+Core.parentLink(r.file.path)).join("\n")+"\n":"目前没有额外的到期复习。\n";
    body+="\n## 今日反馈\n\n练习后点击「记录本次学习」，保存真实结果并同步勾选和复习安排。\n";
    await folders(io.vault,path);
    // Creating must fail rather than replace a plan created concurrently.
    const file=await io.vault.create(path,pack({type:"exercise_daily",archived:false,created:today,study_date:today,status:"未开始",study_mode:"清理积压",new_target:0,allocation_complete:true,backlog_at_plan:selected.backlogCount},body,io.codec));
    return {...selected,file};
  }
  return {HINTS,MASTERY,day,scoped,collect,plan,dailyPath,entries,recordExercise,recordChapter,recordInterview,sync,chapterPlan,preparePlan,bankMode,scheduleParts,scheduleRows,updateSchedule};
};
