// Node 22+ · no npm dependencies. --html-only writes standalone pages for Playwright.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root,'docs/assets/showcase');
const banner = readFileSync(join(root,'plugins/personal-project-pages/plugin/assets/forest-banner.png'),'base64');
const width = 1280, height = 750, dpr = 2;
const violet='#bda1ff', mint='#6ddfc1', blue='#83bfff', gold='#f7c27e', rose='#ff93ad';
const paths = {
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  folder:'M2 5H9L11 8H22V20H2Z',
  file:'M5 2H14L19 7V22H5Z M14 2V8H19M9 12H15M9 16H14',
  book:'M12 6Q8 3 2 5V20Q8 18 12 21Q16 18 22 20V5Q16 3 12 6V21',
  task:'M20 12V20H4V4H15M9 10L12 13L21 4',
  code:'M7 7 2 12 7 17M17 7 22 12 17 17M14 4 10 20',
  inbox:'M2 13 6 4H18L22 13V20H2ZM2 13H8L10 16H14L16 13H22',
  job:'M2 7H22V21H2ZM8 7V3H16V7M2 12Q12 16 22 12M12 13V16',
  layers:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
  time:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 15',
  spark:'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2V8M16 5H22',
  grid:'M3 3H21V21H3ZM3 9H21M3 15H21M10 9V21',
  sync:'M21 10A9 9 0 0 0 5 6L3 9M3 3V9H9M3 14A9 9 0 0 0 19 18L21 15M21 21V15H15',
  check:'M4 12 9 17 20 6', plus:'M12 5V19M5 12H19', down:'M6 9 12 15 18 9',
  screen:'M2 3H22V17H2ZM12 17V21M7 21H17', phone:'M6 2H18V22H6ZM11 18H13',
  globe:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
  canvas:'M2 3H10V9H2ZM14 15H22V21H14ZM10 6Q19 6 18 15M2 14H8V20H2Z',
  link:'M8 9 5 9A4 4 0 0 0 5 17H9M15 9H19A4 4 0 0 1 19 17H15M8 13H16',
  arrow:'M3 12H21M14 5 21 12 14 19', side:'M2 4H22V20H2ZM9 4V20',
  db:'M3 6A9 4 0 1 0 21 6A9 4 0 1 0 3 6M3 6V18A9 4 0 0 0 21 18V6M3 12A9 4 0 0 0 21 12',
};
const icon=(name,c='currentColor',n=19)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
const tag=(s,c=violet)=>`<span class="tag" style="color:${c};background:${c}16;border:1px solid ${c}29">${s}</span>`;
const tile=(i,c,s=42)=>`<span class="tile" style="width:${s}px;height:${s}px;color:${c};background:linear-gradient(145deg,${c}27,${c}0d);border:1px solid ${c}32">${icon(i,c,s*.55)}</span>`;
const row=(a,b='',style='')=>`<div class="row" style="${style}">${a}<span style="flex:1"></span>${b}</div>`;
const name=(i,s,c=violet)=>`<span class="name">${icon(i,c)}${s}</span>`;
const panel=(s,style='')=>`<div class="panel" style="${style}">${s}</div>`;
const abs=(x,y,w,body,style='')=>`<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;${style}">${body}</div>`;
const css=`
*{box-sizing:border-box}html,body{margin:0;background:transparent}body{padding:28px;width:1280px;height:750px;font:16px/1.55 "Microsoft YaHei UI","PingFang SC","Segoe UI",sans-serif;color:#f0eff9}
main{position:relative;overflow:hidden;border-radius:18px;box-shadow:0 9px 18px -7px #05051566,0 2px 5px #08081833,inset 0 0 0 1px #fff2;background:radial-gradient(ellipse at 75% 0,#29263c66,transparent 70%),#16161e;height:100%}
main:after{content:"";position:absolute;inset:0;border-radius:18px;border:1px solid #ffffff24;pointer-events:none}
header{display:flex;align-items:center;gap:18px;padding:0 24px;height:54px;background:#22222d;border-bottom:1px solid #ffffff12;font-size:15px;color:#bcbaca}
header b{font-weight:500;color:#efedf9}header i{width:1px;height:19px;background:#ffffff24}
svg{flex-shrink:0;vertical-align:middle}small,.sub{font-size:14px;color:#a7a8bc}code,.mono{font:15px/1.5 "Cascadia Code",Consolas,monospace}code{color:#b5b5ce}
h1,h2,h3,p{margin:0}h1{font-size:31px;line-height:1.35}h2{font-size:23px}h3{font-size:18px}p{line-height:1.8;color:#cccedf}
.row,.name,.tile,.tag,.btn{display:flex;align-items:center;gap:10px}.name,.tag,.btn,.tile{display:inline-flex;white-space:nowrap}
.tile,.btn{justify-content:center;border-radius:11px}.tag,.btn{border-radius:7px;padding:4px 10px;font-size:14px;gap:6px}
.btn{background:#353542;border:1px solid #ffffff15;padding:8px 15px}.cta{background:linear-gradient(130deg,#9268f2,#7851d7);box-shadow:inset 0 1px 0 #ffffff22;color:white}
.panel{padding:21px 23px;border-radius:15px;background:linear-gradient(125deg,#ffffff04,transparent),#22232e;border:1px solid #ffffff13;box-shadow:0 4px 12px #0001}
.grid{display:grid;gap:16px;grid-template-columns:repeat(3,1fr)}.two{grid-template-columns:1fr 1fr}
.line{border-bottom:1px solid #ffffff14;margin:17px 0}.link{color:${violet}}.green{color:${mint}}
blockquote{margin:11px 0 20px;border-left:3px solid ${violet};padding:13px 16px;background:#b39aff0d;color:#d8d6e9;line-height:1.85}
.dots{position:relative;height:640px;background-image:radial-gradient(#ffffff1b 1px,transparent 1.2px);background-size:20px 20px}
`;
const frame=(i,title,path,content)=>`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>${css}</style><body><main>
<header>${icon('side')}<i></i>${icon(i,violet,21)}<b>${title}</b><span style="color:#77778a">/</span>${path}<span style="flex:1"></span>${icon('plus')}<i></i>${icon('book')} •••</header>${content}</main></body></html>`;

