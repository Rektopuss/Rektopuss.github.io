import {standings, start, change, limits} from './episode.js';
import {finishCard} from './story.js';

const $ = id => document.getElementById(id);
const game = $('game');
const offer=document.querySelector('.shell > .offer');
$('reset').append(offer.cloneNode(true));
const fmt = n => new Intl.NumberFormat('lv-LV').format(n);
const unit = n => Math.abs(n)%10===1 && Math.abs(n)%100!==11 ? 'punkts' : 'punkti';
const signed = n => (n>0?'+':'') + fmt(n);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let key, episode, data;
let questions, board, bets = [], phase = 'home', choice, amount, busy = false;


let draft='', restartTarget;
const temporary=new Map();
function readSave(id) {
  if(temporary.has(id)) return temporary.get(id);
  try { return JSON.parse(localStorage.getItem(id)); }
  catch(error) { if(!(error instanceof SyntaxError)) $('warning').hidden=false; }
}
function save() {
  const state={bets,phase};
  if(phase==='open') Object.assign(state,{choice,draft});
  const raw=JSON.stringify(state);
  try {
    localStorage.setItem(key,raw);
    temporary.delete(key);
  } catch {
    temporary.set(key,JSON.parse(raw));
    $('warning').hidden=false;
  }
}
function askRestart(number) {
  $('notice').textContent=number+'. sērijas progress tiks dzēsts. Sāksi ar 3 000 punktiem.';
  $('reset').showModal();
  $('confirm').onclick=()=>{
    $('reset').close();
    if(location.hash) {
      bets=[];
      show('open',true);
    } else {
      restartTarget=number;
      location.hash='serija-'+number;
    }
  };
}
$('cancel').onclick=()=>$('reset').close();
function restore() {
  try {
    const saved = readSave(key);
    if (!saved) return;
    if (!['open','locked','result','end'].includes(saved.phase) ||
        !Array.isArray(saved.bets) || saved.bets.length>15 ||
        (saved.phase==='open' && saved.bets.length===15) ||
        (saved.phase==='end' && saved.bets.length!==15) ||
        (['locked','result'].includes(saved.phase) && !saved.bets.length)) return;
    saved.bets.reduce((p,b,i) => {
      if (!Array.isArray(b)) throw Error();
      return p+change(p,i,b,data.rounds[i][0]);
    },start);
    bets=saved.bets;
    phase=saved.phase;
    if(phase==='open'){
      choice=[1,2].includes(saved.choice)?saved.choice:0;
      draft=typeof saved.draft==='string'?saved.draft.slice(0,7):'';
    }
  } catch {}
}
function count(el,from,to) {
  if (reduced.matches || from===to) return;
  const t = performance.now();
  function frame(now) {
    const f = Math.min(1,Math.max(0,(now-t)/850));
    el.textContent = fmt(Math.round(to+(from-to)*(1-f)**3));
    if(f<1 && el.isConnected) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function track(name) {
  window.trackShow?.(name, episode.number, Number(game.dataset.question), episode.demo);
}
function show(next, restart=false) {
  if(next==='open'){choice=0;draft=''}
  phase=next;
  save();
  draw(true);
  if(next==='open' && !bets.length) track(restart ? 'game_restart' : 'game_start');
  track({open:'question_view', locked:'answer_submit', result:'answer_reveal', end:'game_complete'}[next]);
  game.focus({preventScroll:true});
  window.scrollTo(0,0);
  busy=true;
  setTimeout(()=>busy=false,320);
}
function action(label) {
  const id={home:'game_start',open:'lock_answer',locked:'reveal_answer',result:bets.length===15?'results':'next_question'}[phase];
  return '<button class="primary" data-analytics-action="'+id+'" id="go">'+label+' <span aria-hidden="true">→</span></button>';
}
function revealFeedback(won) {
  const card=game.querySelector('section');
  card.classList.add(won?'hit':'miss');
  if(reduced.matches || !won) return;

  const canvas=document.createElement('canvas');
  canvas.className='confetti';
  canvas.setAttribute('aria-hidden','true');
  game.append(canvas);
  const ctx=canvas.getContext('2d');
  if(!ctx){canvas.remove();return}
  const w=innerWidth,h=innerHeight,scale=Math.min(devicePixelRatio,2);
  canvas.width=w*scale;
  canvas.height=h*scale;
  ctx.scale(scale,scale);
  const colors=['#c4ff00','#ff4ca4','#ffdc58','#5fffea','#be91ff','#fff'];
  const span=Math.min(w,740);
  const bits=Array.from({length:w<600?88:132},(_,i)=>({
    side:i%2?1:-1, speed:.18+Math.random()*.54, lift:.95+Math.random()*.6,
    delay:Math.random()*.14, spin:8+Math.random()*14,
    angle:Math.random()*6.28, size:5+Math.random()*5,color:colors[i%colors.length]
  }));
  const startTime=performance.now();
  function frame(now){
    const elapsed=(now-startTime)/1000;
    if(!canvas.isConnected || elapsed>1.8 || reduced.matches){canvas.remove();return}
    ctx.clearRect(0,0,w,h);
    for(const bit of bits){
      const t=elapsed-bit.delay;
      if(t<0)continue;
      const x=w/2+bit.side*span*(.5-bit.speed*(1-Math.exp(-1.6*t)));
      const y=h*(.69-bit.lift*t+.92*t*t)+Math.sin(t*9+bit.angle)*8;
      if(y>h+20)continue;
      ctx.save();
      ctx.globalAlpha=Math.min(1,(1.8-elapsed)*3);
      ctx.translate(x,y);
      ctx.rotate(bit.angle+bit.side*t*bit.spin*.45);
      ctx.scale(Math.cos(bit.angle+t*bit.spin),1);
      ctx.fillStyle=bit.color;
      ctx.fillRect(-bit.size*.4,-bit.size*.7,bit.size*.8,bit.size*1.4);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function openRecap(){
  const dialog=$('recap');
  const names=['Tu',...data.names];
  let points=start;
  const history=bets.map((bet,i)=>{
    const [correct,...others]=data.rounds[i];
    const delta=change(points,i,bet,correct);
    points+=delta;
    return {correct,entries:[bet,...others],scores:[{points,delta},...board[i]]};
  });
  const gain=n=>`<b class="${n>0?'win':n<0?'loss':''}">${signed(n)}</b>`;
  const person=j=>`<th scope="row">${escape(names[j])}</th>`;
  function question(i){
    const q=questions[i],{correct,entries,scores}=history[i];
    const answer=n=>escape(q['answer'+n]);
    return `<details ${i%5===0?'open':''}>
      <summary><span>${i+1}. ${escape(q.question)}</span>${gain(scores[0].delta)}</summary>
      <p>Pareizā atbilde <strong>${answer(correct)}</strong></p>
      <table aria-label="${i+1}. jautājuma rezultāti">
        <thead><tr><th>Atbilde</th><th>Likme</th><th>+/−</th><th>Kopā</th></tr></thead>
        <tbody>${scores.map((s,j)=>{
          const entry=entries[j];
          const label=!entry?'Bez likmes':entry[0]===correct?'Pareizi':'Nepareizi';
          return `<tr><th scope="row">${escape(names[j])}<small>${entry?answer(entry[0]):'Bez likmes'}</small></th>
            <td>${entry?fmt(entry[1]):'—'}</td><td aria-label="${label} ${signed(s.delta)}">${gain(s.delta)}</td><td>${fmt(s.points)}</td></tr>`;
        }).join('')}</tbody>
      </table></details>`;
  }
  function selectRound(r){
    const first=r*5, last=first+4;
    for(const button of dialog.querySelectorAll('[data-round]'))
      button.setAttribute('aria-pressed',String(Number(button.dataset.round)===r));
    $('recapBody').innerHTML=`<table aria-label="${r+1}. kārtas rezultāti">
      <thead><tr><th>Spēlētājs</th><th>Pareizi</th><th>+/−</th><th>Punkti</th></tr></thead>
      <tbody>${history[last].scores.map((s,j)=>{
        const from=first?history[first-1].scores[j].points:start;
        const hits=history.slice(first,last+1).filter(h=>h.scores[j].delta>0).length;
        return `<tr>${person(j)}<td>${hits}/5</td><td>${gain(s.points-from)}</td><td>${fmt(s.points)}</td></tr>`;
      }).join('')}</tbody></table>
      <h3>Jautājumi</h3>${Array.from({length:5},(_,k)=>question(first+k)).join('')}`;
    dialog.scrollTop=0;
  }
  dialog.innerHTML=`<div class="recapHead"><div><span class="tag">${episode.number}. sērija</span><h2>Kārtu pārskats</h2></div>
    <button id="closeRecap" aria-label="Aizvērt pārskatu" autofocus>×</button></div>
    <div class="rounds">${[0,1,2].map(r=>`<button data-round="${r}">${r+1}. kārta</button>`).join('')}</div>
    <div id="recapBody"></div>`;
  dialog.append(offer.cloneNode(true));
  $('closeRecap').onclick=()=>dialog.close();
  for(const button of dialog.querySelectorAll('[data-round]'))
    button.onclick=()=>selectRound(Number(button.dataset.round));
  selectRound(0);
  dialog.showModal();
  dialog.scrollTop=0;
}

function draw(animate=false) {
  game.dataset.episode=episode.number;
  const question=phase==='open' ? bets.length+1 : bets.length;
  if(phase==='home'||phase==='end') delete game.dataset.question;
  else game.dataset.question=question;
  if (phase==='home') {
    game.innerHTML = `<section class="intro">
      <img class="coin" src="coin.svg" alt="">
      <p class="tag">${episode.number}. sērija • 15 jautājumi</p>
      <h1>Vai pārspēsi<br>šova dalībniekus?</h1>
      <p>Sāc ar 3 000 punktiem. Izvēlies atbildi un liec likmi pirms katra video uzdevuma.</p>
      ${action('Sākt spēli')}
      <small>${!episode.demo?'Atklāj atbildes savā tempā.':'Pareizās atbildes un dalībnieku likmes ir izdomātas.'}</small>
    </section>`;
    $('go').onclick=()=>show('open');
    return;
  }
  const open=phase==='open', end=phase==='end', result=phase==='result'||end;
  const i=bets.length-(open?0:1), q=questions[i], correct=data.rounds[i][0];
  const before=bets.slice(0,i).reduce((p,b,k)=>p+change(p,k,b,data.rounds[k][0]),start);
  const delta=result?change(before,i,bets[i],correct):0, points=before+delta;
  const {min,max,cap}=limits(before,i);
  if(!open) [choice,amount]=bets[i];
  const rows=[...board[i],{name:'Tu',points,delta,you:true}].sort((a,b)=>b.points-a.points);
  const rank=p=>rows.findIndex(r=>r.points===p)+1;
  const table=`<div class="table"><h3>${end?'Gala rezultāti':'Rezultāti'}</h3>
    ${rows.map((r,j)=>`<div class="row ${r.you?'you':''}" style="--j:${j}">
    <span>${rank(r.points)}.</span><strong>${escape(r.name)}</strong>
    ${end?'':`<small class="${r.delta>0?'win':r.delta<0?'loss':''}">${signed(r.delta)}</small>`}
    <b>${fmt(r.points)}</b></div>`).join('')}</div>`;
  if(end){
    const hits=bets.filter(([answer],k)=>answer===data.rounds[k][0]).length;
    const place=rank(points);
    game.innerHTML=`<section class="final">
      <canvas width="480" height="330" role="img" aria-label="${place}. vieta"></canvas>
      <h1>${fmt(points)} <span>${unit(points)}</span></h1>
      <p>Pareizās atbildes <b>${hits} / 15</b></p>
      ${table}
      <button class="primary" id="share" disabled>Gatavo attēlu…</button>
      <div class="tools"><button id="preview" disabled>Priekšskatījums</button>
      <a id="download" download hidden></a></div>
      <small id="shareNote" role="status"></small>
      <button id="review" aria-haspopup="dialog">Kārtu pārskats <span aria-hidden="true">→</span></button>
      <dialog aria-label="Rezultātu attēls">
        <button id="dismiss" aria-label="Aizvērt">×</button>
        <img alt="Mans Saderam rezultāts un dalībnieku vietas">
        <a download class="primary"></a>
        <small>Saglabā attēlu un pievieno to savam stāstam vai nosūti draugiem.</small>
      </dialog>
      </section><button class="secondary" data-analytics-action="game_restart" id="go">↻ Spēlēt vēlreiz</button>
      <dialog id="recap" aria-label="Kārtu pārskats"></dialog>`;
    $('review').onclick=openRecap;
    game.querySelector('.final dialog').append(offer.cloneNode(true));
    finishCard(game.querySelector('.final'),{
      episode:episode.number,demo:episode.demo,points,unit:unit(points),hits,place,
      rows:rows.map(r=>({...r,rank:rank(r.points)}))
    });
    $('go').onclick=()=>askRestart(episode.number);
    return;
  }
  game.innerHTML=`<section>
    <div class="status"><div><div class="tag">${1+Math.floor(i/5)}. kārta</div>
    <small>Jautājums ${1+i%5} no 5</small></div>
    <div class="score ${result?(delta>0?'win':'loss'):''}"><small>Tavi punkti</small><b id="balance">${fmt(points)}</b></div></div>
    <div class="track">${Array.from({length:5},(_,k)=>'<i class="'+(k<=i%5?'lit':'')+'"></i>').join('')}</div>
    <h2>${escape(q.question)}</h2>
    <div class="answers">${[1,2].map(n=>`<button id="a${n}" aria-pressed="${choice===n}" ${open?'':'disabled'}
      class="${result?(correct===n?'right':choice===n?'wrong':'dim'):choice===n?'chosen':open?'':'dim'}">
      <b>${result&&correct===n?'✓':result&&choice===n?'×':n}</b>${escape(q['answer'+n])}</button>`).join('')}</div>
    ${open?`<div class="wager"><label for="amount">Tava likme</label><small>5–${cap}%</small></div>
    <input id="amount" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="Ievadi punktu skaitu" aria-describedby="range hint">
    <input id="slider" type="range" min="${min}" max="${max}" step="1" value="${min}" aria-label="Pielāgot likmi punktos" aria-describedby="range">
    <div id="range"><span>Min. <b>${fmt(min)}</b></span><span>Maks. <b>${fmt(max)}</b></span></div>
    <small id="hint" role="status"></small>`:result?
    `<h3 role="status" class="${delta>0?'win':'loss'}">${delta>0?'Pareizi!':'Nepareizi!'} ${signed(delta)} ${unit(delta)}</h3>${table}`:
    `<div class="wager" role="status"><span>✓ Likme pieņemta</span><strong>${fmt(amount)} ${unit(amount)}</strong></div>`}
    ${action(open?'Finalizēt likmi':!result?'Atklāt atbildi':i===14?'Gala rezultāti':'Nākamais jautājums')}
  </section><button class="secondary" id="restart">↻ Sākt no jauna</button>`;
  $('restart').onclick=()=>askRestart(episode.number);
  if(result && animate){
    revealFeedback(delta>0);
    count($('balance'),before,points);
    game.querySelectorAll('.row b').forEach((el,j)=>count(el,rows[j].points-rows[j].delta,rows[j].points));
  }
  if(open){
    const slider=$('slider');
    $('amount').value=draft;
    function validate(){
      const raw=$('amount').value;
      amount=/^[0-9]+$/.test(raw)?Number(raw):0;
      const valid=amount>=min && amount<=max;
      const position=Math.max(min,Math.min(max,amount));
      if(slider.valueAsNumber!==position) slider.valueAsNumber=position;
      slider.style.setProperty('--fill',100*(position-min)/Math.max(1,max-min)+'%');
      $('go').disabled=!choice||!valid;
      const typing=document.activeElement===$('amount') && /^[0-9]+$/.test(raw) && raw.length<String(min).length;
      const msg=raw&&!valid&&!typing?'Ievadi veselu skaitli no '+fmt(min)+' līdz '+fmt(max)+'.':'';
      $('amount').setAttribute('aria-invalid',String(!!msg));
      if($('hint').textContent!==msg) {
        $('hint').textContent=msg;
        if(!reduced.matches) $('hint').animate([{opacity:0},{opacity:1}],220);
      }
    }
    for(const n of [1,2]) $('a'+n).onclick=()=>{
      choice=n;
      for(const k of [1,2]){
        $('a'+k).classList.toggle('chosen',k===n);
        $('a'+k).setAttribute('aria-pressed',String(k===n));
      }
      validate();
      save();
    };
    function updateDraft(){
      draft=$('amount').value;
      validate();
      save();
    }
    $('amount').oninput=updateDraft;
    // A tap on the initial minimum can leave the slider value unchanged.
    slider.oninput=slider.onpointerup=slider.onclick=()=>{
      if(draft===slider.value)return;
      $('amount').value=slider.value;
      updateDraft();
    };
    $('amount').onblur=validate;
    validate();
  }
  $('go').onclick=()=>{
    if(busy)return;
    if(open){bets.push([choice,amount]);show('locked')}
    else if(!result)show('result');
    else show(i===14?'end':'open');
  };
}

const loaded=new Map();
async function json(file) {
  if(!loaded.has(file)) {
    const response=await fetch(file,{cache:'no-cache'});
    if(!response.ok) throw Error('Neizdevās ielādēt datus');
    loaded.set(file,await response.json());
  }
  return loaded.get(file);
}

const storageKey = item => ['saderam',item.number,item.demo?'demo':'live',item.version].join(':');
function status(item) {
  try {
    const saved=readSave(storageKey(item));
    if(saved?.phase==='end') return 'Pabeigta · Skatīt rezultātus';
    if(saved?.bets) return 'Turpināt spēli';
  } catch {}
  return 'Spēlēt';
}

function catalog(items) {
  game.innerHTML=`<div class="catalog">
    <img class="coin" src="coin.svg" alt="">
    <div class="tag">Saderam? • Spēlē līdzi</div>
    <h1>Izvēlies sēriju</h1>
    <p>Atrodi sēriju, kuru skaties, un sacenties ar šova dalībniekiem.</p>
    ${items.length>5?'<input id="search" type="search" placeholder="Meklē pēc numura vai nosaukuma" aria-label="Meklēt sēriju">':''}
    <div id="list"></div></div>`;
  function list(query='') {
    const visible=items.filter(item=>(item.number+'. sērija '+item.title).toLocaleLowerCase('lv').includes(query.trim().toLocaleLowerCase('lv')));
    $('list').innerHTML=visible.map(item=>`<a class="episode" data-episode="${item.number}" href="#serija-${item.number}">
      <span class="num">${String(item.number).padStart(2,'0')}</span>
      <span><strong>${item.number}. sērija${item.demo?' · Demo':''}</strong>
      <small>${escape(item.title)}</small><b>${status(item)}</b></span>
      <span aria-hidden="true">→</span></a>${status(item)==='Spēlēt'?'':`<button class="secondary" data-reset="${item.number}">↻ Sākt no jauna</button>`}`).join('') || '<p>Neviena sērija nav atrasta.</p>';
    for(const button of $('list').querySelectorAll('[data-reset]'))
      button.onclick=()=>askRestart(Number(button.dataset.reset));
  }
  list();
  if($('search')) $('search').oninput=e=>list(e.target.value);
}

let navigation=0;
async function route() {
  const request=++navigation;
  delete game.dataset.episode;
  delete game.dataset.question;
  const hash=location.hash;
  const restart=restartTarget;
  restartTarget=undefined;
  $('reset').close();
  $('back').hidden=!hash;
  $('mode').hidden=true;
  game.textContent='Ielādē…';
  window.scrollTo(0,0);
  game.focus({preventScroll:true});
  try {
    const items=await json('episodes.json');
    if(request!==navigation)return;
    if(!Array.isArray(items) || new Set(items.map(x=>x.number)).size!==items.length ||
       items.some(x=>!Number.isSafeInteger(x.number)||x.number<1||typeof x.title!=='string'||
         !Number.isSafeInteger(x.version)||typeof x.demo!=='boolean')) throw Error('Nederīgs sēriju saraksts');
    if(!hash) return catalog(items.sort((a,b)=>b.number-a.number));
    const item=items.find(x=>'#serija-'+x.number===hash);
    if(!item) throw Error('Sērija nav atrasta');
    const payload=await json('episodes/'+item.number+'.json');
    if(request!==navigation)return;
    const valid=s=>typeof s==='string' && s.trim();
    if(!Array.isArray(payload.names)||!payload.names.every(valid)||
       !Array.isArray(payload.questions)||!payload.questions.every(q=>
         [q.question,q.answer1,q.answer2].every(valid)&&Array.isArray(q.bets)&&
         q.bets.every(b=>b===null||(Array.isArray(b)&&b.length===2)))) throw Error('Nepilnīgi dati');
    questions=payload.questions;
    data={names:payload.names,rounds:questions.map(q=>[q.correct,...q.bets])};
    board=standings(data);
    episode=item;
    key=storageKey(item);
    bets=[];
    choice=0;
    draft='';
    busy=false;
    phase='home';
    $('mode').textContent=item.number+'. sērija'+(item.demo?' · Demo':'');
    $('mode').hidden=false;
    track('episode_view');
    if(restart===item.number) return show('open',true);
    restore();
    draw();
    if(phase==='end') track('results_revisit');
    else if(phase!=='home') track('game_resume');
  } catch(error) {
    if(request!==navigation)return;
    window.trackShow?.('game_error');
    console.error(error);
    game.innerHTML='<p>Neizdevās ielādēt spēli.</p><button class="primary" id="retry">Mēģināt vēlreiz</button>';
    $('retry').onclick=route;
  }
}
window.addEventListener('hashchange',route);
route();

