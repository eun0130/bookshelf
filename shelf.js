/* The bookshelf: opens every lesson (the two existing sites and the new Day 1 pages) in one reader and remembers "my spot".
   My spot moves only while studying. Search, contents, stars and side links are looking around: the spot stays put until "Study here". */
const $=s=>document.querySelector(s),view=$('#view'),frame=$('#frame'),sheet=$('#sheet');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('shelf-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('shelf-'+k,JSON.stringify(v))}catch{}}};
const raw=k=>{try{return localStorage.getItem(k)}catch{return null}},json=k=>{try{return JSON.parse(raw(k))}catch{return null}};
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const I={shelf:'M4 4h4v16H4zM10 4h4v16h-4zM16.500 5l3.500-1 3 15-3.500 1z',find:'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L21 21',star:'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z',cards:'M4 8h12v12H4zM8 8V4h12v12h-4',pin:'M7 3h10v18l-5-4-5 4z',list:'M4 6h16M4 12h16M4 18h16',x:'M5 5l14 14M19 5L5 19',l:'M15 5l-7 7 7 7',r:'M9 5l7 7-7 7',ok:'M5 13l4 4L19 7',book:'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',out:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const SUB={math:'Math',french:'French',biology:'Biology',chemistry:'Chemistry',physics:'Physics',earth:'Earth',essay:'Essay'},SCI=['biology','chemistry','physics','earth'],GR=['9','10','11','12','U'],gn=g=>g==='U'?'Uni':g;
const KO={math:'수학',french:'불어 프랑스어 français',biology:'생물 생물학 생명과학 life science',chemistry:'화학',physics:'물리 물리학',earth:'지구과학 지질학 earth and space',essay:'에세이 작문 글쓰기 english writing'},KB={'math-12':'미적분','math-u':'calculus 미적분'},GK=g=>g==='U'?'대학 대학교 university college':`grade ${g} ${g}학년`;
/* Science 9 to 12 used to be one book: old links and kept places still work */
const bid=id=>BOOK[id]?id:String(id).replace(/^science-/,'biology-');
const ITEM={},BOOK={};for(const b of BOOKS){BOOK[b.id]=b;b.items=[];for(const g of b.groups)for(const i of g.items){ITEM[i.id]=i;i.b=b;i.g=g;if(i.url)b.items.push(i)}}
const TOP={};for(const k in TOPICS)for(const t of TOPICS[k]){t.s=k;TOP[t.id]=t}
const ROOT=new URL('..',location.href.split('#')[0]).href;

/* ---------- progress: each site's own record is read, never changed ---------- */
const done=i=>i.p==='calc'?!!(raw(`calc12-pass-${i.id}-easy`)||raw(`calc12-pass-${i.id}-hard`)):i.p==='fr'?!!((json(`bcf9-${i.id}-v2`)||{}).done||{}).play:i.b.subj==='essay'?(json('essay-st'+i.b.g)||{})[i.id.split('-')[1]]==='ok':!!raw('shelf-done-'+i.id);
const count=b=>[b.items.filter(done).length,b.items.length];

/* ---------- places: {id, tail, y, label} ---------- */
let spots=store.get('spots',{}),last=store.get('last',null),look=store.get('look',false),stars=store.get('stars',[]),bk=[],fw=[],cur=null,ready=0,want=null,backed=false,from=null;
{const n={},was=last&&spots[last];for(const p of [...Object.values(spots),...stars])if(p.id==='comic2')p.id='day2',p.tail='',p.y=0;   // the trial comic is now Day 2 itself
 for(const p of Object.values(spots)){for(let m;!ITEM[p.id]&&(m=/^(.+)\.(\d+)$/.exec(p.id))&&m[2]>1;)p.id=m[1]+'.'+(m[2]-1),p.tail='',p.y=0;   // a day taken back: the day before
  const i=ITEM[p.id];if(i&&!(n[i.b.id]?.t>p.t))n[i.b.id]=p}spots=n;last=was&&ITEM[was.id]?ITEM[was.id].b.id:null}
const mySpot=()=>last&&spots[last]&&ITEM[spots[last].id]?spots[last]:null;
const keep=()=>{store.set('spots',spots);store.set('last',last);store.set('look',look)};
const urlOf=p=>{const i=ITEM[p.id],u=i.url;return ROOT+(p.tail?u.split('#')[0]+'#'+p.tail:u)};
const name=p=>{const i=ITEM[p.id];return [i.b.name,i.bk?i.t:(i.n&&/^\d/.test(i.n)?(i.p==='self'&&!/^bookshelf/.test(i.url)?'Ch. ':'Day ')+i.n+', ':'')+i.t]};
const FRL={home:'Case','':'Case',comic:'Comic',recap:'Warm-up',book:'Picture book',tenses:'Tenses',practice:'Practice',build:'Sentences',speak:'Voice',write:'Writing',talk:'Interview',interview:'Interview',game:'Solve',play:'Solve'};
/* read the place from the open page; null while it loads or on a page that is not a lesson */
function place(){try{
 const w=frame.contentWindow,d=w.document,path=w.location.href.split('#')[0].split('?')[0].slice(ROOT.length),h=w.location.hash.slice(1);if(d.readyState!=='complete')return null;
 if(path.endsWith('calculus12/lesson.html')){const q=w.eval("typeof S==='undefined'||!L?null:{id:ID.join(''),lv:LV,at:S.at,sec:(SCR.find(s=>s.id===S.at)||{}).sec,n:SCR.findIndex(s=>s.id===S.at)}");return q&&ITEM[q.id]?{id:q.id,tail:`${q.id}-${q.lv}-${q.at}`,y:0,n:q.n,label:({idea:'Idea',steps:'Steps',drill:'Practice',mix:'Mixed',test:'Test'})[q.sec]||'Start'}:null}
 if(path.includes('/essay/')){const i=BOOK[path.startsWith('grade9')?'essay-9':'essay-12'].items.find(i=>i.url.split('#')[1]===h.split('-').slice(0,2).join('-'));return i?{id:i.id,tail:h,y:w.scrollY,label:i.t}:null}
 const i=BOOKS.flatMap(b=>b.items).find(i=>i.url===path||i.url===path+'index.html');if(!i)return null;
 const pg=[...d.querySelectorAll('.pg')];
 if(pg.length){const bk=d.getElementById('book'),n=Math.max(0,Math.min(pg.length-1,Math.round(bk.scrollLeft/bk.clientWidth))),s=pg[n],own=path.startsWith('bookshelf/');return {id:i.id,tail:own?s.dataset.day:'p'+(n+1),y:s.scrollTop,n,end:n===pg.length-1,...(d.body.dataset.two!=null?{lv:d.documentElement.dataset.level}:{}),label:s.dataset.t.replace(/<[^>]*>/g,'')}}
 return {id:i.id,tail:h,y:w.scrollY,label:/^words/.test(h)?'Words':FRL[h.split('-')[0]]||'Case'}}catch{return null}}
const same=(a,b)=>a&&b&&a.id===b.id&&(a.tail||'')===(b.tail||'');
/* the next lesson, or the textbook beside the lesson: still studying */
const follows=(a,b)=>{const D=x=>x.items.filter(i=>!i.bk&&!i.top);if(a.b!==b.b)return a.b.subj===b.b.subj&&GR.indexOf(b.b.g)-GR.indexOf(a.b.g)===1&&D(a.b).at(-1)===a&&D(b.b)[0]===b;if(a.g===b.g&&(a.bk||b.bk))return true;const L=D(a.b);return L.indexOf(a)>=0&&L.indexOf(b)-L.indexOf(a)===1};

/* a lesson opened by its name goes to the place kept in it, never back to its cover */
/* Easy or Detailed is one choice for all lessons. A search result that only Detailed has opens Detailed; back at my spot the old choice returns. */
const level=()=>raw('shelf-level')==='hard'?'hard':'easy',setLevel=l=>{try{localStorage.setItem('shelf-level',l)}catch{}};let lvb=store.get('lvb',null);const keepLv=l=>store.set('lvb',lvb=l);if(lvb&&!store.get('look',false)){setLevel(lvb);keepLv(null)}
function open(p,study){
 const s=mySpot(),o=spots[ITEM[p.id].b.id];if(!p.tail&&o&&o.id===p.id)p=o;if(cur&&!$('#reader').hidden&&!same(cur,p))push(cur);
 look=!(study||!s||same(s,p));
 if(!look&&study)moved(ITEM[p.id].b.id);
 if(p.lv&&level()!==p.lv){if(look&&!lvb)keepLv(level());setLevel(p.lv)}
 backed=false;keep();load(p)}
/* my spot moves to another place on purpose: both places are remembered, so one tap undoes it, until the first page turn */
function moved(b,here){const p=mySpot();from=p&&(last!==b||here)?{b:last,p,k:b,old:spots[b]}:null;last=b}
const undoBar=()=>`<p>New spot: ${esc(BOOK[from.k].name)}</p><button class="here" data-a="undo">${from.b===from.k?'Undo':'Back to '+esc(BOOK[from.b].name)}</button>`;
function push({lv,...p}){if(!same(bk.at(-1),p))bk.push(p);bk=bk.slice(-30);fw=[]}
function load(p){
 if(!look&&lvb){setLevel(lvb);keepLv(null)}
 const inSheet=sheet.open&&history.state&&history.state.sheet;if(sheet.open)sheet.close();clearTimeout(rt);pend=true;
 const u=urlOf(p),w=frame.contentWindow,now=(()=>{try{return w.location.href}catch{return ''}})();
 want={...p,at:Date.now()};ready=0;cur=null;if(!view.hidden&&show.v!=null)left[show.v]={o:[...view.querySelectorAll('details')].map(d=>d.open),y:view.scrollTop};
 $('#reader').hidden=false;view.hidden=true;$('#tabs').hidden=true;$('#myspot').hidden=true;
 const h='#/r/'+p.id;if(inSheet)history.replaceState(null,'',h);else if(location.hash!==h){skip=h;location.hash=h}
 if(now.split('#')[0]===u.split('#')[0]){w.location.replace(u);w.location.reload()}else w.location.replace(u);
 earlySelf();bar(p);if(!inSheet||document.activeElement===document.body)$('#where').focus({preventScroll:true})}
/* The French pages record only when self===top, and read it once at the start (app.js, which also makes LEXSHIM), so it is set before. Too late: load once more. */
const left={};let st=0;const isFr=w=>/grade9_french/.test(w.location.pathname);
function earlySelf(){clearInterval(st);let k=0;st=setInterval(()=>{try{const w=frame.contentWindow;if(isFr(w)&&w.self!==w.top){w.shelfLate=!!w.LEXSHIM;w.self=w.top}}catch{}if(++k>4000)clearInterval(st)},1)}
/* a link to the shelf inside a lesson: only the address after # changes, so nothing reloads. The next day, tapped while studying, is study. */
/* "page 4" or "p. 4" in a textbook means page 4 of the same chapter: made tappable. The jump is looking around, so the spot stays and one tap goes back.
   "chapter 6, page 22" goes to that chapter of the same book; a chapter that is not found stays plain text. */
function pageLinks(d){
 const N=d.querySelectorAll('.pg').length,bk=d.getElementById('book');if(!N||!bk)return;
 const RE=/\b(?:[Pp]ages?|pp?\.) (\d+)(?:(,| and| to| or|–) ?(\d+)(?![\d,]|\.\d| ?%))?/g;
 const link=(n,txt,id)=>{const e=d.createElement('a');e.className='pgl';e.href='#p'+n;e.dataset.n=n;if(id)e.dataset.id=id;e.textContent=txt;return e};
 /* "(U12, page 15)" or "chapter 6, page 22": that chapter of the same book; '' = this chapter, null = not found */
 const chap=pre=>{const c=/(?:chapter(?: ([A-Z]?\d+))?|\b([A-Z]\d+)),? ?\(?$/i.exec(pre);if(!c)return '';const me=ITEM[(cur||want||{}).id],n=(c[1]||c[2]||'').toUpperCase(),l=me&&n?me.b.items.filter(i=>i.n===n):[],o=l.find(i=>i.g===me.g)||l[0];return !o?null:o===me?'':o.id};
 const run=root=>{for(const e of [root,...root.querySelectorAll('[data-pg]')])if(e.matches('[data-pg]')&&/^\d+$/.test(e.textContent)&&!e.children.length&&!e.closest('a,button:not(.reveal.on),svg')){const n=+e.textContent;if(n>0&&n<=N)e.replaceChildren(link(n,e.textContent))}
  const w=d.createTreeWalker(root,4),L=[];while(w.nextNode()){const t=w.currentNode;if(/\b(?:[Pp]ages?|pp?\.) \d/.test(t.data)&&!t.parentElement.closest('a,button:not(.reveal.on),svg,script,.pgl'))L.push(t)}
  for(const t of L){const f=d.createDocumentFragment();let at=0;const s=t.data;
   for(const m of s.matchAll(RE)){const id=chap(s.slice(0,m.index));if(id===null)continue;
    const a=(n,txt)=>link(n,txt,id),okN=n=>n>0&&(id||n<=N);
    if(!okN(+m[1]))continue;f.append(s.slice(at,m.index));const cut=m[0].indexOf(m[1])+m[1].length;f.append(a(+m[1],m[0].slice(0,cut)));
    if(m[3]&&okN(+m[3])){const k=m[0].lastIndexOf(m[3]);f.append(m[0].slice(cut,k),a(+m[3],m[3]))}else f.append(m[0].slice(cut));at=m.index+m[0].length}
   if(at){f.append(s.slice(at));t.replaceWith(f)}}};
 const css=d.createElement('style');css.textContent='.pgl{color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;padding:12px 4px;margin:-12px -4px}';d.head.append(css);run(bk);
 new d.defaultView.MutationObserver(l=>l.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1&&n.isConnected&&!n.classList.contains('pgl'))run(n);else if(n.nodeType===3&&n.isConnected&&n.parentElement)run(n.parentElement)}))).observe(bk,{childList:true,subtree:true})}