function home(){
  const files=['00_首页','01_收集','02_行动','03_目标与项目','04_学习','05_求职','06_刷题','07_回顾','08_生活','90_视图','91_模板','92_AI协作'];
  const nav=files.map((f,i)=>`<div style="display:flex;align-items:center;gap:12px;height:41px;padding:0 14px;border-radius:7px;${i?'color:#bbbccc':'background:#b291ff21;color:#d4bdff'}">${icon(i?'folder':'home',i?'#9798ae':violet,17)}${f}</div>`).join('');
  const modules=[['inbox','收集箱',violet],['task','行动',mint],['layers','项目',blue],['book','学习',gold],['job','求职',rose],['code','刷题',mint],['time','回顾',violet],['home','生活',blue]];
  const summary=[['task','今日行动',mint,['修正同名书引用','录制两分钟演示']],['layers','进行中项目',blue,['书目问答原型','小样验收 · 2 / 4']],['time','待复习',gold,['检索结果的核验','020 有效的括号']]];
  return frame('home','00_首页','personal-system-starter',`
  ${abs(0,54,224,`<div style="margin:7px 12px 15px">${name('down','文件列表','#9999ae')}</div>${nav}<div class="line"></div><small style="margin-left:14px">系统关系.canvas</small>`,'background:#1e1f28;padding:18px 13px;height:640px;border-right:1px solid #ffffff12')}
  ${abs(248,76,952,`<div style="height:202px;position:relative;border-radius:14px;overflow:hidden;background:#163533">
  <img alt="山林" src="data:image/png;base64,${banner}" style="width:100%;height:100%;display:block;object-fit:cover;object-position:center 48%">
  <div style="position:absolute;inset:0;background:linear-gradient(80deg,#0b1b24ce,transparent 82%);padding:40px 35px">
  <span class="mono" style="color:#d4eee8;letter-spacing:2px">2026.12.14　 星期一</span>
  <h1 style="font-size:39px;margin:9px 0">山林工作台</h1><span>今日重点　·　核对书目版本，完成引用验收</span></div></div>
  ${panel(row(name('plus','随手记')+'<span class="sub" style="margin-left:14px">一个想法、一件小事，或者一个还没想明白的问题……</span>','<span class="btn cta">存入收集箱</span>'),'margin:16px 0;padding:12px 16px')}
  <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:11px">${modules.map(([i,s,c])=>panel(row(tile(i,c,34)+s,icon('arrow','#88899c',16)),'padding:10px 14px;border-radius:11px')).join('')}</div>
  <div class="grid" style="margin-top:17px">${summary.map(([i,s,c,items],j)=>panel(row('<h3>'+name(i,s,c)+'</h3>',`<strong style="font-size:24px;color:${c}">${j===1?1:2}</strong>`)+
  '<div class="line" style="margin:10px 0"></div>'+items.map((item,k)=>j===1&&k?`<small>${item}</small><div style="background:#363846;height:5px;border-radius:8px;margin-top:8px"><div style="width:50%;background:${c};height:100%;border-radius:8px"></div></div>`:`<div style="line-height:33px;color:#d2d3e3"><span style="color:${c};margin-right:11px">${j?'•':'□'}</span>${item}</div>`).join(''),'padding:15px 19px;height:158px')).join('')}</div>`)}
  `);
}

