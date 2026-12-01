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
let weekStart=monday(selected);
let events=[];
try{const x=JSON.parse(localStorage.getItem(EVENT_KEY)||'[]');if(Array.isArray(x))events=x}catch(_){}

let editingId=null,examEditingId=null;
const saveEvents=()=>localStorage.setItem(EVENT_KEY,JSON.stringify(events));
// Eenmalige migratie: bestaande examenplanner-items blijven zichtbaar in Week.
try{if(!localStorage.getItem('myweek-exams-migrated-v15')){const old=JSON.parse(localStorage.getItem(EXAM_KEY)||'[]');if(Array.isArray(old)){old.forEach(x=>{if(!events.some(e=>e.id===x.id)){events.push({id:x.id||`exam-${Date.now()}-${Math.random()}`,date:x.date,title:x.subject||'Examenstudie',mode:'single',start:'09:00',end:'',category:'Examen',detail:x.material||'',important:!!x.important,color:x.color||'',completed:!!x.completed})}});saveEvents()}localStorage.setItem('myweek-exams-migrated-v15','1')}}catch(_){}
const safeColor=v=>/^#[0-9a-fA-F]{6}$/.test(v||'')?v:'';
function colorRgba(hex,alpha){const c=safeColor(hex);if(!c)return '';const n=parseInt(c.slice(1),16);return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${alpha})`;}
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
  const card=document.createElement('div');card.className='event-card';card.style.setProperty('--duration-height',`${Math.max(76,Math.round(duration(e)*34+34))}px`);if(safeColor(e.color)){const c=safeColor(e.color);card.style.setProperty('--item-color',c);card.style.background=`linear-gradient(135deg, ${colorRgba(c,.58)}, ${colorRgba(c,.38)})`;card.style.borderColor=colorRgba(c,.95);card.style.borderWidth='2px';}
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

fillTimes();setTime('start','09:00');setTime('end','10:00');updateMode();renderWeek();
})();