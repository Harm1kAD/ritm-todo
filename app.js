const $ = id => document.getElementById(id);
const paths = {
 list:'M3 6l2 2 3-4M11 6h10M3 16l2 2 3-4M11 16h10',
 chart:'M5 20V10m7 10V4m7 16v-7',
 bell:'M5 10a7 7 0 1 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 3 4 0',
 plus:'M4 12h16M12 4v16',close:'M5 5l14 14M19 5L5 19',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 arrow:'M5 19L19 5M6 5h13v13',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 date:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16'
};
function icon(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
}
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon));
for(let i=0;i<32;i++){
 $('waves').innerHTML+='<path d="M-20 '+(145+i*3)+' Q145 '+(240+i)+' 240 '+(125+i*2)+' T430 '+(80+i*4)+'"/>';
}
function el(tag, parent, text, cls){
 const node=document.createElement(tag);
 if(cls) node.className=cls;
 if(text!=null) node.textContent=text;
 parent.append(node);
 return node;
}
const fmt=(date,options)=>new Date(date).toLocaleDateString('ru-RU',options);
const day=date=>fmt(date,{day:'2-digit',month:'2-digit',year:'numeric'});
function offset(n,h=12,m=0){
 const d=new Date();
 d.setDate(d.getDate()+n);
 d.setHours(h,m,0,0);
 return +d;
}
const overdue=t=>!t.done && t.due && t.due<=Date.now();
const key='ritm-v2';
let archived=[], tasks=[], demo=false, editing, filter=0, timer, lastMinute;
function examples(){
 return [
 ['Подготовить отчёт по проекту',1,0,18,30],
 ['Записаться к стоматологу',0,-1,14,0],
 ['Пройти урок по английскому',2,0,20,0],
 ['Составить план тренировок',3,1,9,0],
 ['Обновить портфолио',1,2,12,0],
 ['Разобрать почту',1,0,9,0,true],
 ['Составить список покупок',0,0,10,0,true]
 ].map(([title,category,n,h,m,done])=>({title,category,due:offset(n,h,m),done:!!done,at:done?Date.now():null}));
}
function load(){
 try{
  const saved=localStorage.getItem(key);
  const old=localStorage.getItem('my-tasks-v1');
  demo=saved===null && old===null;
  const state=JSON.parse(saved??old);
  archived=state?.archived||[];
  demo=demo||!!state?.demo;
  tasks=state?.tasks??state??examples();
 }catch{ $('storage').textContent='Хранилище недоступно'; }
}
function persist(){
 try{localStorage.setItem(key,JSON.stringify({tasks,archived,demo}));}
 catch{notify('Не удалось сохранить данные в браузере');}
}
function save(){
 persist();
 render();
 tick();
}
function start(){
 demo=false;
 archived=[];
 tasks=[];
 filter=0;
 $('query').value='';
}
function notify(text,undo){
 clearTimeout(timer);
 const toast=$('toast');
 toast.textContent=text;
 toast.hidden=false;
 if(undo) el('button',toast,'Отменить').onclick=()=>{toast.hidden=true;undo()};
 timer=setTimeout(()=>toast.hidden=true,undo?7000:12000);
}
function when(ms){
 if(!ms) return 'Без срока';
 const n=[-1,0,1].find(i=>day(offset(i))===day(ms));
 const date=n===undefined?fmt(ms,{day:'numeric',month:'short'}):['Вчера','Сегодня','Завтра'][n+1];
 return date+', '+new Date(ms).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
}
function historyFor(shift=0){
 return Array.from({length:7},(_,i)=>{
  const date=offset(i-6+shift);
  const count=tasks.concat(archived).filter(t=>t.done&&t.at&&day(t.at)===day(date)).length;
  return {date,count:count+(demo&&!shift?[2,4,0,3,5,1,0][i]:0)};
 });
}
function chart(parent,data){
 parent.replaceChildren();
 const max=Math.max(1,...data.map(d=>d.count));
 for(const {date,count} of data){
  const column=el('div',parent,null,'day');
  column.title=day(date)+' · Выполнено '+count;
  el('b',column,count);
  el('em',el('div',column)).style.height=count/max*100+'%';
  column.append(fmt(date,{weekday:'short'}));
 }
}
const tabs=[...$('tabs').children];
tabs.forEach((b,i)=>b.onclick=()=>{filter=i;render()});
function render(){
 $('today').textContent=fmt(Date.now(),{weekday:'long',day:'numeric',month:'long'});
 $('demo').hidden=!demo;
 $('storage').textContent='Данные хранятся в этом браузере';
 $('bell').classList.toggle('alert',tasks.some(overdue));
 const done=tasks.filter(t=>t.done).length;
 const percent=Math.round(done/(tasks.length||1)*100);
 $('ratio').innerHTML=done+' <span>/ '+tasks.length+'</span>';
 $('ring').style.setProperty('--value',percent+'%');
 $('ring').firstElementChild.textContent=percent+'%';
 const week=historyFor();
 chart($('week'),week);
 $('days').textContent=week.filter(d=>d.count).length+' из 7';
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===filter));
 $('rows').replaceChildren();
 const search=$('query').value.trim().toLowerCase();
 const visible=tasks.filter(t=>[true,!t.done,t.done,overdue(t)][filter]&&t.title.toLowerCase().includes(search));
 visible.sort((a,b)=>Number(a.done)-Number(b.done));
 for(const task of visible){
  const row=el('div',$('rows'),null,'row'+(task.done?' done':''));
  const check=el('input',row);
  check.type='checkbox';
  check.checked=task.done;
  check.setAttribute('aria-label',task.title);
  check.onchange=()=>{
   task.done=check.checked;
   task.at=task.done?Date.now():null;
   save();
  };
  const copy=el('div',row,null,'copy');
  const edit=el('button',copy,task.title);
  edit.title='Изменить задачу';
  edit.onclick=()=>openEditor(task);
  const meta=el('div',copy,null,'meta'+(overdue(task)?' late':''));
  meta.innerHTML=icon('date');
  meta.append((overdue(task)?'Просрочено · ':'')+when(task.due));
  if(task.reminder!=null&&!task.done) meta.insertAdjacentHTML('beforeend',icon('bell'));
  const c=task.category||0;
  el('span',row,$('category').options[c].text,'tag tag'+c);
  const del=el('button',row,null,'trash');
  del.innerHTML=icon('trash');
  del.setAttribute('aria-label','Удалить '+task.title);
  del.onclick=()=>{
   const index=tasks.indexOf(task), original=tasks, wasDemo=demo, previous=[...archived];
   tasks.splice(index,1);
   const record={at:task.at,due:task.due,done:task.done};
   if(task.done&&task.at) archived.push(record);
   if(!tasks.length&&demo){demo=false;archived=[];}
   save();
   notify('Задача удалена',()=>{if(original===tasks){demo=wasDemo;archived=previous;tasks.splice(index,0,task);save()}});
  };
 }
 if(!visible.length) el('p',$('rows'),search?'Ничего не найдено':['Добавьте первую задачу','Нет активных задач','Пока нет выполненных задач','Нет просроченных задач'][filter]);
}
$('clear').onclick=()=>{start();save()};
$('home').onclick=()=>{filter=0;$('query').value='';$('query').hidden=true;render()};
$('find').onclick=()=>{
 $('query').hidden=!$('query').hidden;
 $('query').value='';
 if(!$('query').hidden) $('query').focus();
 render();
};
$('query').oninput=render;
function openEditor(t){
 editing=t;
 $('caption').textContent=t?'Изменить задачу':'Новая задача';
 $('title').value=t?.title||'';
 $('category').selectedIndex=t?.category||0;
 $('due').value=t?.due?new Date(t.due-new Date(t.due).getTimezoneOffset()*60000).toISOString().slice(0,16):'';
 $('remind').value=t?.reminder??'';
 $('remind').onchange();
 $('editor').showModal();
}
$('remind').onchange=()=>$('due').required=$('remind').value!=='';
$('add').onclick=$('quick').onclick=()=>openEditor();
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelector('form').onsubmit=e=>{
 e.preventDefault();
 const due=Date.parse($('due').value)||null;
 const reminder=$('remind').value===''?null:Number($('remind').value);
 const task=editing||{done:false};
 if(due!==task.due||reminder!==task.reminder) task.sent=false;
 Object.assign(task,{title:$('title').value.trim(),category:$('category').selectedIndex,due,reminder});
 if(!editing){
  if(demo) start();
  tasks.unshift(task);
 }else if(demo){
  start();
  tasks=[task];
 }
 $('editor').close();
 $('home').click();
 save();
};
function panel(title){
 $('infoTitle').textContent=title;
 $('content').replaceChildren();
 $('info').showModal();
 return $('content');
}
$('stats').onclick=$('detail').onclick=()=>{
 const body=panel('Статистика');
 let shift=0;
 function draw(){
  body.replaceChildren();
  const data=historyFor(shift);
  const controls=el('div',body,null,'flex');
  el('button',controls,'←').onclick=()=>{shift-=7;draw()};
  el('b',controls,day(data[0].date)+' — '+day(data[6].date));
  const next=el('button',controls,'→');
  next.disabled=!shift;
  next.onclick=()=>{shift+=7;draw()};
  chart(el('div',body,null,'chart'),data);
  const active=data.filter(d=>d.count).length;
  const missed=tasks.concat(archived).filter(t=>t.due&&t.due<Date.now()&&(!t.done||t.at>t.due)&&data.some(d=>day(d.date)===day(t.due))).length;
  for(const [name,n] of [['Выполнено',data.reduce((s,d)=>s+d.count,0)],['Активных дней',active],['Дней без выполнения',7-active],['Пропущено сроков',missed]]){
   const line=el('div',body,null,'flex');
   el('span',line,name);
   el('b',line,n);
  }
  el('p',body,(demo?'Демоданные. ':'')+'Активный день — день, когда вы завершили хотя бы одну задачу.');
 }
 draw();
};
$('bell').onclick=()=>{
 const body=panel('Уведомления');
 el('p',body,'Напоминания приходят при открытой вкладке. Пропущенные появятся при следующем входе.');
 const enable=el('button',body,'Включить уведомления браузера','primary');
 function status(){
  if(!('Notification' in window)||Notification.permission==='denied'){
   enable.replaceWith('Доступны только уведомления на сайте.');
  }else if(Notification.permission==='granted') enable.replaceWith('Уведомления разрешены');
 }
 enable.onclick=async()=>{await Notification.requestPermission();status()};
 status();
 const pending=tasks.filter(t=>!t.done&&(overdue(t)||t.reminder!=null)).sort((a,b)=>a.due-b.due);
 if(!pending.length) el('p',body,'Нет просроченных задач и напоминаний');
 for(const t of pending){
  const line=el('div',body,null,'flex');
  el('span',line,t.title);
  el('button',line,when(t.due),overdue(t)?'late':'').onclick=()=>{$('info').close();openEditor(t)};
 }
};
function tick(){
 const minute=Math.floor(Date.now()/60000);
 if(minute!==lastMinute){lastMinute=minute;render()}
 const due=tasks.filter(t=>!t.done&&!t.sent&&t.reminder!=null&&Date.now()>=t.due-t.reminder*60000);
 if(!due.length) return;
 notify('Напоминание · '+due.map(t=>t.title).join(', '));
 for(const t of due){
  t.sent=true;
  try{
   if(window.Notification?.permission==='granted') new Notification('Ритм · '+when(t.due),{body:t.title});
  }catch{ /* На сайте напоминание уже показано. */ }
 }
 persist();
}
window.addEventListener('storage',e=>{if(e.key===key){load();render()}});
document.addEventListener('visibilitychange',tick);
load();
tick();
setInterval(tick,5000);