function clipper(){
  const title='用 Bases 找出缺失的出处';
  const url='example.org/reading/bases-sources';
  const field=(label,value)=>`<div style="margin:12px 0"><small>${label}</small><div style="margin-top:3px">${value}</div></div>`;
  const article=`<div style="background:#30313e;height:77px;padding:10px 16px"><small>◉　 Chrome　 /　 阅读笔记　　 ×　　 ＋</small>
    <div style="background:#1d1e29;margin-top:5px;padding:4px 13px;border-radius:18px">${name('globe','<code>'+url+'</code>',blue)}</div></div>
    <div style="padding:33px 23px;width:244px;color:#c8c8dc"><small class="mono green">READING NOTES</small>
    <h2 style="margin:16px 0 22px;font-size:26px">用 Bases 找出<br>缺失的出处</h2>
    <p>十条书摘里有两条缺少出处。如何在下一次引用前发现它们？</p><br>
    <p><span style="background:#60529988;color:#ebe4ff">把书名、版本、页码分别放进属性，在表格里只看页码为空的行。</span></p><br><p>补齐页码后，这一行就自动离开清单。</p></div>`;
  const popup=panel(`${row('<h3>'+name('inbox','Obsidian Web Clipper')+'</h3>',icon('plus'))}
    ${row('个人系统-随手收集',icon('down'),'margin:15px 0;background:#1e1e2a;padding:9px 12px;border-radius:8px')}
    <b>${title}</b>
    ${field('source_url','<code style="font-size:13px;color:#b5d8ff">https://'+url+'</code>')}
    ${field('tags　·　自定义',tag('# Obsidian')+' '+tag('# Bases',blue))}
    ${field('摘要　·　自定义','用空值筛选建立待补清单。')}
    ${field('原始输入','<p style="font-size:15px">把书名、版本、页码分别放进属性，在表格里只看页码为空的行。</p>')}
    <div class="btn cta" style="display:flex;margin-top:17px">添加到 Obsidian</div>`,'background:#2a2a38;box-shadow:0 16px 46px #05040d99;padding:18px 20px');
  const inbox=`${row(name('inbox','01_收集 / 收集箱',mint),tag('未整理',gold))}
    <h2 style="margin:20px 0 9px">${title}</h2>
    ${name('link','<code>'+url+'</code>',blue)}
    <blockquote style="margin-bottom:14px">把书名、版本、页码分别放进属性，在表格里只看页码为空的行。</blockquote>
    ${row('<b>选择去向</b>',tag('知识　'+icon('down',violet,15)))}
    ${panel(['任务','项目','知识','生活'].map((s,i)=>row(name(['task','layers','book','home'][i],s,[mint,blue,violet,gold][i]),i===2?icon('check',violet):'','height:35px;padding:0 13px;border-radius:6px;'+(i===2?'background:#aa8fff24;color:#d7c7ff':''))).join(''),'margin:8px 0 14px;padding:5px;background:#191923;border-radius:10px')}
    ${name('sync','<b class="green">套模板并移动（保留原文）</b>',mint)}
    <div class="line"></div>
    ${row(name('file','项目文档'),'<small>从父项目创建，再关联原文</small>')}`;
  return frame('inbox','网页剪藏','Chrome　→　Obsidian',abs(24,78,619,article,'background:#20212b;height:592px;border:1px solid #ffffff18;border-radius:15px;overflow:hidden')+
    abs(257,140,368,popup)+abs(656,348,50,tile('arrow',mint,46))+abs(715,78,485,panel(inbox,'height:592px;padding:26px 28px')));
}

