const names=["MA","DI","WO","DO","VR","ZA","ZO"], key="myweek-events-v1";
const $=id=>document.getElementById(id);
const monday=d=>{d=new Date(d);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d};
const plus=(d,n)=>{let x=new Date(d);x.setDate(x.getDate()+n);return x};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const fmt=d=>d.toLocaleDateString("nl-BE",{day:"numeric",month:"long"});
let start=monday(new Date()), selected=new Date();selected.setHours(0,0,0,0);
let events;try{events=JSON.parse(localStorage.getItem(key))}catch{}
if(!Array.isArray(events)) events=[];
// Verwijder de voorbeeldafspraken uit de eerste versie, ook als er intussen eigen afspraken zijn opgeslagen.
const demoTitles=["Wiskunde","Werk","Examen voorbereiden"];
const beforeDemoCleanup=events.length;
events=events.filter(e=>!demoTitles.includes(e.title));
if(events.length!==beforeDemoCleanup) save();
let editingIndex=null;
function save(){localStorage.setItem(key,JSON.stringify(events))}
function fillTimeSelects(){
  for(let h=0;h<24;h++){const v=String(h).padStart(2,"0");$("start-hour").add(new Option(v,v));$("end-hour").add(new Option(v,v));}
  for(let m=0;m<60;m++){const v=String(m).padStart(2,"0");$("start-minute").add(new Option(v,v));$("end-minute").add(new Option(v,v));}
}
function setTime(prefix,value){const [h,m]=(value||"07:00").split(":");$(prefix+"-hour").value=h;$(prefix+"-minute").value=m;}
function getTime(prefix){return $(prefix+"-hour").value+":"+$(prefix+"-minute").value}
function selectedMode(){return document.querySelector('input[name="time-mode"]:checked').value}
function updateTimeMode(){
 const range=selectedMode()==="range";
 $("end-label").hidden=!range;$("time-dash").hidden=!range;
 $("start-label").querySelector("label");
 $("start-label").firstChild.textContent=range?"Begint om":"Uur";
}
function render(){
 $("range").textContent=fmt(start)+" – "+fmt(plus(start,6));$("days").innerHTML="";
 for(let i=0;i<7;i++){let d=plus(start,i),b=document.createElement("button");b.className="day"+(iso(d)===iso(selected)?" selected":"");b.innerHTML=`<strong>${names[i]}</strong><span>${d.getDate()}</span>${events.some(e=>e.date===iso(d))?'<i class="dot"></i>':''}`;b.onclick=()=>{selected=d;render()};$("days").append(b)}
 $("date-title").textContent=names[(selected.getDay()+6)%7]+" "+fmt(selected);
 let list=events.map((event,index)=>({event,index})).filter(x=>x.event.date===iso(selected)).sort((a,b)=>a.event.time.localeCompare(b.event.time));
 $("count").textContent=list.length+" geplande "+(list.length===1?"activiteit":"activiteiten");$("events").innerHTML="";
 if(!list.length){$("events").innerHTML='<div class="empty"><b>Nog niets gepland</b><p>Voeg zelf een activiteit toe aan deze dag.</p><button id="empty-add">＋ Activiteit toevoegen</button></div>';$("empty-add").onclick=()=>openDialog();return}
 list.forEach(({event:e,index})=>{
  let row=document.createElement("div");row.className="event";
  let time=document.createElement("div");time.className="time";time.textContent=e.endTime?`${e.time} – ${e.endTime}`:e.time;
  let card=document.createElement("div");card.className="card";
  let top=document.createElement("div");top.className="cardtop";
  let title=document.createElement("span");title.textContent=e.title;
  let cat=document.createElement("span");cat.className="cat";cat.textContent=e.category||"";
  let detail=document.createElement("div");detail.className="detail";detail.textContent=e.detail||"";
  top.append(title,cat);card.append(top,detail);
  let actions=document.createElement("div");actions.className="event-actions";
  let edit=document.createElement("button");edit.type="button";edit.className="edit-button";edit.textContent="Bewerken";edit.onclick=()=>openDialog(index);
  let remove=document.createElement("button");remove.type="button";remove.className="remove-button";remove.textContent="Verwijderen";remove.onclick=()=>deleteEvent(index);
  actions.append(edit,remove);card.append(actions);row.append(time,card);$("events").append(row);
 });
}
function openDialog(index=null){
 editingIndex=index;
 $("form").reset();
 $("dialog-title").textContent=index===null?"Nieuwe activiteit":"Activiteit bewerken";
 $("save-button").textContent=index===null?"Activiteit opslaan":"Wijzigingen opslaan";
 $("delete-event").hidden=index===null;
 const e=index===null?null:events[index];
 document.querySelector(`input[name="time-mode"][value="${e&&e.endTime?"range":"single"}"]`).checked=true;
 setTime("start",e?.time||"07:00");setTime("end",e?.endTime||"08:00");
 $("title").value=e?.title||"";$("category").value=e?.category||"";$("detail").value=e?.detail||"";
 updateTimeMode();$("dlg").showModal();
}
function deleteEvent(index){
 if(!confirm("Wil je deze activiteit verwijderen?"))return;
 events.splice(index,1);save();render();
 if($("dlg").open)$("dlg").close();
}
fillTimeSelects();
document.querySelectorAll('input[name="time-mode"]').forEach(r=>r.addEventListener("change",updateTimeMode));
$("add").onclick=()=>openDialog();$("close").onclick=()=>$("dlg").close();
$("delete-event").onclick=()=>{if(editingIndex!==null)deleteEvent(editingIndex)};
$("form").onsubmit=e=>{
 e.preventDefault();
 const startTime=getTime("start"),endTime=selectedMode()==="range"?getTime("end"):null;
 if(endTime&&endTime<=startTime){alert("Het einduur moet na het beginuur liggen.");return}
 const event={date:editingIndex===null?iso(selected):events[editingIndex].date,time:startTime,...(endTime?{endTime}:{}),title:$("title").value.trim(),detail:$("detail").value.trim(),category:$("category").value.trim()};
 if(editingIndex===null)events.push(event);else events[editingIndex]=event;
 save();$("dlg").close();render();
};
$("prev").onclick=()=>{start=plus(start,-7);selected=new Date(start);render()};
$("next").onclick=()=>{start=plus(start,7);selected=new Date(start);render()};
$("today").onclick=()=>{selected=new Date();selected.setHours(0,0,0,0);start=monday(selected);render()};
document.querySelectorAll("nav button").forEach((b,i)=>b.onclick=()=>{if(i){alert("Deze pagina bouwen we in een volgende versie.");return}document.querySelectorAll("nav button").forEach(x=>x.classList.remove("active"));b.classList.add("active")});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();
