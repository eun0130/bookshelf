/* Day 1 pages: level switch, finished mark, French lines (listen, slow, record). Page turning, answers, fill-in and faces come from the shared textbook engine. */
/* every lesson has two full versions: it carries the switch on every page, and switching keeps the page */
{const L=document.documentElement.dataset.level;
document.querySelectorAll('.pg').forEach(p=>{if(p.dataset.day!=='cover')p.insertAdjacentHTML('afterbegin','<div class="lvsw" role="group" aria-label="Level"><button data-level="easy">Easy</button><button data-level="hard">Detailed</button></div>')});
document.querySelectorAll('button[data-level]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.level===L);
 b.onclick=()=>{try{localStorage.setItem('shelf-level',b.dataset.level)}catch{}if(b.dataset.level===L)return;
  const k=b.closest('.pg').dataset.day,to={why:'idea',teach:'practice'}[k]||k;history.replaceState(null,'','#'+to);try{sessionStorage.setItem('shelf-lvsw',to)}catch{}location.reload()}});
// after switching, the keyboard and screen reader are still on the switch
try{const k=sessionStorage.getItem('shelf-lvsw');sessionStorage.removeItem('shelf-lvsw');if(k)setTimeout(()=>document.querySelector(`.pg[data-day="${CSS.escape(k)}"] button[aria-pressed=true]`)?.focus({preventScroll:true}),150)}catch{}}
/* last page reached = finished; the bookshelf and Review read this */
{const id=document.body.dataset.id,fin=()=>{if(self!==top||cur()!==P.length-1)return;   // inside the bookshelf, the bookshelf marks it, and only while studying
 try{if(!localStorage.getItem('shelf-done-'+id))localStorage.setItem('shelf-done-'+id,Date.now());localStorage.setItem('shelf-done-lv-'+id,document.documentElement.dataset.level)}catch{}};
book.addEventListener('scroll',()=>setTimeout(fin,150));
next.addEventListener('click',()=>{if(cur()===P.length-1)top.location.href=new URL('../index.html#/b/'+id.split('.')[0],location.href).href},true)   // before the engine turns the page: without smooth scrolling the last page would be skipped
}
/* check page: at most one wrong */
document.querySelectorAll('.pg.boss').forEach(pg=>{const all=[...pg.querySelectorAll('.mc')],first=new Map(),r=pg.querySelector('.verdict');
 all.forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||first.has(g))return;first.set(g,'r' in b.dataset);if(first.size<all.length)return;
  const bad=all.filter(x=>!first.get(x)).length;r.hidden=false;r.innerHTML=bad<2?`<b>Passed.</b> ${all.length-bad} of ${all.length} right on the first try.`:`<b>Almost.</b> ${bad} missed. Read the notes under them, then <button>try again</button>`;
  const a=r.querySelector('button');if(a)a.onclick=()=>{first.clear();r.hidden=true;all.forEach(x=>{x.querySelectorAll('button').forEach(q=>q.classList.remove('r','w'));x.querySelector('.fb').className='fb'});pg.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}}))});
/* French lines. The voice stays on this device: only the last take of a line is kept. */
{const au=new Audio();let rec=null;const DB=()=>new Promise((ok,no)=>{const q=indexedDB.open('shelf-voice',1);q.onupgradeneeded=()=>q.result.createObjectStore('v');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const put=async(k,b)=>{const d=await DB();return new Promise((ok,no)=>{const t=d.transaction('v','readwrite');t.objectStore('v').put(b,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})},
get=async k=>{const d=await DB();return new Promise(ok=>{const q=d.transaction('v').objectStore('v').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok()})};
const play=(src,r=1)=>{au.pause();au.src=src;au.preservesPitch=true;au.playbackRate=r;return au.play().catch(()=>{})};
const note=(l,t)=>{let n=l.querySelector('.nt');if(!n){n=document.createElement('p');n.className='nt';n.setAttribute('role','status');l.append(n)}n.textContent=t};
book.addEventListener('scroll',()=>setTimeout(()=>{if(rec&&rec.state==='recording'&&!P[cur()].contains(rec.l))rec.stop()},200));
document.querySelectorAll('.frl').forEach(l=>{const k=l.dataset.k,me=l.querySelector('[data-me]'),rb=l.querySelector('[data-rec]');
 get(k).then(b=>{if(b)me.hidden=false}).catch(()=>{});
 l.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>play('a/'+k+'.mp3',+b.dataset.v));
 me.onclick=async()=>{const b=await get(k);if(b)play(URL.createObjectURL(b))};
 rb.onclick=async()=>{if(rec){if(rec.state==='recording'){if(rec.l!==l)note(l,'Your other recording has been stopped and saved. Tap Record to start here.');rec.stop()}return}
  if(!navigator.mediaDevices||!window.MediaRecorder)return note(l,'This browser cannot record.');
  rec={};note(l,'Opening the microphone.');let st,r;const off=()=>{rec=null;if(st)st.getTracks().forEach(t=>t.stop())};
  try{st=await navigator.mediaDevices.getUserMedia({audio:true});r=new MediaRecorder(st)}catch{off();return note(l,'The microphone is off. Allow it in the browser, then try again.')}
  if(!P[cur()].contains(l)){off();return note(l,'Not recorded: you left this page. Tap Record to start.')}
  const c=[];rec=r;r.l=l;r.ondataavailable=e=>c.push(e.data);rb.textContent='Stop';note(l,'Recording. Say the line, then tap Stop.');
  r.onstop=async()=>{clearTimeout(r.t);clearInterval(r.i);rec=null;st.getTracks().forEach(t=>t.stop());rb.textContent='Record again';try{await put(k,new Blob(c,{type:r.mimeType}));me.hidden=false;note(l,'Saved on this device. Tap Listen, then My voice, and compare.')}catch{note(l,'The recording could not be saved on this device.')}};
  r.start();const t0=Date.now(),mx=+(l.dataset.take||12);if(mx>12)r.i=setInterval(()=>note(l,`Recording: ${Math.round((Date.now()-t0)/1000)} seconds. Tap Stop to end.`),5000);r.t=setTimeout(()=>r.state==='recording'&&r.stop(),mx*1000)}})}
/* picture helpers for the lesson scripts: F skips pictures of a level that is switched off; live redraws a simulation */
const E=id=>document.getElementById(id),F=(id,h)=>{const e=E(id);if(e)e.innerHTML=h},live=(ids,f)=>{if(!E(ids[0]))return;ids.forEach(i=>E(i).addEventListener('input',f));f()};