function projects(){
  const blocks=[
    ['layers','子项目',blue,['版本核验','演示交付']],
    ['task','关联任务',mint,['修正同名书引用','录制两分钟演示']],
    ['file','项目文档',violet,['引用验收清单','检索方案对照表']]
  ];
  const table=[
    ['名称','所属项目','阶段','状态','下一步','卡点'],
    ['书目问答原型','让每条书目回答可追溯','小样验收',tag('进行中',mint),'按版本号过滤候选','同名书跨版本引用'],
    ['版本核验','书目问答原型','测试',tag('进行中',mint),'补齐异版反例','缺少旧版样本'],
    ['演示交付','书目问答原型','准备',tag('未开始',gold),'撰写演示脚本','—']
  ];
  return frame('layers','03_目标与项目','项目工作区',abs(30,82,1164,`
    ${row('<h1>书目问答原型</h1>'+tag('进行中',mint),'<span class="btn">＋ 子项目</span><span class="btn">＋ 子任务</span><span class="btn cta">＋ 项目文档</span>')}
    <div class="row" style="gap:14px;margin:17px 0 22px">${tag('phase　 小样验收',blue)}${tag('next_action　 按版本号过滤候选',mint)}${tag('blocker　 同名书跨版本引用',rose)}</div>
    <div class="grid">${blocks.map(([i,s,c,items])=>panel(row('<h3>'+name(i,s,c)+'</h3>',tag('2',c))+'<div class="line" style="margin:11px 0"></div>'+
      items.map(t=>row('<span style="color:'+c+'">'+(i==='task'?'□　':'')+t+'</span>',icon('arrow','#828398',15),'height:35px')).join(''),'padding:17px 21px')).join('')}</div>
    ${row('<h3>'+name('grid','项目.base',blue)+'</h3>'+tag('项目总看板　'+icon('down',violet,14))+'<small>停滞预警　　 项目文档</small>','<small>筛选　　 排序　　 属性　　 •••</small>','margin:28px 0 14px;gap:18px')}
    ${panel(table.map((r,j)=>`<div style="display:grid;grid-template-columns:1fr 1.43fr .77fr .77fr 1.2fr 1.17fr;background:${j?'transparent':'#2a2b38'}">${r.map((v,k)=>`<div style="display:flex;align-items:center;height:${j?60:46}px;padding-left:17px;color:${!j?'#aaaabd':k<2?violet:'#dfdfeb'};border:1px solid #ffffff09;font-size:${j?16:14}px">${v}</div>`).join('')}</div>`).join(''),'overflow:hidden;padding:0;border-radius:11px')}`));
}

