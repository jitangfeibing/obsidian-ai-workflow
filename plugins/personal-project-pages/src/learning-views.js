"use strict";
module.exports = function learningViews({Modal, Notice, MarkdownRenderChild, Core, FlowCore, parseYaml, stringifyYaml}) {
  const codec={parseYaml,stringifyYaml};
  const button=(el,text,action,primary=false)=>{const b=el.createEl("button",{text,cls:"pw-button"+(primary?" pw-primary":"")});b.addEventListener("click",action);return b;};
  function field(el,label,tag="input",value="") {
    const wrap=el.createEl("label",{cls:"ps-field"});wrap.createEl("span",{text:label});
    const input=wrap.createEl(tag,{attr:{"aria-label":label}});input.value=value;return input;
  }
  function choices(input,values,selected) {for(const [value,text] of values)input.createEl("option",{text,attr:{value}});input.value=selected;}
  function check(el,label) {const wrap=el.createEl("label",{cls:"lf-check"});const input=wrap.createEl("input",{attr:{type:"checkbox"}});wrap.createEl("span",{text:label});return input;}
  function tomorrow(date) {return new Date(Date.parse(date+"T00:00:00Z")+86400000).toISOString().slice(0,10);}
  class SessionModal extends Modal {
    constructor(plugin,file,source) {super(plugin.app);Object.assign(this,{plugin,file,source});this.fm=Core.splitNote(source,codec).fm;this.chapter=this.fm.type==="learning";this.interview=this.fm.note_kind==="interview_question";this.bank=this.fm.type==="exercise"&&plugin.exerciseBankMode?.()===true;}
    onOpen() {
      this.containerEl.addClass("ps-modal");this.containerEl.addClass("pw-modal");
      if(this.fm.study_sync_pending){this.pending();return;}
      this.contentEl.createEl("h2",{text:"记录本次学习"});this.contentEl.createEl("p",{text:this.file.basename,cls:"pw-muted"});
      const today=Core.localDate();
      this.date=field(this.contentEl,"实际学习日期","input",today);this.date.type="date";this.date.max=today;
      this.question=field(this.contentEl,"本次练习或解释的问题","textarea",this.interview?(this.fm.question||this.file.basename):this.file.basename);
      this.answer=field(this.contentEl,"实际回答、代码、运行或提交结果","textarea");this.answer.rows=8;
      this.answer.placeholder="保留真实结果和代码；未运行时如实写明。";
      this.hint=field(this.contentEl,"提示程度","select");choices(this.hint,FlowCore.HINTS.map(x=>[x,x]),"无提示");
      this.result=field(this.contentEl,"本次结果","select");choices(this.result,[["continue","继续学习"],["complete",this.chapter?"本章验收通过":this.interview?"本题回答完成":"本次练习完成"]],"continue");
      this.verified=check(this.contentEl,this.interview?"我已实际复述或演示，并按要点核对；不是只读过参考资料。":"上述结果已经实际验证（运行、提交或按验收要求实际演示），不是仅看懂题解。");
      this.criteria=[];
      if(this.chapter) {
        this.contentEl.createEl("h3",{text:"本章验收标准"});
        const p=FlowCore.chapterPlan(this.fm);
        for(const text of p.checks)this.criteria.push(check(this.contentEl,text));
        if(!p.checks.length)this.contentEl.createEl("p",{text:"本章尚未配置验收标准，可记录学习结果，补齐标准后再确认通过。",cls:"pw-muted"});
      }
      this.mastery=field(this.contentEl,"掌握程度（自行评估，不自动提高）","select");choices(this.mastery,[["","保持原值："+(this.fm.mastery||"未验收")],...FlowCore.MASTERY.map(x=>[x,x])],"");
      const prior=FlowCore.day(this.fm.next_review);
      this.next=field(this.contentEl,"下次复习日期","input",prior>=today?prior:tomorrow(today));this.next.type="date";
      this.feedback=field(this.contentEl,"卡点与下一步（可选）","textarea");
      this.contentEl.createEl("p",{text:this.chapter?"保存回答与验收依据，同时更新实际学习日期和复习安排。验收通过后，章节页会显示下一章入口。":this.interview?"保存原始作答、提示程度、卡点和复习安排。面试题独立积累，不计入算法每日两题。":this.bank?"保存本题真实结果与复习日期，题库状态随即更新；已设时刻会用于下次复习，不创建每日两题文件。":"保存题目结果、更新状态和复习日期，并同步该日练习勾选。无需再逐处修改；留空复习日期会取消旧安排。",cls:"pw-muted"});
      this.error=this.contentEl.createDiv({cls:"pph-error",attr:{"aria-live":"polite"}});
      const actions=this.contentEl.createDiv({cls:"pw-actions"});this.save=button(actions,"保存本次学习",()=>{void this.submit();},true);button(actions,"取消",()=>this.close());
      this.answer.focus();
    }
    pending(message="学习结果已保存，尚需同步当天记录。重试只同步勾选，不会重复追加学习内容。") {
      this.contentEl.empty();this.contentEl.createEl("h2",{text:"同步当天记录"});this.contentEl.createEl("p",{text:message});
      this.error=this.contentEl.createDiv({cls:"pph-error",attr:{"aria-live":"polite"}});
      this.save=button(this.contentEl,"重试同步",async()=>{
        if(this.busy)return;this.busy=true;this.save.disabled=true;
        try {await this.plugin.syncExercise(this.file);this.close();new Notice("当天记录已同步。");}
        catch(e){this.error.setText(e.message||String(e));}
        finally{this.busy=false;this.save.disabled=false;}
      },true);button(this.contentEl,"稍后处理",()=>this.close());
    }
    async submit() {
      if(this.busy)return;this.busy=true;this.save.disabled=true;this.error.setText("");
      const change={date:this.date.value,question:this.question.value,answer:this.answer.value,hint:this.hint.value,complete:this.result.value==="complete",verified:this.verified.checked,mastery:this.mastery.value,next:this.next.value,feedback:this.feedback.value,checks:this.criteria.map(x=>x.checked)};
      try {
        const result=await this.plugin.recordLearning(this.file,change,this.source);
        if(result?.pending)this.pending(result.message);
        else {this.close();new Notice(this.chapter||this.interview||this.bank?"学习结果与复习安排已保存。":"题目结果、当天勾选与复习安排已同步。");}
      }catch(e){this.error.setText(e.message||String(e));}
      finally{this.busy=false;this.save.disabled=false;}
    }
    onClose(){this.contentEl.empty();}
  }
  class PickModal extends Modal {
    constructor(plugin){super(plugin.app);this.plugin=plugin;}
    onOpen(){
      this.contentEl.createEl("h2",{text:"选择本次学习的题目"});
      const rows=this.plugin.exerciseRecords().sort((a,b)=>String(b.fm.assigned_date||"").localeCompare(String(a.fm.assigned_date||""))||a.file.path.localeCompare(b.file.path));
      if(!rows.length){this.contentEl.createEl("p",{text:"当前没有题目，请先准备今日练习。"});return;}
      const select=field(this.contentEl,"题目","select");choices(select,rows.map(r=>[r.file.path,r.file.basename+" · "+(r.fm.status||"未开始")]),rows[0].file.path);
      button(this.contentEl,"记录本次学习",()=>{const f=this.plugin.app.vault.getAbstractFileByPath(select.value);this.close();void this.plugin.openLearningRecord(f);},true);
    }
    onClose(){this.contentEl.empty();}
  }
  class ScheduleModal extends Modal {
    constructor(plugin,file,source){super(plugin.app);Object.assign(this,{plugin,file,source});this.fm=Core.splitNote(source,codec).fm;}
    onOpen(){
      this.contentEl.createEl("h2",{text:"安排学习 · "+this.file.basename});
      const at=FlowCore.scheduleParts(this.fm);
      this.date=field(this.contentEl,"下次提醒日期","input",at.date);this.date.type="date";
      this.time=field(this.contentEl,"提醒时间（北京时间）","input",at.time||"");this.time.type="time";
      this.enabled=check(this.contentEl,"启用本题微信提醒");this.enabled.checked=this.fm.启用提醒===true;
      this.contentEl.createEl("p",{text:"与其他笔记共用「启用提醒、提醒时间、重复规则」。日期留空会清除安排并关闭提醒。发送通知需要另配服务。保存学习结果时，下次复习会沿用这个时间。",cls:"pw-muted"});
      this.error=this.contentEl.createDiv({cls:"pph-error"});
      this.save=button(this.contentEl,"保存安排",()=>{void this.submit();},true);button(this.contentEl,"取消",()=>this.close());
    }
    async submit(){if(this.busy)return;this.busy=true;this.save.disabled=true;try{await this.plugin.updateExerciseSchedule(this.file,{date:this.date.value,time:this.time.value,enabled:this.enabled.checked},this.source);this.close();new Notice("学习安排已保存。");}catch(e){this.error.setText(e.message||String(e));}finally{this.busy=false;this.save.disabled=false;}}
    onClose(){this.contentEl.empty();}
  }
  class ExercisePanel extends MarkdownRenderChild {
    constructor(plugin,el,path,mode){super(el);Object.assign(this,{plugin,path,mode});this.generation=0;this.tab="all";}
    onload(){
      this.alive=true;
      for(const name of ["changed","resolved"])this.registerEvent(this.plugin.app.metadataCache.on(name,()=>this.queue()));
      for(const name of ["rename","delete"])this.registerEvent(this.plugin.app.vault.on(name,()=>this.queue()));
      this.registerInterval(window.setInterval(()=>this.queue(),60000));this.queue();
    }
    onunload(){this.alive=false;this.generation++;window.clearTimeout(this.timer);}
    queue(){window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>{void this.render().catch(e=>{if(this.alive)this.containerEl.setText("练习入口暂不可用："+e.message);});},100);}
    async render(){
      const generation=++this.generation, root=this.plugin.settings.root, today=Core.localDate(), rows=this.plugin.exerciseRecords();
      const file=this.plugin.app.vault.getAbstractFileByPath(this.path);
      const bank=this.plugin.exerciseBankMode?.()===true;
      let chosen=[],mode="",date=today;
      if(this.mode==="note")chosen=rows.filter(r=>r.file===file);
      else if(bank&&this.mode==="center")chosen=FlowCore.scheduleRows(rows,today,this.tab);
      else {
        const daily=this.mode==="daily"?file:this.plugin.app.vault.getAbstractFileByPath(FlowCore.dailyPath(root,today));
        if(daily){
          const source=await this.plugin.app.vault.read(daily), doc=Core.splitNote(source,codec);
          if(doc.fm.type==="exercise_daily"&&doc.fm.archived!==true){
            mode=String(doc.fm.study_mode||"每日新题");date=FlowCore.day(doc.fm.study_date)||today;
            const linked=FlowCore.entries(doc.body,daily.path,root,(target,from)=>this.plugin.app.metadataCache.getFirstLinkpathDest(target,from)).result;
            chosen=rows.filter(r=>linked.some(e=>e.path===r.file.path));
          }
        }else chosen=rows.filter(r=>FlowCore.day(r.fm.assigned_date)===today);
      }
      if(!this.alive||generation!==this.generation)return;
      const el=this.containerEl;el.empty();el.addClass("pph-workspace");el.addClass("ps-workspace");
      const header=el.createDiv({cls:"pw-header"});header.createEl("h2",{text:this.mode==="note"?"本题学习记录":bank&&this.mode==="center"?"算法题库 · 按计划学习":date+" · "+(mode||"今日练习")});
      const actions=header.createDiv({cls:"pw-actions"});
      if(this.mode!=="note")button(actions,"记录本次学习",()=>new PickModal(this.plugin).open(),true);
      const p=FlowCore.plan(rows,today);
      if(bank&&this.mode==="center"){
        const tabs=el.createDiv({cls:"pw-actions"});for(const [key,label] of [["all","全部题库"],["today","今日与逾期"],["review","到期复习"]])button(tabs,label,()=>{this.tab=key;void this.render();},this.tab===key);
        el.createEl("p",{text:"题目已在库中；打开任一题练习，或点「安排学习」修改日期、时间与提醒。完成后记录真实结果，不等待 AI 每天更新。",cls:"pw-muted"});
      }else if(this.mode==="center")el.createEl("p",{text:"以前未完成 "+p.backlogCount+" 道；达到 4 道时，下一次安排先补旧题与复习，暂停新增。已有当天计划保持。",cls:"pw-muted"});
      if(!chosen.length)el.createEl("p",{text:bank?"这个视图目前没有题目，可切换「全部题库」自由练习。":"当前没有可显示的练习。可手动准备今日计划或记录已经练习的题目。",cls:"pw-muted"});
      const grid=el.createDiv({cls:"pw-grid"});
      for(const r of chosen){
        const card=grid.createEl("article",{cls:"pw-card"});card.createEl("h3",{text:r.file.basename});
        card.createEl("p",{text:(r.fm.status||"未开始")+" · "+(r.fm.mastery||"未验收")+" · 下次复习 "+(FlowCore.day(r.fm.next_review)||"未安排"),cls:"pw-muted"});
        if(bank){const at=FlowCore.scheduleParts(r.fm);card.createEl("p",{text:"下次提醒："+(at.date?at.date+" "+at.time:"未安排，自由练习")+" · 微信提醒"+(r.fm.启用提醒===true?"已开":"已关"),cls:"pw-muted"});}
        const controls=card.createDiv({cls:"pw-actions"});
        if(typeof r.fm.problem_url==="string"&&/^https:\/\/leetcode\.cn\/problems\/[a-z0-9-]+\/$/.test(r.fm.problem_url))controls.createEl("a",{text:"去力扣做题 ↗",attr:{href:r.fm.problem_url,target:"_blank",rel:"noopener noreferrer"},cls:"pw-button"});
        button(controls,r.fm.study_sync_pending?"同步当天记录":"记录本次学习",()=>{void this.plugin.openLearningRecord(r.file);},true);
        if(bank)button(controls,"安排学习",()=>{void this.plugin.app.vault.read(r.file).then(source=>new ScheduleModal(this.plugin,r.file,source).open()).catch(e=>new Notice(e.message||String(e)));});
        if(this.mode!=="note")button(controls,"打开笔记",()=>{void this.plugin.app.workspace.openLinkText(r.file.path,this.path,false);});
      }
    }
  }
  return {SessionModal,PickModal,ExercisePanel,ScheduleModal};
};
