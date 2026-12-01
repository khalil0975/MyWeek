(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORAGE_KEY = 'myweek-events-v2';
  const dayNames = ['MA','DI','WO','DO','VR','ZA','ZO'];
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const monday = d => { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x; };
  const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
  const formatDate = d => d.toLocaleDateString('nl-BE',{day:'numeric',month:'long'});
  let selected = new Date(); selected.setHours(0,0,0,0);
  let weekStart = monday(selected);
  let events = [];
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); if (Array.isArray(saved)) events = saved; } catch (_) { events = []; }
  let editingId = null;

  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(events)); }
  function fillTimeSelects() {
    ['start-hour','end-hour'].forEach(id => { $(id).innerHTML = Array.from({length:24},(_,h)=>`<option value="${pad(h)}">${pad(h)}</option>`).join(''); });
    ['start-minute','end-minute'].forEach(id => { $(id).innerHTML = Array.from({length:60},(_,m)=>`<option value="${pad(m)}">${pad(m)}</option>`).join(''); });
  }
  function timeValue(prefix) { return `${$(prefix+'-hour').value}:${$(prefix+'-minute').value}`; }
  function setTime(prefix, value) { const parts = (value || '09:00').split(':'); $(prefix+'-hour').value = parts[0] || '09'; $(prefix+'-minute').value = parts[1] || '00'; }
  function currentMode() { return document.querySelector('input[name="time-mode"]:checked').value; }
  function updateTimeMode() {
    const range = currentMode() === 'range';
    $('end-time-wrap').classList.toggle('hidden', !range);
    $('start-label').firstChild.textContent = range ? 'Begint om' : 'Uur';
  }
  function render() {
    $('range').textContent = `${formatDate(weekStart)} – ${formatDate(addDays(weekStart,6))}`;
    $('days').innerHTML = '';
    for (let i=0;i<7;i++) {
      const d = addDays(weekStart,i), button = document.createElement('button');
      button.type = 'button'; button.className = 'day' + (iso(d)===iso(selected) ? ' selected' : '');
      button.innerHTML = `<strong>${dayNames[i]}</strong><span>${d.getDate()}</span>${events.some(e=>e.date===iso(d))?'<i class="dot"></i>':''}`;
      button.addEventListener('click',()=>{ selected=d; render(); }); $('days').append(button);
    }
    $('date-title').textContent = `${dayNames[(selected.getDay()+6)%7]} ${formatDate(selected)}`;
    const list = events.filter(e=>e.date===iso(selected)).sort((a,b)=>(a.start||a.time||'').localeCompare(b.start||b.time||''));
    $('count').textContent = `${list.length} geplande ${list.length===1?'activiteit':'activiteiten'}`;
    $('events').innerHTML = '';
    if (!list.length) {
      $('events').innerHTML = '<div class="empty"><b>Nog niets gepland</b><p>Je planning is leeg. Voeg je eerste activiteit toe.</p><button type="button" id="empty-add">＋ Activiteit toevoegen</button></div>';
      $('empty-add').addEventListener('click',openNew); return;
    }
    list.forEach(event => {
      const row=document.createElement('article'); row.className='event' + (event.completed ? ' completed-event' : '');
      const time=document.createElement('div'); time.className='time';
      const start=event.start||event.time||'09:00'; time.textContent=event.mode==='range'&&event.end ? `${start}\n– ${event.end}` : start;
      const card=document.createElement('div'); card.className='event-card';
      card.dataset.color = event.color || 'blue';
      // De gekozen begin- en eindtijd bepalen echt de hoogte van de kaart.
      // 1 uur = ongeveer 88 px; elke extra minuut vergroot de kaart mee.
      let durationMinutes = 60;
      if (event.mode === 'range' && event.end) {
        const [startHour, startMinute] = start.split(':').map(Number);
        const [endHour, endMinute] = event.end.split(':').map(Number);
        durationMinutes = Math.max(30, (endHour * 60 + endMinute) - (startHour * 60 + startMinute));
      }
      card.style.height = `${Math.max(84, 40 + (durationMinutes / 60) * 48)}px`;
      const top=document.createElement('div'); top.className='card-top';
      const textBlock=document.createElement('div'); textBlock.className='event-main';
      const title=document.createElement('strong'); title.className='event-title'; title.textContent=event.title;
      const category=document.createElement('span'); category.className='category'; category.textContent=event.category||'Geen categorie';
      textBlock.append(title,category);
      const actions=document.createElement('div'); actions.className='event-actions';
      const done=document.createElement('button'); done.type='button'; done.className='complete-toggle'; done.setAttribute('aria-label',event.completed?'Markeer als niet afgerond':'Markeer als afgerond'); done.setAttribute('aria-pressed',String(!!event.completed)); done.title=event.completed?'Ongedaan maken':'Afronden';
      done.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
      done.addEventListener('click',()=>toggleCompleted(event.id, row, done));
      const edit=document.createElement('button'); edit.type='button'; edit.className='icon-action edit'; edit.setAttribute('aria-label','Activiteit bewerken'); edit.title='Bewerken';
      edit.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';
      edit.addEventListener('click',()=>openEdit(event.id));
      const del=document.createElement('button'); del.type='button'; del.className='icon-action delete-small'; del.setAttribute('aria-label','Activiteit verwijderen'); del.title='Verwijderen';
      del.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>';
      del.addEventListener('click',()=>deleteEvent(event.id));
      actions.append(done,edit,del); top.append(textBlock,actions); card.append(top);
      if(event.detail) { const detail=document.createElement('p'); detail.className='detail'; detail.textContent=event.detail; card.append(detail); }
      row.append(time,card); $('events').append(row);
    });
  }
  function openNew() {
    editingId=null; $('form').reset(); $('dialog-title').textContent='Nieuwe activiteit';
    document.querySelector('input[name="time-mode"][value="single"]').checked=true;
    setTime('start','09:00'); setTime('end','10:00'); $('color').value='blue'; $('delete-current').classList.add('hidden'); updateTimeMode(); $('dlg').showModal();
  }
  function openEdit(id) {
    const e=events.find(x=>x.id===id); if(!e) return;
    editingId=id; $('form').reset(); $('dialog-title').textContent='Activiteit bewerken';
    $('title').value=e.title||''; $('category').value=e.category||''; $('color').value=e.color||'blue'; $('detail').value=e.detail||'';
    document.querySelector(`input[name="time-mode"][value="${e.mode==='range'?'range':'single'}"]`).checked=true;
    setTime('start',e.start||e.time||'09:00'); setTime('end',e.end||'10:00'); $('delete-current').classList.remove('hidden'); updateTimeMode(); $('dlg').showModal();
  }
  function toggleCompleted(id, row, button) {
    const item=events.find(x=>x.id===id); if(!item) return;
    item.completed=!item.completed; save();
    row.classList.toggle('completed-event',item.completed);
    button.setAttribute('aria-pressed',String(item.completed));
    button.setAttribute('aria-label',item.completed?'Markeer als niet afgerond':'Markeer als afgerond');
    button.title=item.completed?'Ongedaan maken':'Afronden';
    button.classList.remove('just-toggled'); void button.offsetWidth; button.classList.add('just-toggled');
    const title=row.querySelector('.event-title'); if(title) title.classList.toggle('crossed',item.completed);
  }
  function deleteEvent(id) {
    if(!confirm('Wil je deze activiteit verwijderen?')) return;
    events=events.filter(e=>e.id!==id); save(); $('dlg').close(); render();
  }
  $('form').addEventListener('submit',e=>{
    e.preventDefault();
    const mode=currentMode(), start=timeValue('start'), end=mode==='range'?timeValue('end'):'';
    if(mode==='range' && end<=start) { alert('Het einduur moet later zijn dan het beginuur.'); return; }
    const previous=editingId?events.find(x=>x.id===editingId):null;
    const item={id:editingId||`${Date.now()}-${Math.random().toString(16).slice(2)}`,date:iso(selected),title:$('title').value.trim(),mode,start,end,category:$('category').value.trim(),color:$('color').value||'blue',detail:$('detail').value.trim(),completed:previous?.completed===true};
    if(editingId) events=events.map(x=>x.id===editingId?item:x); else events.push(item);
    save(); $('dlg').close(); render();
  });
  $('delete-current').addEventListener('click',()=>{ if(editingId) deleteEvent(editingId); });
  $('add').addEventListener('click',openNew); $('close').addEventListener('click',()=>$('dlg').close());
  document.querySelectorAll('input[name="time-mode"]').forEach(r=>r.addEventListener('change',updateTimeMode));
  $('prev').addEventListener('click',()=>{weekStart=addDays(weekStart,-7);selected=new Date(weekStart);render();});
  $('next').addEventListener('click',()=>{weekStart=addDays(weekStart,7);selected=new Date(weekStart);render();});
  $('today').addEventListener('click',()=>{selected=new Date();selected.setHours(0,0,0,0);weekStart=monday(selected);render();});
  fillTimeSelects(); setTime('start','09:00'); setTime('end','10:00'); updateTimeMode(); render();
  if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