function learning(){
  const chapter=`${row(name('book','04_学习　/　检索实验',mint),tag('有提示完成',gold))}
    <h2 style="margin:19px 0 15px;font-size:26px">第一章　检索结果的核验</h2>
    <div class="row"><span class="btn cta">记录本次学习</span><span class="btn">安排复习</span><span class="btn">记录本次复习</span></div>
    <div class="line" style="margin:16px 0"></div>
    <h3>原始回答</h3>
    <blockquote>我先比对书名，看到标题一致就放行了。把第一版从候选里去掉，结果才变成空列表。</blockquote>
    <h3>实践验收</h3>
    ${row(name('check','能独立举出异版反例',mint),tag('通过',mint),'margin:13px 0')}
    ${row(name('time','提示后才想到移除目标索引',gold),tag('待复测',gold))}
    ${panel(row(name('sync','下次复习',mint),'<b class="green mono">2026-12-14</b>')+'<div class="sub" style="margin-top:6px">用《引用验收清单》盲测，记录实际输出。</div>','margin-top:16px;padding:15px 18px;background:#65dbbb0b;border-color:#65dbbb29')}`;
  const days=['一','二','三','四','五','六','日'].map((d,i)=>`<div style="padding:9px 0 6px;width:60px;text-align:center;border-radius:10px;background:${i?'#2d2e3c':'#805ad8'}"><small style="color:#ddd9f2">${d}</small><h3>${14+i}</h3><div style="height:6px;width:6px;border-radius:6px;background:${i<2?mint:'none'};margin:4px auto"></div></div>`).join('');
  const queue=(num,title,topic,when,c)=>row(tile('code',c,39)+`<div><b>${num}　${title}</b><div class="sub">${topic}</div></div>`,tag(when,c),'margin-top:11px;gap:14px');
  const practice=`${row(name('code','06_刷题　/　LeetCode',blue),tag('题库计划',blue))}
    ${row('<h2 style="font-size:26px">刷题日程</h2>','<span class="mono">2026.12　‹　›</span>','margin:19px 0 17px')}
    <div class="row" style="justify-content:space-between">${days}</div>
    ${row('<h3>今日练习</h3>',tag(icon('check',mint,15)+'积压检查 · 0 题',mint),'margin:17px 0 10px')}
    ${panel(row('<b>020　有效的括号</b>',tag('栈')+tag('简单',mint))+'<p style="margin-top:10px">从空白文件重写，验证空栈与错序输入。</p><code style="color:#bca3f9">([)]　 →　 false</code>','background:#191a24;padding:17px 19px')}
    <h3 style="margin-top:15px">复习队列</h3>
    ${queue('020','有效的括号','栈 · 有提示完成','今天',gold)}
    ${queue('001','两数之和','哈希表 · 独立解释','12 月 15 日',blue)}`;
  return frame('book','学习与练习','章节验收　/　按题排期',abs(24,78,1176,`<div class="grid two" style="gap:22px">${[chapter,practice].map(s=>panel(s,'height:592px;padding:26px 28px')).join('')}</div>`));
}

