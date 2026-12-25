/* Runs before the shared engine: everything marked for the other level is taken out. A link straight to a Detailed page switches the level on. */
{let lv='easy';try{lv=localStorage.getItem('shelf-level')||'easy'}catch{}
const h=location.hash.slice(1),hard=[...document.querySelectorAll('[data-lv=hard]')];
if(hard.some(p=>p.dataset.day===h)&&!document.querySelector('.pg[data-day="'+CSS.escape(h)+'"]:not([data-lv=hard])'))lv='hard';
document.querySelectorAll(lv==='easy'?'[data-lv=hard]':'[data-lv=easy]').forEach(p=>p.remove());
document.documentElement.dataset.level=lv}
