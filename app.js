(() => {
'use strict';
const $=id=>document.getElementById(id);
const EVENT_KEY='myweek-events-v2', EXAM_KEY='myweek-exam-v1';
const names=['MA','DI','WO','DO','VR','ZA','ZO'], pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const monday=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const fmt=d=>d.toLocaleDateString('nl-BE',{day:'numeric',month:'long'});
let selected=new Date();selected.setHours(0,0,0,0);
let weekStart=monday(selected), examSelected=new Date(selected);
let events=[], exams=[];
try{const x=JSON.parse(localStorage.getItem(EVENT_KEY)||'[]');if(Array.isArray(x))events=x}catch(_){}
try{const x=JSON.parse(localStorage.getItem(EXAM_KEY)||'[]');if(Array.isArray(x))exams=x}catch(_){}
let editingId=null,examEditingId=null;
const saveEvents=()=>localStorage.setItem(EVENT_KEY,JSON.stringify(events));
const saveExams=()=>localStorage.setItem(EXAM_KEY,JSON.stringify(exams));
const safeColor=v=>/^#[0-9a-fA-F]{6}$/.test(v||'')?v:'';
function fillTimes(){
 ['start-hour','end-hour'].forEach(id=>{$(id).innerHTML=Array.from({length:24},(_,h)=>`<option value="${pad(h)}">${pad(h)}</option>`).join('')});
 ['start-minute','end-minute'].forEach(id=>{$(id).innerHTML=Array.from({length:60},(_,m)=>`<option value="${pad(m)}">${pad(m)}</option>`).join('')});
}
const timeValue=p=>`${$(p+'-hour').value}:${$(p+'-minute').value}`;
function setTime(p,v){const a=(v||'09:00').split(':');$(p+'-hour').value=a[0]||'09';$(p+'-minute').value=a[1]||'00'}
const mode=()=>document.querySelector('input[name="time-mode"]:checked').value;
function updateMode(){const range=mode()==='range';$('end-time-wrap').classList.toggle('hidden',!range);$('start-label').firstChild.textContent=range?'Begint om':'Uur'}
function duration(e){if(e.mode!=='range'||!e.end)return 1;const [sh,sm]=(e.start||e.time||'09:00').split(':').map(Number),[eh,em]=e.end.split(':').map(Number);return Math.max(.25,(eh*60+em-sh*60-sm)/60)}
function renderWeek(){
 $('range').textContent=`${fmt(weekStart)} – ${fmt(addDays(weekStart,6))}`;$('days').innerHTML='';
 for(let i=0;i<7;i++){const d=addDays(weekStart,i),b=document.createElement('button');b.type='button';b.className='day'+(iso(d)===iso(selected)?' selected':'');b.innerHTML=`<strong>${names[i]}</strong><span>${d.getDate()}</span>${events.some(e=>e.date===iso(d))?'<i class="dot"></i>':''}`;b.onclick=()=>{selected=d;renderWeek()};$('days').append(b)}
 $('date-title').textContent=`${names[(selected.getDay()+6)%7]} ${fmt(selected)}`;
 const list=events.filter(e=>e.date===iso(selected)).sort((a,b)=>(a.start||a.time||'').localeCompare(b.start||b.time||''));$('count').textContent=`${list.length} geplande ${list.length===1?'activiteit':'activiteiten'}`;$('events').innerHTML='';
 if(!list.length){$('events').innerHTML='<div class="empty"><b>Nog niets gepland</b><p>Je planning is leeg. Voeg je eerste activiteit toe.</p><button type="button" id="empty-add">＋ Activiteit toevoegen</button></div>';$('empty-add').onclick=openNew;return}
 list.forEach(e=>{
  const row=document.createElement('article');row.className='event'+(e.completed?' completed-event':'')+(e.important?' important-event':'');
  const t=document.createElement('div');t.className='time';const start=e.start||e.time||'09:00';t.textContent=e.mode==='range'&&e.end?`${start}\n– ${e.end}`:start;
  const card=document.createElement('div');card.className='event-card';card.style.setProperty('--duration-height',`${Math.max(76,Math.round(duration(e)*34+34))}px`);if(safeColor(e.color))card.style.setProperty('--item-color',safeColor(e.color));
  const top=document.createElement('div');top.className='card-top';const main=document.createElement('div');main.className='event-main';
  const title=document.createElement('strong');title.className='event-title';title.textContent=e.title;
  const cat=document.createElement('span');cat.className='category';cat.textContent=e.category||'Geen categorie';main.append(title,cat);if(e.important){const flag=document.createElement('span');flag.className='priority-label';flag.textContent='★ Belangrijk';main.append(flag)}
  const actions=document.createElement('div');actions.className='event-actions';
  const done=document.createElement('button');done.type='button';done.className='complete-toggle';done.setAttribute('aria-label',e.completed?'Markeer als niet afgerond':'Markeer als afgerond');done.setAttribute('aria-pressed',String(!!e.completed));done.title=e.completed?'Ongedaan maken':'Afronden';done.innerHTML='<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>';done.onclick=()=>{e.completed=!e.completed;saveEvents();renderWeek()};
  const edit=document.createElement('button');edit.type='button';edit.className='icon-action';edit.title='Bewerken';edit.setAttribute('aria-label','Activiteit bewerken');edit.innerHTML='✎';edit.onclick=()=>openEdit(e.id);
  const del=document.createElement('button');del.type='button';del.className='icon-action delete-small';del.title='Verwijderen';del.setAttribute('aria-label','Activiteit verwijderen');del.innerHTML='⌫';del.onclick=()=>deleteEvent(e.id);
  actions.append(done,edit,del);top.append(main,actions);card.append(top);
  if(e.detail){const detail=document.createElement('p');detail.className='detail';detail.textContent=e.detail;detail.style.whiteSpace='pre-wrap';card.append(detail)}
  row.append(t,card);$('events').append(row);
 });
}
function openNew(){editingId=null;$('form').reset();$('dialog-title').textContent='Nieuwe activiteit';document.querySelector('input[name="time-mode"][value="single"]').checked=true;setTime('start','09:00');setTime('end','10:00');$('delete-current').classList.add('hidden');$('important').checked=false;$('event-color').value='#4388f5';updateMode();$('dlg').showModal()}
function openEdit(id){const e=events.find(x=>x.id===id);if(!e)return;editingId=id;$('form').reset();$('dialog-title').textContent='Activiteit bewerken';$('title').value=e.title||'';$('category').value=e.category||'';$('detail').value=e.detail||'';$('important').checked=e.important===true;$('event-color').value=safeColor(e.color)||'#4388f5';document.querySelector(`input[name="time-mode"][value="${e.mode==='range'?'range':'single'}"]`).checked=true;setTime('start',e.start||e.time);setTime('end',e.end||'10:00');$('delete-current').classList.remove('hidden');updateMode();$('dlg').showModal()}
function deleteEvent(id){if(!confirm('Wil je deze activiteit verwijderen?'))return;events=events.filter(e=>e.id!==id);saveEvents();$('dlg').close();renderWeek()}
$('form').addEventListener('submit',ev=>{ev.preventDefault();const m=mode(),start=timeValue('start'),end=m==='range'?timeValue('end'):'';if(m==='range'&&end<=start){alert('Het einduur moet later zijn dan het beginuur.');return}const old=events.find(x=>x.id===editingId);const item={id:editingId||`${Date.now()}-${Math.random()}`,date:iso(selected),title:$('title').value.trim(),mode:m,start,end,category:$('category').value.trim(),detail:$('detail').value.trim(),important:$('important').checked,color:$('event-color').value,completed:old?.completed===true};events=editingId?events.map(x=>x.id===editingId?item:x):[...events,item];saveEvents();$('dlg').close();renderWeek()});
$('delete-current').onclick=()=>{if(editingId)deleteEvent(editingId)};$('add').onclick=openNew;$('close').onclick=()=>$('dlg').close();
document.querySelectorAll('input[name="time-mode"]').forEach(x=>x.addEventListener('change',updateMode));
$('prev').onclick=()=>{weekStart=addDays(weekStart,-7);selected=new Date(weekStart);renderWeek()};
$('next').onclick=()=>{weekStart=addDays(weekStart,7);selected=new Date(weekStart);renderWeek()};
$('today').onclick=()=>{selected=new Date();selected.setHours(0,0,0,0);weekStart=monday(selected);renderWeek()};

function renderExams(){
 const start=monday(examSelected);$('exam-days').innerHTML='';
 for(let i=0;i<7;i++){const d=addDays(start,i),b=document.createElement('button');b.type='button';b.className='day'+(iso(d)===iso(examSelected)?' selected':'');b.innerHTML=`<strong>${names[i]}</strong><span>${d.getDate()}</span>${exams.some(x=>x.date===iso(d))?'<i class="dot"></i>':''}`;b.onclick=()=>{examSelected=d;renderExams()};$('exam-days').append(b)}
 const dayExams=exams.filter(x=>x.date===iso(examSelected)).sort((a,b)=>Number(!!b.important)-Number(!!a.important));$('exam-date-title').textContent=`${names[(examSelected.getDay()+6)%7]} ${fmt(examSelected)}`;$('exam-count').textContent=`${dayExams.length} ${dayExams.length===1?'vak':'vakken'} gepland`;$('exam-items').innerHTML='';
 if(!dayExams.length){$('exam-items').innerHTML='<div class="empty"><b>Nog geen leerstof gepland</b><p>Voeg een vak toe en schrijf erbij wat je die dag wilt leren.</p><button type="button" id="exam-empty-add">＋ Vak toevoegen</button></div>';$('exam-empty-add').onclick=openExamNew;return}
 dayExams.forEach(item=>{const card=document.createElement('article');card.className='exam-card'+(item.completed?' exam-completed':'')+(item.important?' exam-important':'');if(safeColor(item.color))card.style.setProperty('--item-color',safeColor(item.color));
 const head=document.createElement('div');head.className='exam-card-head';const subject=document.createElement('strong');subject.textContent=item.subject;const subjectWrap=document.createElement('div');subjectWrap.className='exam-subject-wrap';subjectWrap.append(subject);if(item.important){const flag=document.createElement('span');flag.className='priority-label';flag.textContent='★ Belangrijk';subjectWrap.append(flag)}const actions=document.createElement('div');actions.className='event-actions';
 const done=document.createElement('button');done.type='button';done.className='complete-toggle';done.setAttribute('aria-pressed',String(!!item.completed));done.title=item.completed?'Opnieuw openzetten':'Afvinken';done.innerHTML='<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>';done.onclick=()=>{item.completed=!item.completed;saveExams();renderExams()};
 const edit=document.createElement('button');edit.type='button';edit.className='icon-action';edit.title='Bewerken';edit.textContent='✎';edit.onclick=()=>openExamEdit(item.id);
 const del=document.createElement('button');del.type='button';del.className='icon-action delete-small';del.title='Verwijderen';del.textContent='⌫';del.onclick=()=>deleteExam(item.id);
 actions.append(done,edit,del);head.append(subjectWrap,actions);card.append(head);
 if(item.material){const mat=document.createElement('p');mat.className='exam-material';mat.textContent=item.material;card.append(mat)}
 $('exam-items').append(card);
 });
}
function openExamNew(){examEditingId=null;$('exam-form').reset();$('exam-dialog-title').textContent='Vak toevoegen';$('exam-delete').classList.add('hidden');$('exam-important').checked=false;$('exam-color').value='#4388f5';$('exam-dlg').showModal()}
function openExamEdit(id){const item=exams.find(x=>x.id===id);if(!item)return;examEditingId=id;$('exam-form').reset();$('exam-dialog-title').textContent='Vak bewerken';$('subject').value=item.subject;$('material').value=item.material||'';$('exam-important').checked=item.important===true;$('exam-color').value=safeColor(item.color)||'#4388f5';$('exam-delete').classList.remove('hidden');$('exam-dlg').showModal()}
function deleteExam(id){if(!confirm('Wil je dit vak verwijderen?'))return;exams=exams.filter(x=>x.id!==id);saveExams();$('exam-dlg').close();renderExams()}
$('exam-form').addEventListener('submit',ev=>{ev.preventDefault();const old=exams.find(x=>x.id===examEditingId);const item={id:examEditingId||`${Date.now()}-${Math.random()}`,date:iso(examSelected),subject:$('subject').value.trim(),material:$('material').value.trim(),important:$('exam-important').checked,color:$('exam-color').value,completed:old?.completed===true};exams=examEditingId?exams.map(x=>x.id===examEditingId?item:x):[...exams,item];saveExams();$('exam-dlg').close();renderExams()});
$('exam-add').onclick=openExamNew;$('exam-close').onclick=()=>$('exam-dlg').close();$('exam-delete').onclick=()=>{if(examEditingId)deleteExam(examEditingId)};
document.querySelectorAll('.nav-item').forEach(btn=>btn.onclick=()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x===btn));$('week-view').classList.toggle('hidden',btn.dataset.view!=='week-view');$('exam-view').classList.toggle('hidden',btn.dataset.view!=='exam-view');});
document.querySelectorAll('.nav-item').forEach(btn=>{const active=btn.dataset.view==='week-view';btn.classList.toggle('active',active);});$('week-view').classList.remove('hidden');$('week-view').setAttribute('aria-hidden','false');$('exam-view').classList.add('hidden');$('exam-view').setAttribute('aria-hidden','true');
fillTimes();setTime('start','09:00');setTime('end','10:00');updateMode();renderWeek();renderExams();
})();