function wires(edges,both=false){
  const colors=[mint,violet,blue,gold,rose];
  return `<svg width="1224" height="640" style="position:absolute;inset:0">${colors.map((c,i)=>`<marker id="m${i}" markerWidth="6" markerHeight="8" refX="5" refY="4" orient="auto-start-reverse"><path d="M0 1L5 4L0 7" fill="none" stroke="${c}" stroke-linejoin="round"/></marker>`).join('')}
    ${edges.map(([path,c])=>`<path d="${path}" fill="none" stroke="${colors[c]}" stroke-width="2.3" opacity=".85" ${both?'marker-start="url(#m'+c+')"':''} marker-end="url(#m${c})"/>`).join('')}</svg>`;
}
function sync(){
  const node=(x,y,w,i,c,s,t)=>abs(x,y,w,panel(`<div class="row" style="gap:16px">${tile(i,c,49)}<div><h3 style="font-size:17px">${s}</h3><small>${t}</small></div></div>`,`height:105px;padding:25px 20px;border-color:${c}55;background:linear-gradient(120deg,${c}10,transparent),#21222f`));
  const label=(x,y,w,s,c)=>abs(x,y,w,s,`text-align:center;color:${c};font-size:15px`);
  return frame('sync','多端协作','本地存储　/　文件同步　/　工具调用',`<div class="dots">
    ${abs(0,34,1224,'<h1>同一套 Markdown 笔记，四个协作入口</h1><p style="margin-top:8px">笔记保存在本地　·　在线时双向同步　·　AI 按授权读写</p>','text-align:center')}
    ${wires([['M310 235H447',0],['M777 235H914',1],['M612 331V387',2],['M434 442H310',2]],true)}
    ${node(30,183,278,'phone',mint,'Android Obsidian','离线编辑 · 联网补同步')}
    ${label(306,182,144,'Syncthing',mint)}${label(306,252,144,'P2P 双向同步',mint)}
    ${abs(450,142,324,panel(`<div style="text-align:center">${tile('db',violet,54)}<h2 style="margin:9px 0 2px">Windows Obsidian</h2><p>本地 Markdown 库</p><code>personal-system-starter/</code></div>`,'height:187px;background:linear-gradient(135deg,#3c3358,#25233c);border-color:#bfabff99;box-shadow:0 0 52px #a387ff21;padding:19px'))}
    ${label(778,182,138,'文件读写',violet)}${label(778,252,138,'或本机 MCP',violet)}
    ${node(916,183,278,'code',violet,'Codex / Agent','AGENTS.md + 4 Skills')}
    ${abs(628,346,258,'Local REST API · MCP','color:'+blue)}
    ${node(436,390,352,'sync',blue,'OpenAI Secure MCP Tunnel','tunnel-client · 出站 HTTPS')}
    ${node(30,390,278,'globe',blue,'ChatGPT Web','自定义 MCP · 按权限调用')}
    ${label(305,401,145,'工具请求',blue)}${label(305,455,145,'返回结果',blue)}
    ${node(916,390,278,'spark',gold,'ChatGPT Mobile','日常讨论 · 无自定义 MCP')}
    ${abs(30,544,1164,panel(row(name('check','切换设备前，先等两端同步完成。',mint),name('link','远程调用需要电脑、目标库和隧道在线。',blue)),'padding:16px 24px;background:#1f202b'))}
  </div>`);
}
function agent(){
  const state=(i,s,t,c)=>row(tile(i,c)+`<div><b>${s}</b><div class="sub" style="color:${c}">${t}</div></div>`,icon('check',c),'margin:14px 0;gap:15px');
  const left=`<h2>协作环境</h2><small>示例会话　/　Obsidian 工作区</small>
    <div class="line"></div>
    ${state('file','AGENTS.md','Loaded',violet)}
    ${state('layers','4 Skills','Active',violet)}
    <div style="line-height:1.75;margin:0 0 13px 56px"><code>obsidian-personal-system<br>obsidian-markdown<br>obsidian-bases<br>json-canvas</code></div>
    <div class="line"></div>
    ${state('db','Local REST API MCP','Connected',mint)}
    ${state('sync','Secure MCP Tunnel','Active',mint)}
    <div class="line"></div>${name('check','<small>读取 · 创建 · 回读已核对</small>',mint)}`;
  const user=s=>`<div style="margin:0 0 22px auto;background:#3b3157;padding:13px 18px;border-radius:15px 15px 4px 15px;width:fit-content;max-width:89%;color:#f5efff;line-height:1.75">${s}</div>`;
  const reply=s=>`<div style="display:flex;gap:13px;margin-bottom:26px">${tile('spark',mint,35)}<div style="flex:1"><b class="green">Codex</b><div style="margin-top:5px;line-height:1.85;color:#cccedf">${s}</div></div></div>`;
  const right=user('把 01_收集/ 里的 3 篇网页剪藏整理到「书目问答原型」，提炼成本周任务。')+
    reply('已按来源和标题查重。两篇讨论引用核验，另一篇讲来源看板。已有《引用验收清单》，建议补充它，再新建一份看板方案。')+
    user('按这个方案写入。保留原文，只建还缺的任务。')+
    reply('已套用项目文档和任务模板，关联父项目。复用了「修正同名书引用」，另建 1 条任务。'+
    panel([['更新','项目文档 / 引用验收清单.md',blue],['新建','项目文档 / 来源看板方案.md',mint],['新建','任务 / 补测页码缺失的样本.md',mint]].map(([a,b,c])=>row(tag(a,c)+b,icon('check',c,16),'height:39px')).join(''),'background:#191a24;margin:11px 0 0;padding:10px 16px')+
    '<div style="margin-top:11px;color:'+mint+'">回读通过 · 3 篇原文与来源完整，3 个写入文件的 parent 均正确。</div>');
  return frame('spark','Codex','协作示例　/　批量整理剪藏',abs(24,78,372,panel(left,'height:592px;padding:21px 25px'))+abs(418,78,782,panel(right,'height:592px;padding:27px 30px')));
}
function canvas(){
  const nodes=[
    [48,49,'home',violet,'00_首页','快速记录 · 今日速览'],
    [490,49,'book',gold,'04_学习','章节验收 · 复习计划'],
    [932,49,'code',gold,'06_刷题','题库日程 · 实践记录'],
    [48,251,'inbox',blue,'01_收集','网页剪藏 · 随手记'],
    [490,251,'layers',violet,'03_目标与项目','父子项目 · 项目文档'],
    [932,251,'task',mint,'02_行动','任务执行 · 计时'],
    [48,453,'spark',rose,'92_AI协作','协作约定 · Skills'],
    [490,453,'job',rose,'05_求职','面试准备 · 到期跟进'],
    [932,453,'time',mint,'07_回顾/归档','每日记录 · 每周回顾']
  ];
  const edges=[['M170 156C170 202 170 202 170 248',2],['M292 304C370 304 406 304 487 304',1],
    ['M734 304C820 304 844 304 929 304',0],['M612 251C612 204 612 204 612 158',3],
    ['M734 102C820 102 844 102 929 102',3],['M1054 156C1054 204 1054 204 1054 248',3],
    ['M1054 357C1054 404 1054 404 1054 450',0],['M734 506C850 506 814 336 929 336',4],
    ['M292 505C401 505 377 336 487 336',4],['M170 453C170 406 170 406 170 360',4],
    ['M292 75C418 75 365 272 487 272',1]];
  return frame('canvas','系统关系.canvas','九节点导览',`<div class="dots">${wires(edges)}
    ${nodes.map(([x,y,i,c,s,t])=>abs(x,y,244,`<h3 style="color:${c};font-size:19px">${name(i,s,c)}</h3><div style="margin:8px 0 0 29px;color:#cdccdd;font-size:15px">${t}</div>`,`padding:19px 17px;height:106px;border:1.6px solid ${c}a8;border-radius:10px;background:linear-gradient(125deg,${c}20,${c}09),#20202b;box-shadow:0 6px 15px #09091544`)).join('')}
    ${[[170,201,'记录'],[389,304,'立项'],[833,304,'拆解'],[612,201,'研究'],[833,102,'练习'],[1054,201,'安排'],[1054,404,'复盘'],[170,404,'整理'],[389,422,'协作'],[833,422,'跟进'],[389,172,'总览']].map(([x,y,t])=>abs(x-28,y-14,56,t,'border-radius:7px;background:#242432;text-align:center;line-height:28px;color:#ddddec;font-size:14px')).join('')}
    ${abs(510,583,204,panel(row(icon('file')+icon('grid')+icon('link')+icon('plus'),icon('side')),'padding:9px 16px;border-radius:9px'))}
    ${abs(1050,586,126,'−　 85%　 ＋','color:#b6b8cc;font-size:15px')}
  </div>`);
}

const cards = {
  '01-hero-workbench': home, '02-web-clipper-inbox': clipper,
  '03-projects-and-views': projects, '04-learning-and-leetcode': learning,
  '05-multi-device-sync': sync, '06-codex-mcp-agent': agent,
  '07-system-canvas-overview': canvas,
};

// Both renderers use the same HTML and wait for actual fonts and image decoding.
async function ready(){
  await document.fonts.ready;
  await Promise.all([...document.images].map(img=>img.decode()));
  const errors=[];
  for(const el of document.querySelectorAll('header,main,div,.name,.tag')){
    if(el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)
      errors.push(el.innerText.slice(0,35));
  }
  if(errors.length) throw new Error('Layout overflow: '+errors.join(', '));
}
async function playwright(page,files,viewport,deviceScaleFactor,check){
  const context=await page.context().browser().newContext({viewport,deviceScaleFactor});
  const tab=await context.newPage();
  try {
    for(const {url,path} of files){
      await tab.goto(url);
      await tab.evaluate(check);
      await tab.screenshot({path,omitBackground:true,scale:'device'});
    }
    return files.length;
  } finally {await context.close();}
}

function findBrowser(){
  const env=process.env;
  const options=[env.SHOWCASE_BROWSER,
    ...[env.LOCALAPPDATA,env.ProgramFiles,env['ProgramFiles(x86)']].filter(Boolean)
      .flatMap(dir=>['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].map(p=>join(dir,p))),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'];
  const exe=options.find(p=>p && existsSync(p));
  if(!exe) throw new Error('Set SHOWCASE_BROWSER to an installed Chrome or Edge executable.');
  return exe;
}

// CDP fallback uses a disposable browser profile and a loopback-only ephemeral port.
async function chromium(files,dir){
  const profile=join(dir,'profile');
  const child=spawn(findBrowser(),['--headless','--no-first-run','--disable-extensions',
    '--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],
    {stdio:'ignore',windowsHide:true});
  let failure,ws;
  child.on('error',e=>{failure=e});
  try {
    const endpoint=join(profile,'DevToolsActivePort');
    for(let i=0;!existsSync(endpoint);i++){
      if(failure) throw failure;
      if(child.exitCode!==null || i>=200) throw new Error('Browser did not start. Exit: '+child.exitCode);
      await delay(100);
    }
    const port=Number(readFileSync(endpoint,'utf8').split('\n')[0]);
    const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    ws=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl);
    await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail});
    let id=0;
    function send(method,params={}){
      return new Promise((ok,fail)=>{
        const current=++id;
        const timer=setTimeout(()=>fail(new Error(method+' timed out')),30000);
        ws.onmessage=event=>{
          const msg=JSON.parse(event.data);
          if(msg.id!==current)return;
          clearTimeout(timer);
          if(msg.error || msg.result.exceptionDetails)fail(new Error(JSON.stringify(msg)));
          else ok(msg.result);
        };
        ws.send(JSON.stringify({id:current,method,params}));
      });
    }
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:false});
    await send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
    const {frameTree}=await send('Page.getFrameTree');
    for(const {html,path} of files){
      await send('Page.setDocumentContent',{frameId:frameTree.frame.id,html});
      await send('Runtime.evaluate',{expression:'('+ready+')()',awaitPromise:true});
      const {data}=await send('Page.captureScreenshot',{format:'png'});
      const png=Buffer.from(data,'base64');
      if(png.readUInt32BE(16)!==width*dpr || png[25]!==6)throw new Error('Expected 2x RGBA PNG');
      writeFileSync(path,png);
      console.log(path);
    }
    await send('Browser.close');
  } finally {
    ws?.close();
    for(let i=0;i<20 && child.exitCode===null;i++)await delay(100);
    if(child.exitCode===null)child.kill();
  }
}

const htmlOnly=process.argv.includes('--html-only');
const dir=mkdtempSync(join(tmpdir(),'obsidian-showcase-'));
mkdirSync(output,{recursive:true});
try {
  const files=Object.entries(cards).map(([key,render])=>({key,html:render(),path:join(output,key+'.png')}));
  if(htmlOnly){
    const urls=files.map(({key,html,path})=>{
      const target=resolve(dir,key+'.html');
      writeFileSync(target,html);
      return {url:pathToFileURL(target).href,path};
    });
    const runner=join(dir,'render.js');
    writeFileSync(runner,`async page => (${playwright})(page,${JSON.stringify(urls)},{width:${width},height:${height}},${dpr},${ready})`);
    console.log(runner);
  } else await chromium(files,dir);
} finally {
  if(!htmlOnly)rmSync(dir,{recursive:true,force:true,maxRetries:5});
}
