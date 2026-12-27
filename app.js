const KEY='fittrack-v1';
const today=()=>new Date().toISOString().slice(0,10);
const defaults={targets:{kcal:2400,p:160,c:316,f:75},meals:{},workouts:[],weights:[],steps:6000,week:{},weekStart:''};
let state;
try{state={...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')};state.targets={...defaults.targets,...state.targets};state.meals=state.meals||{};state.workouts=state.workouts||[];state.weights=state.weights||[];state.week=state.week||{};}catch(e){state=structuredClone(defaults)}
function save(){localStorage.setItem(KEY,JSON.stringify(state));render()}
function el(id){return document.getElementById(id)}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function dayMeals(){return state.meals[today()]||[]}
function sum(key){return dayMeals().reduce((a,m)=>a+Number(m[key]||0),0)}
function pct(v,t){return Math.min(100,Math.max(0,v/Math.max(1,t)*100))}
function renderNutrition(){
 const kcal=sum('kcal'),p=sum('p'),c=sum('c'),f=sum('f'),t=state.targets;
 el('kcalTotal').textContent=Math.round(kcal);el('targetDisplay').textContent=t.kcal;el('remaining').textContent=Math.max(0,Math.round(t.kcal-kcal));el('calBar').style.width=pct(kcal,t.kcal)+'%';
 [['pTotal',p,t.p,'pBar'],['cTotal',c,t.c,'cBar'],['fTotal',f,t.f,'fBar']].forEach(([id,v,target,bar])=>{el(id).textContent=`${Math.round(v)} / ${target} g`;el(bar).style.width=pct(v,target)+'%'});
 const ms=dayMeals();el('mealList').className=ms.length?'':'list-empty';
 el('mealList').innerHTML=ms.length?ms.map(m=>`<div class="item"><div><strong>${esc(m.name)}</strong><small>P ${m.p} g · G ${m.c} g · L ${m.f} g</small></div><div class="right"><strong>${m.kcal} kcal</strong><br><button class="danger" data-del-meal="${m.id}">Supprimer</button></div></div>`).join():'Aucun repas enregistré aujourd’hui.';
 ['kcal','p','c','f'].forEach(k=>el(({kcal:'targetKcal',p:'targetProt',c:'targetCarbs',f:'targetFat'})[k]).value=t[k]);
}
function renderTraining(){
 const ws=state.workouts;el('workoutList').className=ws.length?'':'list-empty';
 el('workoutList').innerHTML=ws.length?ws.slice().reverse().map(w=>`<div class="item"><div><strong>${esc(w.exercise)}</strong><small>${esc(w.date)} · ${esc(w.session)} · ${w.sets} × ${w.reps}</small></div><div class="right"><strong>${w.load} kg</strong><br><button class="danger" data-del-workout="${w.id}">Supprimer</button></div></div>`).join():'Aucun exercice enregistré.';
 const names=['Séance 1','Séance 2','Séance 3','Séance 4','Séance 5'];
 el('weekChecks').innerHTML=names.map(n=>`<label style="display:flex;gap:10px;align-items:center;color:var(--text)"><input type="checkbox" data-week="${n}" style="width:18px;height:18px" ${state.week[n]?'checked':''}> ${n}</label>`).join('');
}
function drawChart(){
 const canvas=el('weightChart'),ctx=canvas.getContext('2d'),d=state.weights.slice().sort((a,b)=>a.date.localeCompare(b.date));
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#101927';ctx.fillRect(0,0,canvas.width,canvas.height);
 if(!d.length){ctx.fillStyle='#aab6c7';ctx.font='20px system-ui';ctx.fillText('Ajoute plusieurs mesures pour voir la courbe.',30,145);return}
 const vals=d.map(x=>x.value),min=Math.min(...vals)-1,max=Math.max(...vals)+1, left=60,right=25,top=25,bottom=45,w=canvas.width-left-right,h=canvas.height-top-bottom;
 ctx.strokeStyle='#344257';ctx.lineWidth=1;ctx.fillStyle='#aab6c7';ctx.font='15px system-ui';
 for(let i=0;i<5;i++){let y=top+i*h/4;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(canvas.width-right,y);ctx.stroke();ctx.fillText((max-i*(max-min)/4).toFixed(1),8,y+5)}
 ctx.strokeStyle='#b5ed58';ctx.lineWidth=4;ctx.beginPath();
 d.forEach((p,i)=>{const x=d.length===1?left+w/2:left+i*w/(d.length-1),y=top+(max-p.value)/(max-min)*h;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
 ctx.stroke();d.forEach((p,i)=>{const x=d.length===1?left+w/2:left+i*w/(d.length-1),y=top+(max-p.value)/(max-min)*h;ctx.fillStyle='#b5ed58';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill()});
 ctx.fillStyle='#aab6c7';ctx.font='13px system-ui';ctx.fillText(d[0].date, left,canvas.height-12);if(d.length>1)ctx.fillText(d[d.length-1].date,canvas.width-right-90,canvas.height-12);
}
function renderProgress(){
 el('steps').value=state.steps;el('stepsSaved').textContent=`Enregistré : ${Number(state.steps).toLocaleString('fr-FR')} pas par jour. Objectif indicatif : 5 000 à 7 000 pas.`;
 const d=state.weights.slice().sort((a,b)=>b.date.localeCompare(a.date));el('weightList').innerHTML=d.map(w=>`<div class="item"><div>${esc(w.date)}</div><div><strong>${w.value.toFixed(1)} kg</strong> <button class="danger" data-del-weight="${w.id}">Supprimer</button></div></div>`).join()||'<p class="muted">Aucune mesure enregistrée.</p>';drawChart();
}
function render(){renderNutrition();renderTraining();renderProgress()}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.screen').forEach(x=>x.hidden=x.id!==b.dataset.tab);if(b.dataset.tab==='progress')drawChart()}));
el('mealForm').addEventListener('submit',e=>{e.preventDefault();const m={id:Date.now(),name:el('mealName').value.trim(),kcal:+el('mealKcal').value,p:+el('mealP').value||0,c:+el('mealC').value||0,f:+el('mealF').value||0};if(!m.name)return;(state.meals[today()]??=[]).push(m);e.target.reset();el('mealKcal').value=0;el('mealP').value=el('mealC').value=el('mealF').value=0;save()});
el('mealList').addEventListener('click',e=>{const id=+e.target.dataset.delMeal;if(!id)return;state.meals[today()]=dayMeals().filter(m=>m.id!==id);save()});
el('clearMeals').addEventListener('click',()=>{if(confirm('Effacer les repas du jour ?')){state.meals[today()]=[];save()}});
el('saveTargets').addEventListener('click',()=>{state.targets={kcal:+el('targetKcal').value||2400,p:+el('targetProt').value||160,c:+el('targetCarbs').value||316,f:+el('targetFat').value||75};save()});
el('workoutForm').addEventListener('submit',e=>{e.preventDefault();state.workouts.push({id:Date.now(),date:today(),session:el('session').value,exercise:el('exercise').value.trim(),sets:+el('sets').value,reps:+el('reps').value,load:+el('load').value});el('exercise').value='';save()});
el('workoutList').addEventListener('click',e=>{const id=+e.target.dataset.delWorkout;if(!id)return;state.workouts=state.workouts.filter(w=>w.id!==id);save()});
el('clearWorkouts').addEventListener('click',()=>{if(confirm('Effacer tout l’historique d’entraînement ?')){state.workouts=[];save()}});
el('weekChecks').addEventListener('change',e=>{if(!e.target.dataset.week)return;state.week[e.target.dataset.week]=e.target.checked;save()});
el('resetWeek').addEventListener('click',()=>{state.week={};save()});
el('weightDate').value=today();
el('weightForm').addEventListener('submit',e=>{e.preventDefault();const date=el('weightDate').value,value=+el('weightValue').value;if(!date||!value)return;const existing=state.weights.find(w=>w.date===date);if(existing)existing.value=value;else state.weights.push({id:Date.now(),date,value});save()});
el('weightList').addEventListener('click',e=>{const id=+e.target.dataset.delWeight;if(!id)return;state.weights=state.weights.filter(w=>w.id!==id);save()});
el('clearWeights').addEventListener('click',()=>{if(confirm('Effacer tout l’historique du poids ?')){state.weights=[];save()}});
el('saveSteps').addEventListener('click',()=>{state.steps=Math.max(0,+el('steps').value||0);save()});
render();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