/* inside the open chapter the page is turned, not loaded again: opened answers stay open */
function turn(p){try{const d=frame.contentDocument,b=d.getElementById('book'),P=[...d.querySelectorAll('.pg')],at=place();if(!ready||pend||!b||!P.length||!at||at.id!==p.id||!look&&lvb)return false;
 const n=p.tail?(/^p\d+$/.test(p.tail)?+p.tail.slice(1)-1:P.findIndex(x=>x.dataset.day===p.tail)):0;if(!P[n])return false;
 if(sheet.open)shut();b.scrollTo({left:n*b.clientWidth,behavior:'instant'});P[n].scrollTop=p.y||0;const h=P[n].querySelector('h1,h2')||P[n];h.tabIndex=-1;h.style.outline='none';h.focus({preventScroll:true});want={...p};cur=place();bar(cur);return true}catch{return false}}
function pageJump(a){if(!ready||pend)return;tick();const n=+a.dataset.n;if(a.dataset.id)return open({id:a.dataset.id,tail:'p'+n,y:0,label:'Page '+n});
 const p=cur||place();if(!p||p.n===n-1)return;push(p);look=!!mySpot();keep();turn({id:p.id,tail:'p'+n,y:0})}
let nextDay=null;const links=e=>{const g=e.target.closest('.pgl');if(g){e.preventDefault();return pageJump(g)}const a=e.target.closest('a[href*="index.html#/"]');if(!a||!/\/bookshelf\/(index\.html)?$/.test(a.pathname))return;e.preventDefault();tick();const t=(/^#\/r\/([\w.-]+)/.exec(a.hash)||[])[1];if(cur&&!look&&ITEM[t]&&follows(ITEM[cur.id],ITEM[t]))nextDay=t;location.hash=a.hash};
let rt=0,pend=false,retry='';const page=u=>u.split('#')[0].split('?')[0].replace(/index\.html$/,'');
frame.addEventListener('load',()=>{try{const w=frame.contentWindow,d=w.document;if(!d.shelfLinks){d.shelfLinks=1;d.addEventListener('click',links);pageLinks(d)}if(w.location.href==='about:blank'||pend&&want&&page(w.location.href)!==page(urlOf(want)))return;
 const mine=pend;pend=false;clearInterval(st);clearTimeout(rt);w.addEventListener('pagehide',earlySelf);
 /* one contents bar is enough: the page's own site bar is folded away (lessons keep theirs, it holds the step menu) */
 if(!/lesson\.html/.test(w.location.pathname)){const s=d.createElement('style');s.textContent='#gm-bar{display:none!important}:root{--gm-h:0px!important}';d.head.append(s)}
 if(isFr(w)){const u=page(w.location.href),late=w.self!==w.top||w.shelfLate;w.self=w.top;if(late&&retry!==u){retry=u;pend=mine;earlySelf();return w.location.reload()}retry=''}
 const y=mine&&want&&want.y;if(y){let k=0;const t=setInterval(()=>{const pg=d.querySelectorAll('.pg');try{if(pg.length){const b=d.getElementById('book');pg[Math.round(b.scrollLeft/b.clientWidth)].scrollTop=y}else w.scrollTo(0,y)}catch{}if(++k>5)clearInterval(t)},120)}
 rt=setTimeout(()=>{ready=1;tick()},y?800:350)}catch{ready=1}});

const lvl=p=>(/-(easy|hard)-/.exec(p.tail)||[])[1];
function tick(){
 if($('#reader').hidden||!ready||pend||document.hidden)return;const p=place();if(!p)return;
 const was=cur;cur=p;
 if(was&&was.id!==p.id){const h='#/r/'+p.id;if(location.hash!==h)history.replaceState(history.state,'',h);
  if(!look&&!follows(ITEM[was.id],ITEM[p.id])){look=true;push(was)}}
 else if(was&&!look&&p.n!=null&&lvl(p)===lvl(was)&&Math.abs(p.n-was.n)>2){look=true;push(was)}   // a jump inside the lesson
 if(look&&(!mySpot()||same(p,mySpot()))){look=false;keep()}
 if(!look&&was&&!same(was,p))backed=false,fw=[],from=null;
 if(!look){if(p.end&&!raw('shelf-done-'+p.id)){store.set('done-'+p.id,Date.now())}if(p.end&&p.lv)localStorage.setItem('shelf-done-lv-'+p.id,p.lv);last=ITEM[p.id].b.id;const {lv,...q}=p;spots[last]={...q,t:Date.now()};keep()}
 bar(p)}
setInterval(tick,500);addEventListener('pagehide',tick);

/* ---------- reader bars ---------- */
let html1='',html2='';
function bar(p){
 const [b,t]=name(p),on=stars.some(s=>same(s,p)),s=mySpot();
 const a=`<button class="ic" data-a="home" aria-label="Bookshelf">${ic('shelf')}</button><button id="where" data-a="toc" aria-label="Contents. You are in ${esc(b)}, ${esc(t)}">${ic('list')}<span><b>${esc(t)}</b><small>${esc(b)}${p.label&&p.label!==ITEM[p.id].t?' · '+esc(p.label):''}</small></span></button><button class="ic" data-a="find" aria-label="Search">${ic('find')}</button><button class="ic st" data-a="star" aria-pressed="${on}" aria-label="Star this place">${ic('star')}</button>`;
 if(a!==html1)html1=a,keep2($('#rbar'),a);
 const bar=$('#spotbar'),c=look&&s?`<button class="ic" data-a="prev" aria-label="Place before" ${bk.length?'':'disabled'}>${ic('l')}</button><button class="home" data-a="back"><b>Back to my spot</b><span>${esc(name(s).join(' · '))} · ${esc(s.label)}</span></button><button class="here" data-a="here">Study here</button><button class="ic" data-a="fwd" aria-label="Place after" ${fw.length?'':'disabled'}>${ic('r')}</button>`:from?undoBar():fw.length?`<p>You are at your spot.</p><button class="here" data-a="fwd">Go there again</button>`:backed&&bk.length?`<p>You are back at your spot.</p><button class="here" data-a="prev">Go there again</button>`:'';
 bar.hidden=!c;bar.className=look?'':'back';if(c!==html2)html2=c,keep2(bar,c)}
/* redraw without losing the keyboard or screen-reader place */
function keep2(el,h,other){const f=document.activeElement,key=b=>JSON.stringify(b.dataset)+(b.closest('[role=group]')?.getAttribute('aria-label')||''),d=el.contains(f)?key(f):'';el.innerHTML=h;if(!d)return;const b=[...el.querySelectorAll('button')].find(b=>key(b)===d&&!b.disabled)||other||$('#where');if(b)b.focus({preventScroll:true})}

/* ---------- screens ---------- */
const size=b=>b.groups.reduce((a,g)=>a+g.items.length,0),PW=/^Week \d+: /;   // PW: a week of plan.txt
const card=b=>{const [n,m]=count(b),s=spots[b.id];return `<button class="card bk ${b.subj}" data-book="${b.id}"><b>${gn(b.g)}</b><span><strong>${esc(b.name)}</strong><span class="dim">${s&&ITEM[s.id]?'My spot: '+esc(ITEM[s.id].t):!m?'Planned':m===1?(/\.1$/.test(b.items[0].id)?'Day 1 ready':'1 lesson'):m+' lessons'}</span><span class="bar" style="display:block"><i style="width:${n/size(b)*100}%"></i></span></span></button>`};
function homeV(){
 const f=store.get('filter','all'),s=mySpot(),oth=Object.entries(spots).filter(([k,p])=>k!==last&&ITEM[p.id]).sort((a,b)=>b[1].t-a[1].t);
 let h=`<div class="head"><h1>My bookshelf</h1></div>`+undoB();
 h+=s?`<button class="card spot" data-a="resume"><small>${ic('pin')}My spot</small><b>${esc(name(s)[1])}</b><span>${esc(name(s)[0])} · ${esc(s.label)}</span><em>Continue ›</em></button>`:`<p class="dim" style="margin-top:6px">Pick a book. Your place is kept for you.</p>`;
 if(oth.length)h+=`<div class="others" aria-label="Spots in other books">${oth.map(([k,p])=>`<button class="${BOOK[k].subj}" data-spot="${k}"><b>${esc(BOOK[k].name)}</b><span>${esc(ITEM[p.id].t)}</span></button>`).join('')}</div>`;
 h+=`<div class="chips" role="group" aria-label="Grade">${['all',...GR].map(g=>`<button data-filter="${g}" aria-pressed="${f===g}">${g==='all'?'All':gn(g)}</button>`).join('')}</div>`;
 if(GR.includes(f)){const L=BOOKS.filter(b=>b.g===f),t=(n,l)=>l.length?`<h2>${n}</h2>`+l.map(card).join(''):'';h+=t('Math and French',L.filter(b=>b.subj==='math'||b.subj==='french'))+t(f==='U'?'University science':'Science '+f,L.filter(b=>SCI.includes(b.subj)))+t('Essay',L.filter(b=>b.subj==='essay'))}
 else h+=Object.keys(SUB).map(k=>`${k==='biology'?'<h2 class="band">Science</h2>':k==='essay'?'<h2 class="band">Writing</h2>':''}<section class="row ${k}"><button data-subj="${k}">${SUB[k]}<small>${TOPICS[k]?'Topics':'Grades'}</small>${ic('r')}</button><div class="plank">${GR.map(g=>{const b=BOOKS.find(b=>b.subj===k&&b.g===g);if(!b)return '<span class="gap"></span>';const [n,m]=count(b);return `<button class="spine ${g==='U'?'u':''}" data-book="${b.id}" aria-label="${esc(b.name)}, ${m?`${n} of ${size(b)} done`:'planned'}${spots[b.id]?', has my spot':''}">${spots[b.id]?'<span class="rib"></span>':''}<b>${gn(g)}</b><i>${m?n+'/'+size(b):'soon'}</i></button>`}).join('')}</div></section>`).join('');
 if(s||BOOKS.some(b=>count(b)[0]))h+='<button class="btn redo1" data-ask="all">Start everything over</button>';
 return h}
/* one subject through all grades: by topic (sciences) or by grade */
const topicsH=(k,open)=>{const p=mySpot(),at=TOP[open]||TOPICS[k].find(t=>p&&t.items.includes(p.id))||TOPICS[k].find(t=>t.items.some(x=>ITEM[x].url))||TOPICS[k][0];return TOPICS[k].map(t=>{const l=t.items.map(x=>ITEM[x]),m=l.filter(i=>i.url);return `<details class="g ${k}" id="t-${t.id}" ${t===at?'open':''}><summary>${esc(t.name)}<small>${m.length?`${m.filter(done).length}/${l.length}`:'planned'}</small></summary>${[...m,...l.filter(i=>!i.url)].map(i=>row(i,1)).join('')}</details>`}).join('')};
const sib=(k,at)=>SCI.includes(k)?`<div class="steps four" role="group" aria-label="Sciences">${SCI.map(x=>`<button ${at(x)} ${x===k?'aria-current="page"':''}>${SUB[x]}</button>`).join('')}</div>`:'';
function subjV(k,t){if(!SUB[k])return homeV();const by=TOPICS[k]&&(t||store.get('by','topic')==='topic');
 return `<div class="cover ${k}"><div class="head"><button class="ic" data-a="home" aria-label="Bookshelf" style="margin-left:-10px">${ic('l')}</button><span class="dim">Grade 9 to University</span></div><h1>${SUB[k]}</h1>${sib(k,x=>`data-subj="${x}"`)}${TOPICS[k]?`<div class="steps two" role="group" aria-label="Order"><button data-by="topic" aria-pressed="${!!by}">By topic</button><button data-by="grade" aria-pressed="${!by}">By grade</button></div>`:''}</div>${by?topicsH(k,t):BOOKS.filter(b=>b.subj===k).map(card).join('')}`}
const row=(i,topic)=>{if(!i.url)return `<div class="it off" role="group" aria-label="${topic?esc(i.b.name)+', ':PW.test(i.g.name)?'Day '+i.n+', ':''}${esc(i.t)}, planned"><span class="t">${i.n?`<span class="n">${topic?gn(i.b.g):esc(i.n)}</span>`:''}<span><b>${esc(i.t)}</b>${topic?`<small>${esc(i.b.name)} · planned</small>`:''}</span></span></div>`;const s=spots[i.b.id],me=s&&s.id===i.id,ok=done(i),on=stars.some(x=>x.id===i.id&&!x.tail);
 return `<div class="it ${i.b.subj} ${ok?'ok':''} ${me?'me':''}"><button class="t" data-item="${i.id}"><span class="n">${ok?ic('ok'):topic?gn(i.b.g):i.bk?ic('book'):esc(i.n)}</span><span><b>${esc(i.t)}</b>${me?`<small>${topic?esc(i.b.name)+' · ':''}My spot: ${esc(s.label)}</small>`:topic?`<small>${esc(i.b.name)}</small>`:i.sub?`<small>${esc(i.sub)}</small>`:''}</span></button><button class="ic st" data-star="${i.id}" aria-pressed="${on}" aria-label="Star ${esc(i.t)}">${ic('star')}</button></div>`};
const groups=(b,at)=>{const k=at?b.groups.indexOf(at.g):Math.max(0,b.groups.findIndex(g=>g.items.some(i=>i.url)));return b.groups.map((g,n)=>{const m=g.items.filter(i=>i.url);return `<details class="g ${b.subj}" ${n===k||b.groups.length<3?'open':''}><summary>${esc(g.name)}<small>${m.length?`${m.filter(done).length}/${g.items.length}`:'planned'}</small></summary>${g.items.map(i=>row(i)).join('')}</details>`}).join('')};
const first=b=>b.items.find(i=>!i.bk&&!i.top)||b.items[0];
function bookV(id){const b=BOOK[id=bid(id)];if(!b)return homeV();const s=spots[id],[n,m]=count(b),all=b.groups.filter(g=>PW.test(g.name)).flatMap(g=>g.items).length;
 return `<div class="cover ${b.subj}"><div class="head"><button class="ic" data-a="home" aria-label="Bookshelf" style="margin-left:-10px">${ic('l')}</button><button class="lk" data-subj="${b.subj}">${TOPICS[b.subj]?'All topics':'All grades'}${ic('r')}</button></div><h1>${esc(b.name)}</h1><p class="dim">${!m?'Planned':all>m?`${n} done · ${m} ready`:`${n} of ${m} done`}${all>m?` · ${all} days in the plan`:''}</p>${sib(b.subj,x=>`data-book="${x}-${b.g.toLowerCase()}"`)}<div class="steps" role="group" aria-label="Grades of ${SUB[b.subj]}">${GR.map(g=>{const x=BOOKS.find(x=>x.subj===b.subj&&x.g===g);return x?`<button data-book="${x.id}" ${x===b?'aria-current="page"':''}>${gn(g)}</button>`:''}).join('')}</div>${m?`<button class="btn go" data-start="${id}">${s?'Continue: '+esc(ITEM[s.id].t):'Start: '+esc(first(b).t)}</button>`:''}</div>${undoB()}${groups(b,s&&ITEM[s.id])}${n||s?`<button class="btn redo1" data-ask="${id}">Start this book over</button>`:''}`}
function starsV(){return `<h1>Stars</h1>`+(stars.length?Object.keys(SUB).map(k=>{const l=stars.filter(p=>ITEM[p.id]&&ITEM[p.id].b.subj===k);return l.length?`<h2>${SUB[k]}</h2>`+l.map(p=>{const [b,t]=name(p),n=stars.indexOf(p);return `<div class="it ${k}"><button class="t" data-goto="${n}"><span><b>${esc(p.label&&p.tail?p.label:t)}</b><small>${esc(b)}${p.tail?' · '+esc(t):''}</small></span></button><button class="ic" data-unstar="${n}" aria-label="Remove star from ${esc(p.label||t)}">${ic('x')}</button></div>`}).join(''):''}).join(''):`<div class="empty">No stars yet. Tap the star at the top of any page to keep that exact place here.</div>`)}

/* ---------- review: cards of finished lessons come back after 1, 3, 7 and 14 days ---------- */
const DAY=864e5,GAPS=[1,3,7,14,30];let deck=null,flip=false,round=null;
/* find-base.js has the cards, ideas and French words; find-<subject>.js the text of the pages. Each is loaded once, when it is first needed */
let FIND=[],STOP=[],wait=[];const got={},files=k=>['base',...(k==='all'?Object.keys(FIND_V).filter(x=>x!=='base'):FIND_V[k]?[k]:[])];
const need=(cb,k)=>{const L=files(k);if(L.every(f=>got[f]===2))return cb();wait.push([L,cb]);getF(L)};
const getF=L=>L.forEach(f=>{if(got[f])return;got[f]=1;const s=document.createElement('script');s.src=`find-${f}.js?v=${FIND_V[f]}`;s.onerror=()=>{s.remove();delete got[f];wait=wait.filter(w=>!w[0].includes(f));const m=`${f==='base'?'This':SUB[f]+' pages'} could not load. Check the connection, then try again.`,e=$('#late');if(e)e.textContent=m;toast(m)};document.body.append(s)});
/* new days first, then by subject: the same order whichever file comes first */
const addRows=(f,rows,stop,cards)=>{const K=Object.keys(SUB),at=r=>(/\.\d+$/.test(r[1])?0:9)+K.indexOf(ITEM[r[1]].b.subj);rows=rows.filter(r=>ITEM[r[1]]);rows.forEach(r=>{r[6]=r[5]&&norm(r[5]);r[5]=norm(r[3]+' '+r[4])});FIND=FIND.concat(rows).sort((a,b)=>at(a)-at(b));
 if(cards){STOP=stop;deck=cards.filter(c=>ITEM[c[0]])}got[f]=2;wait=wait.filter(([L,cb])=>!L.every(f=>got[f]===2)||void cb());if(sheet.open)results()};
const kOf=c=>c[0]+'|'+c[1],mine=c=>!c[3]||c[3]===(raw('shelf-done-lv-'+c[0])||level()),due=()=>{const r=store.get('rev',{}),ok={},now=Date.now();return deck.filter(mine).filter(c=>ok[c[0]]??=done(ITEM[c[0]])).filter(c=>{const q=r[kOf(c)];return q?q.t<=now:(+raw('shelf-done-'+c[0])||seen(c[0]))+DAY<=now})};
/* the two sites keep no finish date, so the day counts from when the bookshelf first sees the lesson finished */
const seen=id=>{const s=store.get('seen',{});if(!s[id]){s[id]=Date.now();store.set('seen',s)}return s[id]};
function reviewV(){
 if(!deck){need(()=>{if(location.hash==='#/review')show();tabs()});return '<h1>Review</h1>'}
 round??=due().slice(0,20);
 if(!round.length){const d=[...new Set(deck.map(c=>c[0]))].filter(k=>done(ITEM[k]));return `<h1>Review</h1><div class="empty">${d.length?'Nothing is due today. Cards come back after 1, 3, 7 and 14 days.':'Finish a lesson and its cards come here. They return after 1, 3, 7 and 14 days.'}</div><h2>Practise now</h2><div class="two">${(d.length?d.slice(-4):['math-9.1','french-11.1','science-9.1','chemistry-9.1','physics-9.1','math-11.1']).map(k=>`<button class="btn" data-deck="${k}">${esc(ITEM[k].b.name)}</button>`).join('')}</div>`}
 const c=round[0],i=ITEM[c[0]];return `<h1>Review</h1><p class="dim">${round.length} to go</p><div class="card flip ${i.b.subj}"><b>${esc(c[1])}</b>${flip?`<p>${esc(c[2])}</p>`:''}</div>${flip?`<div class="two"><button class="btn" data-a="again">Again</button><button class="btn go" data-a="got">I knew it</button></div><p style="margin-top:14px"><button class="btn" data-item="${i.id}" style="width:100%">See it in ${esc(i.b.name)}</button></p>`:`<button class="btn go" data-a="flip" style="width:100%;margin-top:14px">Say it, then show</button>`}`}
function rate(ok){const c=round.shift(),r=store.get('rev',{}),k=kOf(c),b=ok?Math.min((r[k]?.b??0)+1,GAPS.length):0;r[k]={b,t:Date.now()+(ok?GAPS[b-1]*DAY:0)};store.set('rev',r);if(!ok)round.push(c);flip=false;if(!round.length)toast('Review done');show()}

/* ---------- sheets ---------- */
/* the phone's Back closes a sheet first */
const openSheet=()=>{if(!sheet.open){sheet.showModal();if(!(history.state&&history.state.sheet))history.pushState({sheet:1},'')}},shut=()=>{sheet.close();if(history.state&&history.state.sheet)history.back()};
sheet.addEventListener('cancel',e=>{e.preventDefault();shut()});addEventListener('popstate',()=>{if(sheet.open&&!(history.state&&history.state.sheet))sheet.close()});
const toSpot=()=>mySpot()?`<button class="tospot" data-a="tospot" aria-label="Back to my spot: ${esc(name(mySpot()).join(', '))}">${ic('pin')}Back to my spot</button>`:'';
function tocS(id){const tp=/^topics:/.test(id||'')?id.slice(7):'',at=cur||want,b=tp?(BOOKS.find(b=>b.subj===tp&&b.g===tocS.g)||BOOKS.find(b=>b.subj===tp)):BOOK[id||(at?ITEM[at.id].b.id:last||'math-9')],here=at&&ITEM[at.id].b===b?ITEM[at.id]:null;tocS.g=b.g;
 sheet.setAttribute('aria-label','Contents');keep2(sheet,`<div class="sh"><div class="head"><strong>Contents</strong><span style="display:flex">${toSpot()}${at?`<button class="tospot" data-a="redo">Start over</button><button class="ic" data-a="alone" aria-label="Open this page on its own">${ic('out')}</button>`:''}<button class="ic" data-a="close" aria-label="Close">${ic('x')}</button></span></div><div class="pick four" role="group" aria-label="Subject">${Object.keys(SUB).map(k=>`<button data-toc="${tp&&TOPICS[k]?'topics:'+k:(BOOKS.find(x=>x.subj===k&&x.g===b.g)||BOOKS.find(x=>x.subj===k)).id}" aria-pressed="${k===b.subj}">${SUB[k]}</button>`).join('')}</div><div class="pick ${TOPICS[b.subj]?'six':''}" role="group" aria-label="Grade or topics">${GR.map(g=>{const x=BOOKS.find(x=>x.subj===b.subj&&x.g===g);return `<button ${x?`data-toc="${x.id}"`:'disabled'} aria-pressed="${!tp&&g===b.g}">${gn(g)}</button>`}).join('')}${TOPICS[b.subj]?`<button data-toc="topics:${b.subj}" aria-pressed="${!!tp}">Topics</button>`:''}</div></div><div class="sl">${tp?topicsH(tp,at&&(TOPICS[tp].find(t=>t.items.includes(at.id))||{}).id):groups(b,here||spots[b.id]&&ITEM[spots[b.id].id])}</div>`,sheet.querySelector('[data-a=close]'));openSheet();
 const el=sheet.querySelector('.me');if(el)el.scrollIntoView({block:'center'})}
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/œ/g,'oe').replace(/[’‘]/g,"'");
let sq=store.get('q',''),ss='all',more={};
function findS(){sheet.setAttribute('aria-label','Search');sheet.innerHTML=`<div class="sh"><div class="head"><strong>Search</strong><span style="display:flex">${toSpot()}<button class="ic" data-a="close" aria-label="Close">${ic('x')}</button></span></div><input id="q" type="search" placeholder="chemistry 12, cells, 화학, 로그…" aria-label="Search every book" autocomplete="off" autocapitalize="off" value="${esc(sq)}"><div class="pick four" role="group" aria-label="Subject">${['all',...Object.keys(SUB)].map(k=>`<button data-sub="${k}" aria-pressed="${ss===k}">${k==='all'?'All':SUB[k]}</button>`).join('')}</div></div><div class="sl" id="res" aria-live="polite"></div>`;openSheet();$('#q').focus();results()}
const hit=(t,W)=>{let o=esc(t);const n=norm(t);if(n.length!==t.length)return o;const w=W.find(w=>n.includes(w));if(!w)return o;const k=n.indexOf(w);return esc(t.slice(0,k))+'<mark>'+esc(t.slice(k,k+w.length))+'</mark>'+esc(t.slice(k+w.length))};
function results(){const el=$('#res');if(!el)return;if(!deck){el.innerHTML='<p class="empty" id="late" role="status">Loading…</p>';getF(files());return}const W=norm(sq).split(/\s+/).filter(Boolean),ok=i=>ss==='all'||i.b.subj===ss;
 if(!W.length){const s=mySpot();el.innerHTML=`<p class="empty">Courses, topics, lessons, ideas and French words. ${s?'Your spot stays where it is.':''}</p>`;return}
 const more1=files(ss).filter(f=>got[f]!==2);getF(more1);
 const V=W.filter(w=>!STOP.includes(w)),X=V.length?V:W,all=t=>W.every(w=>t.includes(w)),inW=(t,w)=>w.length>3||/[^\x00-\x7f]/.test(w)?t.includes(w):(' '+t).includes(' '+w),   // short words only at the start of a word
  rank=(t)=>{const n=norm(t);return n===W.join(' ')?0:n.startsWith(X[0])?1:X.every(w=>inW(n,w))?2:3};
 const les=Object.values(ITEM).filter(i=>i.url&&ok(i)&&all(i.q??=norm([i.b.name,SUB[i.b.subj],KO[i.b.subj],KB[i.b.id],i.g.name.replace(PW,''),i.g.ko,i.n&&'day '+i.n,i.t,i.sub,i.ko].join(' ')))).map(i=>[rank(i.t),i.t,`${i.b.name} · ${i.g.name}`,{id:i.id}]);
 const F=k=>FIND.map((r,n)=>[r,n]).filter(([r])=>r[0]===k&&ok(ITEM[r[1]])&&(/\.\d+$/.test(r[1])&&V.length?V.every(w=>inW(r[5],w)||r[6]&&inW(r[6],w)):all(r[5]))).map(([r,n])=>{const i=ITEM[r[1]],hv=r[6]&&V.length&&!V.every(w=>inW(r[5],w));return [rank(r[3]),r[3],k==='p'?`${hv?'Detailed · ':''}${i.b.name} · ${i.t}`:`${r[4]} · ${i.b.name}, ${i.p==='fr'||i.p==='calc'?'Day '+i.n:i.t}`,{id:i.id,tail:r[2],label:r[3],...(hv?{lv:'hard'}:{})}]});
 const cs=BOOKS.filter(b=>(ss==='all'||b.subj===ss)&&all(b.q??=norm([b.name,SUB[b.subj],KO[b.subj],KB[b.id],GK(b.g),SCI.includes(b.subj)?'science 과학':'',...(SCI.includes(b.subj)?b.groups.map(g=>PW.test(g.name)?'':g.name):[])].join(' '))));
 const ts=Object.values(TOP).filter(t=>(ss==='all'||t.s===ss)&&all(t.q??=norm([t.name,t.ko,SUB[t.s],KO[t.s],'science 과학'].join(' ')))).sort((a,b)=>rank(a.name)-rank(b.name));
 const big=(k,t,l,f)=>{const n=more[k]?99:5;return l.length?`<h2>${t} <span class="dim">${l.length}</span></h2>`+l.slice(0,n).map(f).join('')+(l.length>n?`<button class="btn" data-more="${k}">Show more</button>`:''):''};
 const top=big('b','Courses',cs,b=>{const s=spots[b.id];return `<div class="it ${b.subj}"><button class="t" data-book="${b.id}"><span class="n sp">${gn(b.g)}</span><span><b>${hit(b.name,W)}</b><small>${s?'My spot: '+esc(ITEM[s.id].t):b.items.length?'Starts with: '+esc(first(b).t):'Planned'}</small></span></button></div>`})
  +big('t','Topics',ts,t=>{const g=[...new Set(t.items.map(x=>gn(ITEM[x].b.g)))];return `<div class="it ${t.s}"><button class="t" data-topic="${t.id}"><span class="n sp">${ic('list')}</span><span><b>${hit(t.name,W)}</b><small>${SUB[t.s]} · ${g.length>1?g[0]+' to '+g.at(-1):g[0]}</small></span></button></div>`});
 const sec=(k,t,l)=>{l.sort((a,b)=>a[0]-b[0]);const n=more[k]?60:6;return l.length?`<h2>${t} <span class="dim">${l.length}</span></h2>`+l.slice(0,n).map(r=>`<div class="it ${ITEM[r[3].id].b.subj}"><button class="t" data-pos="${esc(JSON.stringify(r[3]))}"><span><b>${hit(r[1],W)}</b><small>${hit(r[2].slice(0,120),W)}</small></span></button><button class="ic st" data-starpos="${esc(JSON.stringify(r[3]))}" aria-pressed="${stars.some(s=>same(s,r[3]))}" aria-label="Star ${esc(r[1])}">${ic('star')}</button></div>`).join('')+(l.length>n&&!more[k]?`<button class="btn" data-more="${k}">Show more</button>`:''):''};
 const pl=big('n','Planned days',Object.values(ITEM).filter(i=>!i.url&&ok(i)&&all(norm(i.b.name+' '+i.t))),i=>`<div class="it ${i.b.subj}"><button class="t" data-book="${i.b.id}"><span><b>${hit(i.t,W)}</b><small>${esc(i.b.name)} · planned</small></span></button></div>`);
 el.innerHTML=top+sec('l','Lessons',les)+sec('w','French words',F('w'))+sec('c','Ideas',F('c'))+sec('p','Pages',F('p'))+pl+(more1.length?'<p class="empty" id="late" role="status">Looking in the pages…</p>':'')||(V.length?'':'<p class="empty">These words are on almost every page. Add one more word.</p>')||`<p class="empty">Nothing found for “${esc(sq)}”. Try a shorter word.</p>`}

/* ---------- start over: only finished marks, saved answers, review dates and the spot go; stars, essays and recordings stay ---------- */
let undoR=null,redoN=0;
const keysOf=i=>i.p==='calc'?['pass','s'].flatMap(k=>['easy','hard'].map(l=>`calc12-${k}-${i.id}-${l}`)):i.p==='fr'?[`bcf9-${i.id}-v2`]:i.b.subj==='essay'?[]:['shelf-done-'+i.id,'shelf-done-lv-'+i.id,'shelf-exam-'+i.id,'shelf-exam-'+i.id+'-d'];
/* a record as the lesson writes it when it is only opened: Undo may replace it, but never newer work */
const blank=(k,v)=>{if(v==null)return true;let o;try{o=JSON.parse(v)}catch{return false}return k.startsWith('bcf9-')?!Object.values(o.done||{}).some(Boolean):k.startsWith('calc12-s-')?(o.at||'home')==='home'&&!Object.keys(o.ans||{}).length:false};
function wipe(L){
 const ids=new Set(L.map(i=>i.id)),U=undoR=[],cut=(k,o,n)=>{U.push([k,n,o[n]]);delete o[n]};
 for(const k of [...new Set(L.flatMap(keysOf))]){const v=raw(k);if(v==null)continue;U.push([k,null,v]);const t=k.startsWith('bcf9-')&&(json(k)||{}).draft;   // the student's own writing stays
  if(t)localStorage.setItem(k,JSON.stringify({draft:t}));else localStorage.removeItem(k)}
 for(const k of ['calc12-ret','calc12-last']){const o=json(k);if(o&&ids.has(o.id||o)){U.push([k,null,raw(k)]);localStorage.removeItem(k)}}
 for(const g of new Set(L.filter(i=>i.b.subj==='essay').map(i=>i.b.g))){const k='essay-st'+g,o=json(k);if(!o)continue;for(const n in o)if(ids.has(`e${g}-${n}`))cut(k,o,n);localStorage.setItem(k,JSON.stringify(o))}
 for(const k of ['rev','seen']){const o=store.get(k,{});for(const n in o)if(ids.has(n.split('|')[0]))cut('shelf-'+k,o,n);store.set(k,o)}
 for(const n in spots)if(ids.has(spots[n].id))cut('shelf-spots',spots,n);
 const was=last;if(!spots[last])last=Object.entries(spots).sort((a,b)=>b[1].t-a[1].t)[0]?.[0]||null;U.last=was;
 look=false;bk=bk.filter(p=>!ids.has(p.id));fw=[];from=null;round=null;backed=false;keep();store.set('wiped',Date.now())}
function unwipe(){if(!undoR)return;const U=undoR;undoR=null;
 for(const [k,n,v] of U){if(n==null){if(blank(k,raw(k)))localStorage.setItem(k,v);continue}
  if(k==='shelf-spots'){const o=spots[n];if(!o||o.id===v.id&&!o.n)spots[n]=v;continue}
  const o=json(k)||{};if(!(n in o)){o[n]=v;localStorage.setItem(k,JSON.stringify(o))}}
 if(!last||spots[U.last]&&spots[last]&&spots[last].t<=spots[U.last].t)last=U.last;look=false;round=null;keep();show();toast('Everything is back')}
/* another tab started over: this one must not write its old spot back */
addEventListener('storage',e=>{if(e.key!=='shelf-wiped')return;ready=0;clearTimeout(rt);undoR=null;spots=store.get('spots',{});last=store.get('last',null);look=store.get('look',false);cur=want=from=null;bk=[];fw=[];try{if(!$('#reader').hidden)frame.contentWindow.location.replace('about:blank')}catch{}if(location.hash==='#/')show();else location.hash='#/'});
/* what: page (answers on this page), lesson, book id, or all */
function redoS(what){
 const p=cur||want,i=!$('#reader').hidden&&p&&ITEM[p.id],pg=i&&(()=>{try{return !!frame.contentDocument.querySelector('.pg')}catch{return false}})(),b=BOOK[what],n=b?count(b)[0]:what==='all'?BOOKS.reduce((a,x)=>a+count(x)[0],0):0,
  own=b?b.items.some(i=>i.p==='calc'||i.p==='fr'||i.b.subj==='essay'):what==='all'||i&&(i.p==='calc'||i.p==='fr'||i.b.subj==='essay');
 sheet.setAttribute('aria-label','Start over');
 sheet.innerHTML=`<div class="sh"><div class="head"><strong>Start over</strong><button class="ic" data-a="close" aria-label="Close">${ic('x')}</button></div></div><div class="sl redo">${i&&!what?(pg?`<button class="btn" data-redo="page"><b>Answers in this lesson</b><small>Clear them and try again, from this page</small></button>`:'')+`<button class="btn" data-redo="lesson"><b>${esc(i.t)}</b><small>Not finished, from the first page</small></button><button class="btn" data-ask="${i.b.id}"><b>All of ${esc(i.b.name)}</b><small>${count(i.b)[0]} finished</small></button>`
  :`<h1 tabindex="-1">${b?esc(b.name):'All books'}</h1><div id="rw"><p>${n} finished ${n===1?'lesson goes':'lessons go'} back to not finished. Your spot and review dates are cleared.</p><p>Stars, your writing and voice recordings stay.</p></div><button class="btn danger" aria-describedby="rw" data-redo="${what}">Start over</button><button class="btn" data-a="close">Cancel</button>`}${own?'<p class="dim">This also clears it on the French, Calculus or Essay site on this device.</p>':''}</div>`;openSheet();sheet.querySelector('.sl h1,.sl button').focus()}
function redo(what){
 const p=cur||want;if(what==='page'){const q=now();shut();if(q)setTimeout(()=>{keep();load(q)},60);return}
 const L=what==='lesson'?[ITEM[p.id]]:what==='all'?Object.values(ITEM).filter(i=>i.url):BOOK[what].items,read=!$('#reader').hidden,s0=mySpot(),kl=what==='lesson'&&look&&s0&&s0.id!==p.id,t=++redoN;
 clearTimeout(rt);ready=0;pend=true;cur=null;want=null;
 const fin=()=>{wipe(L);if(t!==redoN){if(!view.hidden)show();return}pend=false;if(what==='lesson'){look=!!kl;keep();load({id:p.id,tail:'',y:0});toast('Started over')}else{const h=BOOK[what]?'#/b/'+what:'#/';if(location.hash===h){shut();show()}else go(h);show();view.scrollTop=0}};
 if(!read)return fin();if(what==='lesson')shut();frame.addEventListener('load',()=>setTimeout(fin,60),{once:true});frame.contentWindow.location.replace('about:blank')}
const undoB=()=>undoR?`<div class="undo"><span>Started over.</span><button data-a="unwipe">Undo</button></div>`:'';

/* ---------- routes and taps ---------- */
let skip=null,toastT;const TOAST=$('#toast');
const toast=t=>{const e=TOAST;(sheet.open?sheet:document.body).append(e);e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2200)};
function tabs(){const h=location.hash,n=deck?due().length:0;$('#tabs').innerHTML=[['shelf','#/','Shelf'],['find','','Search'],['star','#/stars','Stars'],['cards','#/review','Review']].map(([k,u,t])=>`<button data-tab="${u||'find'}" ${(u==='#/'?/^#?\/?$|^#\/[bs]\//.test(h):u&&h===u)?'aria-current="page"':''}>${ic(k)}${t}${k==='cards'&&n?`<em>${n>99?'99+':n}</em>`:''}</button>`).join('')}
function show(){const h=location.hash.slice(2),[r,id,x]=h.split('/'),read=!$('#reader').hidden;$('#reader').hidden=true;view.hidden=false;$('#tabs').hidden=false;const y=show.h===h?view.scrollTop:0;show.h=h;const same0=show.v===h;show.v=h;keep2(view,r==='b'?bookV(id):r==='s'?subjV(id,x):r==='stars'?starsV():r==='review'?reviewV():homeV(),view);view.scrollTop=y;tabs();
 const s=mySpot(),bar=$('#myspot'),at=r==='b'&&bid(id)===last,on=s&&r&&(!at||from);bar.hidden=!on;bar.className=on&&at?'un':'';bar.innerHTML=!on?'':at?undoBar():`<button data-a="tospot">${ic('pin')}<span><b>Back to my spot</b><small>${esc(name(s).join(' · '))}</small></span>${ic('r')}</button>`;
 const tt=x&&document.getElementById('t-'+x);if(tt&&!same0)tt.scrollIntoView();
 const f=read&&left[h];if(f){view.querySelectorAll('details').forEach((d,n)=>d.open=!!f.o[n]);view.scrollTop=f.y}if(!same0||document.activeElement===document.body)view.focus({preventScroll:true})}
