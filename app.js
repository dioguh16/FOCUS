(() => {
  "use strict";
  const APP_VERSION = "1.0.1";
  const STORAGE_KEY = "focus-data-v1";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const todayKey = () => { const d = new Date(); const y=d.getFullYear(); const m=String(d.getMonth()+1).padStart(2,"0"); const day=String(d.getDate()).padStart(2,"0"); return `${y}-${m}-${day}`; };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now()+"-"+Math.random().toString(16).slice(2));
  const blankData = () => ({tasks:[],inbox:[],projects:[],habits:[],reviews:[],energy:{},settings:{version:APP_VERSION}});
  let data = loadData();
  let activeTaskId = null, timerInterval = null, remaining = 600, timerRunning = false;

  function loadData(){try{return {...blankData(),...JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}")};}catch{return blankData();}}
  function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(data));renderAll();}
  function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300);}
  function dateText(){const d=new Date();return new Intl.DateTimeFormat("pt-PT",{weekday:"long",day:"numeric",month:"long"}).format(d);}
  function showView(name){$$(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));$$("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));window.scrollTo({top:0,behavior:"smooth"});if(name==="today")renderToday();}
  $$("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
  $("#date-label").textContent=dateText();
  $("#version-label").textContent="v"+APP_VERSION;

  function taskRow(task, showProject=false){const project=data.projects.find(p=>p.id===task.projectId);return `<div class="task-row ${task.done?"done":""}"><input class="task-check" type="checkbox" data-task-check="${task.id}" ${task.done?"checked":""} aria-label="Concluir tarefa"><span class="task-name">${escapeHTML(task.title)}</span>${showProject&&project?`<span class="task-meta">${escapeHTML(project.name)}</span>`:""}<button class="task-delete" data-task-delete="${task.id}" aria-label="Apagar tarefa">×</button></div>`;}
  function bindTaskRows(){ $$("[data-task-check]").forEach(el=>el.addEventListener("change",()=>{const t=data.tasks.find(x=>x.id===el.dataset.taskCheck);if(t){t.done=el.checked;t.completedAt=t.done?todayKey():null;save();}})); $$("[data-task-delete]").forEach(el=>el.addEventListener("click",()=>{data.tasks=data.tasks.filter(t=>t.id!==el.dataset.taskDelete);save();})); }
  function renderToday(){
    const todayTasks=data.tasks.filter(t=>!t.done);
    const priorities=data.tasks.filter(t=>t.priority && !t.done).slice(0,3);
    $("#priority-list").innerHTML=priorities.map(t=>taskRow(t,true)).join("")||'<div class="empty-state">Escolhe até três tarefas para orientar o teu dia.</div>';
    $("#priority-progress").textContent=`${data.tasks.filter(t=>t.priority&&t.done).length+priorities.length} de 3`;
    const next=priorities[0]||todayTasks[0];
    activeTaskId=next?.id||null;
    $("#next-action-content").innerHTML=next?`<strong>${escapeHTML(next.title)}</strong><p>${next.priority?"Uma das tuas prioridades.":"Uma tarefa de cada vez."}</p>`:'<div class="empty-orb">→</div><p>Adiciona uma tarefa ou escolhe uma prioridade para começar.</p>';
    const others=todayTasks.filter(t=>!t.priority);
    $("#other-task-list").innerHTML=others.slice(0,8).map(t=>taskRow(t,true)).join("");
    $("#empty-tasks").style.display=others.length?"none":"block";
    bindTaskRows();
    $$("#today-energy button").forEach(b=>b.setAttribute("aria-pressed",String((data.energy[todayKey()]||"normal")===b.dataset.energy)));
  }
  function renderInbox(){
    $("#inbox-count").textContent=data.inbox.length;$("#inbox-total").textContent=`${data.inbox.length} itens`;
    $("#inbox-list").innerHTML=data.inbox.map(item=>`<div class="inbox-item"><span>${escapeHTML(item.text)}</span><button data-inbox-task="${item.id}">Transformar em tarefa</button><button class="remove-inbox" data-inbox-delete="${item.id}" aria-label="Apagar">×</button></div>`).join("");
    $("#inbox-empty").style.display=data.inbox.length?"none":"block";
    $$("[data-inbox-task]").forEach(b=>b.addEventListener("click",()=>{const item=data.inbox.find(i=>i.id===b.dataset.inboxTask);if(item){data.tasks.push({id:uid(),title:item.text,done:false,priority:false,projectId:"",createdAt:todayKey()});data.inbox=data.inbox.filter(i=>i.id!==item.id);save();toast("Adicionado às tarefas.");}}));
    $$("[data-inbox-delete]").forEach(b=>b.addEventListener("click",()=>{data.inbox=data.inbox.filter(i=>i.id!==b.dataset.inboxDelete);save();}));
  }
  function renderProjects(){
    $("#projects-list").innerHTML=data.projects.map(p=>{const tasks=data.tasks.filter(t=>t.projectId===p.id);const open=tasks.filter(t=>!t.done);return `<article class="project-card"><h3>${escapeHTML(p.name)}</h3><p>${tasks.filter(t=>t.done).length} de ${tasks.length} tarefas concluídas</p><form class="project-next" data-project-task="${p.id}"><input name="next" maxlength="140" placeholder="Próxima ação concreta"><button>＋</button></form>${open.slice(0,4).map(t=>`<div class="project-task-line">${taskRow(t)}</div>`).join("")}<div class="project-footer"><span class="task-meta">${open.length} por fazer</span><button data-project-delete="${p.id}">Apagar projeto</button></div></article>`;}).join("");
    $("#projects-empty").style.display=data.projects.length?"none":"block";
    $$("[data-project-task]").forEach(f=>f.addEventListener("submit",e=>{e.preventDefault();const title=new FormData(f).get("next").trim();if(!title)return;data.tasks.push({id:uid(),title,done:false,priority:false,projectId:f.dataset.projectTask,createdAt:todayKey()});save();toast("Próxima ação adicionada.");}));
    $$("[data-project-delete]").forEach(b=>b.addEventListener("click",()=>{if(confirm("Apagar este projeto? As tarefas associadas ficam sem projeto.")){data.projects=data.projects.filter(p=>p.id!==b.dataset.projectDelete);data.tasks.forEach(t=>{if(t.projectId===b.dataset.projectDelete)t.projectId="";});save();}}));
    bindTaskRows();
  }
  function renderHabits(){
    const records=[...data.habits].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,7);
    $("#habit-history").innerHTML=records.map(r=>`<div class="history-item"><strong>${new Date(r.date+"T12:00:00").toLocaleDateString("pt-PT",{day:"numeric",month:"short"})}</strong><br>${[r.sleep?`Sono: ${r.sleep} h`:"",r.movement?`Movimento: ${r.movement==="yes"?"sim":"ainda não"}`:"",r.food?`Alimentação: ${r.food==="regular"?"regular":"irregular"}`:"",r.focus?`Concentração: ${{good:"boa",mixed:"razoável",hard:"difícil"}[r.focus]}`:""].filter(Boolean).join(" · ")||"Sem indicadores registados"}</div>`).join("")||'<div class="empty-state">Ainda não existem registos.</div>';
    const today=data.habits.find(h=>h.date===todayKey());if(today){$("#sleep-input").value=today.sleep||"";$("#movement-input").value=today.movement||"";$("#food-input").value=today.food||"";$("#focus-input").value=today.focus||"";}
  }
  function renderReview(){
    const completed=data.tasks.filter(t=>t.done&&t.completedAt&&t.completedAt>=weekStart()).length;
    $("#review-stats").innerHTML=`<div class="stat-card"><strong>${completed}</strong><span>Tarefas concluídas esta semana</span></div><div class="stat-card"><strong>${data.tasks.filter(t=>!t.done).length}</strong><span>Tarefas por fazer</span></div><div class="stat-card"><strong>${data.projects.length}</strong><span>Projetos ativos</span></div>`;
    const latest=data.reviews[data.reviews.length-1];if(latest){$("#review-good").value=latest.good||"";$("#review-hard").value=latest.hard||"";$("#review-next").value=latest.next||"";}
  }
  function weekStart(){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toISOString().slice(0,10);}
  function renderAll(){renderToday();renderInbox();renderProjects();renderHabits();renderReview();}
  function openTaskModal(title=""){ $("#task-title").value=title;$("#task-project").innerHTML='<option value="">Sem projeto</option>'+data.projects.map(p=>`<option value="${p.id}">${escapeHTML(p.name)}</option>`).join("");$("#modal").classList.remove("hidden");setTimeout(()=>$("#task-title").focus(),50);}
  function closeTaskModal(){$("#modal").classList.add("hidden");}
  $("#add-task").addEventListener("click",()=>openTaskModal());$("#choose-priority").addEventListener("click",()=>openTaskModal());$("#quick-add-top").addEventListener("click",()=>{showView("inbox");$("#capture-input").focus();});
  $("#modal-close").addEventListener("click",closeTaskModal);$("#modal-cancel").addEventListener("click",closeTaskModal);$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeTaskModal();});
  $("#task-form").addEventListener("submit",e=>{e.preventDefault();const title=$("#task-title").value.trim();if(!title)return;const priority=$("#view-today").classList.contains("active")&&data.tasks.filter(t=>t.priority&&!t.done).length<3;data.tasks.push({id:uid(),title,done:false,priority,projectId:$("#task-project").value,createdAt:todayKey()});closeTaskModal();save();toast(priority?"Prioridade adicionada.":"Tarefa adicionada.");});
  $("#capture-form").addEventListener("submit",e=>{e.preventDefault();const text=$("#capture-input").value.trim();if(!text)return;data.inbox.unshift({id:uid(),text,createdAt:todayKey()});$("#capture-input").value="";save();toast("Guardado na captura.");});
  $("#project-form").addEventListener("submit",e=>{e.preventDefault();const name=$("#project-input").value.trim();if(!name)return;data.projects.push({id:uid(),name,createdAt:todayKey()});$("#project-input").value="";save();toast("Projeto criado.");});
  $$("#today-energy button").forEach(b=>b.addEventListener("click",()=>{data.energy[todayKey()]=b.dataset.energy;save();}));
  $("#habit-form").addEventListener("submit",e=>{e.preventDefault();const record={date:todayKey(),sleep:$("#sleep-input").value,movement:$("#movement-input").value,food:$("#food-input").value,focus:$("#focus-input").value};data.habits=data.habits.filter(h=>h.date!==todayKey());data.habits.push(record);save();toast("Registo guardado.");});
  $("#review-form").addEventListener("submit",e=>{e.preventDefault();data.reviews.push({date:todayKey(),good:$("#review-good").value,hard:$("#review-hard").value,next:$("#review-next").value});save();$("#review-saved").textContent="Revisão guardada neste dispositivo.";toast("Revisão guardada.");});
  function openFocus(){const task=data.tasks.find(t=>t.id===activeTaskId);$("#focus-task-name").textContent=task?task.title:"Escolhe uma tarefa pequena e começa por apenas dez minutos.";remaining=600;timerRunning=false;updateTimer();$("#timer-start").textContent="Iniciar";$("#focus-overlay").classList.remove("hidden");}
  function updateTimer(){$("#timer-display").textContent=`${String(Math.floor(remaining/60)).padStart(2,"0")}:${String(remaining%60).padStart(2,"0")}`;}
  function stopTimer(){clearInterval(timerInterval);timerInterval=null;timerRunning=false;}
  $("#start-focus").addEventListener("click",openFocus);$("#focus-close").addEventListener("click",()=>{stopTimer();$("#focus-overlay").classList.add("hidden");});$("#timer-reset").addEventListener("click",()=>{stopTimer();remaining=600;updateTimer();$("#timer-start").textContent="Iniciar";$("#timer-message").textContent="Dez minutos são suficientes para começar.";});
  $("#timer-start").addEventListener("click",()=>{if(timerRunning){stopTimer();$("#timer-start").textContent="Continuar";return;}timerRunning=true;$("#timer-start").textContent="Pausar";timerInterval=setInterval(()=>{remaining--;updateTimer();if(remaining<=0){stopTimer();$("#timer-start").textContent="Concluído";$("#timer-message").textContent="Boa. Fizeste os teus dez minutos. Decide se queres continuar ou parar.";toast("Os dez minutos terminaram.");}},1000);});
  $("#export-data").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`focus-backup-${todayKey()}.json`;a.click();URL.revokeObjectURL(a.href);});
  $("#import-data").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const parsed=JSON.parse(await file.text());if(!parsed||!Array.isArray(parsed.tasks)||!Array.isArray(parsed.projects))throw new Error();if(!confirm("Importar esta cópia e substituir os dados atuais?"))return;data={...blankData(),...parsed};save();toast("Dados importados.");}catch{alert("Não foi possível importar. Verifica se selecionaste um ficheiro FOCUS válido.");}e.target.value="";});
  $("#clear-data").addEventListener("click",()=>{if(confirm("Tens a certeza? Esta ação apaga tarefas, projetos, hábitos e revisões guardados neste navegador.")){data=blankData();save();toast("Dados apagados.");}});
  async function checkForUpdates(){
    try{const response=await fetch("./version.json?check="+Date.now(),{cache:"no-store"});if(!response.ok)return;const remote=await response.json();if(remote.version&&remote.version!==APP_VERSION){$("#update-version").textContent=` Versão ${remote.version}`;$("#update-banner").classList.remove("hidden");$("#update-now").onclick=async()=>{if("serviceWorker"in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg)await reg.update();}location.reload();};}}
    catch(err){console.info("A verificação de versão não foi possível (pode estar offline).",err);}
  }
  if("serviceWorker"in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(err=>console.warn("Service worker indisponível:",err)));}
  renderAll();checkForUpdates();
})();