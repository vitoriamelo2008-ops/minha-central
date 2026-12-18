/* ================= CASCA ================= */
(function(){
  const nav=$('#nav');
  for(const v of VIEWS){const b=h('button',{class:'nv',type:'button','data-v':v.id,onclick:()=>go(v.id)},icon(v.icon),v.nome);nav.append(b)}
  const th=$('#theme');
  document.addEventListener('keydown',e=>{if(!e.altKey||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName))return;const i=parseInt(e.key);if(i>=1&&i<=VIEWS.length){e.preventDefault();go(VIEWS[i-1].id)}});
  for(const [i,b] of [...nav.children].entries())b.title=VIEWS[i].nome+' (Alt+'+(i+1)+')';
  th.addEventListener('click',()=>{const r=document.documentElement;const dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=dark?'light':'dark';try{localStorage.setItem('central-tema',r.dataset.theme)}catch{}});
  try{const t=localStorage.getItem('central-tema');if(t)document.documentElement.dataset.theme=t}catch{}
  for(const c of COLS)D[c]=null;
  paint();
  (async()=>{
    let ok=null;try{ok=await Promise.race([window.claude?.use?window.claude.use('db'):null,new Promise(r=>setTimeout(()=>r(null),10000))])}catch{}
    db=ok;
    if(!db){for(const c of COLS){local[c]=[];D[c]=[]}render();return}
    for(const c of COLS)listen(c);
  })();
})();