function route(){const h=location.hash;if(skip===h){skip=null;return}skip=null;redoN++;const m=/^#\/r\/([\w.-]+)/.exec(h);if(sheet.open)sheet.close();
 if(m&&ITEM[m[1]]&&ITEM[m[1]].url){const s=mySpot();if(cur&&cur.id===m[1]&&!$('#reader').hidden)return;const p=Object.values(spots).find(p=>p.id===m[1])||[...bk].reverse().find(p=>p.id===m[1])||{id:m[1]};look=!!s&&s.id!==m[1]&&nextDay!==m[1];nextDay=null;keep();return load(p)}
 tick();cur=null;want=null;pend=false;clearTimeout(rt);round=null;flip=false;
 if(!$('#reader').hidden)try{frame.contentWindow.location.replace('about:blank')}catch{}   // stops sound and recording
 show()}
addEventListener('hashchange',route);
/* from a sheet the new screen takes the sheet's place in the history, so one Back is enough */
const go=h=>{if(location.hash===h){if(sheet.open)shut();return show()}if(sheet.open&&history.state&&history.state.sheet){sheet.close();history.replaceState(null,'',h);route()}else location.hash=h};   // WebKit keeps the sheet mark on location.replace
const starIt=p=>{const n=stars.findIndex(s=>same(s,p));if(n>=0)stars.splice(n,1);else stars.unshift({id:p.id,tail:p.tail||'',y:p.y||0,label:p.label||'',t:Date.now()});store.set('stars',stars);toast(n>=0?'Star removed':'Star saved');return n<0};
const step=(from,to)=>{tick();const p=from.pop(),c=cur||want;if(c)to.push(c);backed=false;look=!same(mySpot(),p);keep();if(!turn(p))load(p)};
const now=()=>{const p=ready&&!pend?place()||cur:want;return p&&{...p,label:p.label||ITEM[p.id].t}};
const A={redo:()=>redoS(),unwipe,home(){location.hash='#/'},toc:()=>tocS(),find:findS,close:shut,
 resume(){const s=mySpot();if(s)open(s,true)},
 back(){const s=mySpot();if(!s)return;tick();push(cur||want);look=false;keep();backed=true;if(!turn(s))load(s)},
 tospot(){const s=mySpot();if(!s)return;if($('#reader').hidden)return open(s,true);if(look)return A.back();shut()},
 undo(){if(!from)return;const {b,p,k,old}=from;if(old)spots[k]=old;else delete spots[k];spots[b]=p;last=b;from=null;look=false;backed=false;keep();load(p)},
 here(){look=false;keepLv(null);const p=now();if(p){moved(ITEM[p.id].b.id,1);const {lv,...q}=p;spots[last]={...q,t:Date.now()}}keep();toast('Your spot is here now');if(p)bar(p)},
 prev(){if(bk.length)step(bk,fw)},fwd(){if(fw.length)step(fw,bk)},
 star(){const p=now();if(p){starIt(p);bar(p)}},
 alone(){tick();location.href=urlOf(cur||want)},
 flip(){flip=true;show()},got(){rate(true)},again(){rate(false)}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.a)return A[d.a]();
 if(d.ask)return redoS(d.ask);
 if(d.redo)return redo(d.redo);
 if(d.tab)return d.tab==='find'?findS():location.hash===d.tab?show():void(location.hash=d.tab);
 if(d.filter){store.set('filter',store.get('filter','all')===d.filter?'all':d.filter);return show()}
 if(d.book)return go('#/b/'+d.book);
 if(d.topic)return go(`#/s/${TOP[d.topic].s}/${d.topic}`);
 if(d.subj)return go('#/s/'+d.subj);
 if(d.by){store.set('by',d.by);return location.hash.split('/').length>3?go(location.hash.split('/').slice(0,3).join('/')):show()}
 if(d.spot)return open(spots[d.spot],true);
 if(d.start){const s=spots[d.start];return open(s||{id:first(BOOK[d.start]).id},true)}
 if(d.item){const i=ITEM[d.item],s=spots[i.b.id];return open(s&&s.id===i.id?s:{id:i.id},!mySpot())}
 if(d.toc)return tocS(d.toc);
 if(d.star){starIt({id:d.star});b.setAttribute('aria-pressed',stars.some(x=>x.id===d.star&&!x.tail));return}
 if(d.starpos){b.setAttribute('aria-pressed',starIt(JSON.parse(d.starpos)));return}
 if(d.pos)return open(JSON.parse(d.pos));
 if(d.goto)return open(stars[+d.goto]);
 if(d.unstar){starIt(stars[+d.unstar]);return show()}
 if(d.sub){ss=d.sub;more={};sheet.querySelectorAll('[data-sub]').forEach(x=>x.setAttribute('aria-pressed',x===b));return results()}
 if(d.more){more[d.more]=1;return results()}
 if(d.deck){round=deck.filter(mine).filter(c=>c[0]===d.deck);flip=false;return show()}});
document.addEventListener('input',e=>{if(e.target.id==='q'){sq=e.target.value;store.set('q',sq);more={};results()}});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();findS()}});
if(!location.hash)history.replaceState(null,'','#/');route();
if(Object.keys(store.get('rev',{})).length||BOOKS.some(b=>b.items.some(done)))need(tabs);
