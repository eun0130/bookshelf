/* Runs before the shared engine: in Easy, the Detailed pages are taken out. A link straight to a Detailed page switches the level on. */
{let lv='easy';try{lv=localStorage.getItem('shelf-level')||'easy'}catch{}
const h=location.hash.slice(1),hard=[...document.querySelectorAll('[data-lv=hard]')];
if(hard.some(p=>p.dataset.day===h))lv='hard';
if(lv==='easy')hard.forEach(p=>p.remove());
document.documentElement.dataset.level=lv}
