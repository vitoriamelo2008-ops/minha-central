'use strict';
const $=(s,r=document)=>r.querySelector(s);
const XNS='http://www.w3.org/2000/svg';
function h(tag,attrs,...kids){
  const el=document.createElement(tag);
  for(const[k,v]of Object.entries(attrs||{})){
    if(v==null||v===false)continue;
    if(k.startsWith('on')&&typeof v==='function')el.addEventListener(k.slice(2),v);
    else if(k==='class')el.className=v;
    else if(k==='value')el.value=v;
    else if(k==='checked'||k==='disabled'||k==='hidden')el[k]=!!v;
    else el.setAttribute(k,v===true?'':String(v));
  }
  add(el,kids);return el}
function add(el,kids){for(const k of kids.flat(9)){if(k==null||k===false)continue;el.append(k.nodeType?k:document.createTextNode(String(k)))}}
function sv(tag,attrs,...kids){const el=document.createElementNS(XNS,tag);for(const[k,v]of Object.entries(attrs||{}))el.setAttribute(k,String(v));for(const k of kids.flat())if(k)el.append(k);return el}
function st(name,cls,style){const s=sv('svg',{class:'st '+(cls||''),viewBox:'-14 -14 228 228','aria-hidden':'true'},sv('use',{href:'#st-'+name}));if(style)s.setAttribute('style',style);return s}
function icon(path){const s=sv('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});s.innerHTML=path;return s} // path é constante do código
const money=n=>'R$ '+(Number(n)||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=v=>{const n=parseFloat(String(v).replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const pad=n=>String(n).padStart(2,'0');
const dkey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const mkey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1);
const DIAS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
function toast(t){const e=h('div',{class:'toast',role:'status'},t);document.body.append(e);setTimeout(()=>e.remove(),2400)}

/* ---- números pontilhados (bitmap 5x7) ---- */
const F={'0':'01110 10001 10001 10001 10001 10001 01110','1':'00100 01100 00100 00100 00100 00100 01110','2':'01110 10001 00001 00010 00100 01000 11111','3':'11110 00001 00001 01110 00001 00001 11110','4':'00010 00110 01010 10010 11111 00010 00010','5':'11111 10000 11110 00001 00001 10001 01110','6':'00110 01000 10000 11110 10001 10001 01110','7':'11111 00001 00010 00100 01000 01000 01000','8':'01110 10001 10001 01110 10001 10001 01110','9':'01110 10001 10001 01111 00001 00010 01100',
',':'00000 00000 00000 00000 00000 00100 01000','.':'00000 00000 00000 00000 00000 00000 00100','/':'00001 00010 00010 00100 01000 01000 10000',':':'00000 00100 00000 00000 00000 00100 00000','%':'11001 11010 00010 00100 01000 01011 10011','-':'00000 00000 00000 11111 00000 00000 00000','+':'00000 00100 00100 11111 00100 00100 00000',' ':'00000 00000 00000 00000 00000 00000 00000'};
function pix(text,color,cls){
  const chars=String(text).split('');const step=6;const w=chars.length*step-1;
  const s=sv('svg',{viewBox:`0 0 ${w} 7`,class:'pix '+(cls||''),role:'img','aria-label':String(text)});
  chars.forEach((c,i)=>{const rows=(F[c]||F[' ']).split(' ');rows.forEach((r,y)=>[...r].forEach((b,x)=>{if(b==='1')s.append(sv('circle',{cx:i*step+x+.5,cy:y+.5,r:.42,fill:color||'currentColor'}))}))});
  s.style.aspectRatio=`${w}/7`;return s}

/* ---- componentes ---- */
const card=(title,...kids)=>h('section',{class:'card'},title?h('div',{class:'hd'},typeof title==='string'?h('h2',{},title):title):null,...kids);
const hd=(a,b)=>h('h2',{},a,' ',h('i',{},b||''));
const btn=(t,fn,cls)=>h('button',{class:'btn '+(cls||''),type:'button',onclick:fn},t);
const empty=t=>h('p',{class:'empty'},t);
const field=(label,inp)=>h('div',{},h('label',{class:'f'},label),inp);
const inp=(o)=>h('input',{type:'text',...o});
function check(on,fn,label){return h('button',{class:'chk',type:'button',role:'checkbox','aria-checked':String(!!on),'aria-label':label,onclick:fn},on?'✓':'')}
function tile(kind,value,label,sub,sticker,onclick){
  const t=h(onclick?'button':'div',{class:'tile t-'+kind,type:onclick?'button':null,onclick},
    sticker?st(sticker,'stk'):null,h('div',{class:'lb'},label,sub?h('small',{},sub):null),pix(value,null,'big'));
  return t}
function inlineEdit(value,onSave,o={}){
  const show=()=>value===''||value==null?(o.ph||'definir'):(o.fmt?o.fmt(value):String(value));
  const b=h('button',{class:'inl'+(value===''||value==null?' ph':''),type:'button','aria-label':'Editar '+(o.label||''),onclick:()=>{
    const i=h('input',{type:'text',class:'inl',inputmode:o.num?'decimal':'text',value:value==null?'':String(value).replace('.',o.num?',':'.'),style:'width:'+(o.w||'110px')});
    let done=false;const fin=()=>{if(done)return;done=true;onSave(o.num?num(i.value):i.value.trim())};
    i.addEventListener('keydown',e=>{if(e.key==='Enter')i.blur()});i.addEventListener('blur',fin);b.replaceWith(i);i.focus();i.select()}},show());
  return b}
function chips(items,get,set){
  const box=h('div',{class:'chips',role:'group'});
  const draw=()=>box.replaceChildren(...items.map(i=>h('button',{class:'chip',type:'button','aria-pressed':String(get()===i.id),onclick:()=>{set(i.id);draw()}},i.nome)));
  draw();return box}

/* ---- dados ---- */
const D={};const local={};let db=null,sampleFn=null,saveBlock=0;
const COLS=['tarefas','projetos','ideias','posts','eventos','semana','semanas','numeros','shopee','lancamentos','cartoes','parcelas','dividas','metas','investimentos','milhas','visao','filme','afirmacoes','verdepois','notas','radar','livros','leituras'];
async function put(col,id,data,merge){
  if(db){const ref=id?db.collection(col).doc(id):db.collection(col).doc();try{if(merge){try{await ref.update(data)}catch{await ref.set(data)}}else await ref.set(data)}catch(e){toast('Não consegui salvar agora')}return ref.id}
  local[col]=local[col]||[];let it=id&&local[col].find(x=>x.id===id);
  if(it)Object.assign(it,data);else{it={id:id||'l'+Date.now()+Math.random().toString(36).slice(2,6),...data};local[col].push(it)}
  D[col]=[...local[col]];render();return it.id}
async function del(col,id){
  if(db){try{await db.collection(col).doc(id).delete()}catch{toast('Não consegui apagar agora')}return}
  local[col]=(local[col]||[]).filter(x=>x.id!==id);D[col]=[...local[col]];render()}
function listen(col){db.collection(col).onSnapshot(s=>{D[col]=s.docs.map(d=>({id:d.id,...d.data()}));render()},()=>{if(D[col]==null){D[col]=[];render()}})}
const get=c=>D[c]||[];
const byId=(c,id)=>get(c).find(x=>x.id===id);

/* ---- Claude na página ---- */
async function getSample(){if(sampleFn)return sampleFn;try{sampleFn=await window.claude?.use('sample')}catch{sampleFn=null}return sampleFn}
const CONTEXTO=`Contexto: a Vic é estudante de psicologia e tem pequenos negócios. Marcas: "Mente em Cena" (conteúdo de psicologia no TikTok, @menteemcenaa), "Prisma" (agência digital, Instagram @prismadigital.tec), "Mvic" (loja cliente em São Vicente, Instagram @mvic.saovicente) e vídeos de afiliada da Shopee. Escreva em português do Brasil, tom de amiga, direto, sem linguagem robótica.`;
async function ask(prompt,o={}){
  const s=await getSample();if(!s)throw new Error('indisponivel');
  const opt={cache:false};
  if(o.web){try{const l=await s.limits();if(l&&l.webSearch)opt.webSearch=true}catch{}}
  if(o.json){return await s.json(prompt,opt)}
  const r=await s(prompt,opt);return r.text}

/* ---- estado, rotas, renderização ---- */
const ST={sub:{},fin:{modo:'pessoal'},pick:null,prefill:null,gen:{},timer:null};
const NUMERO_BRANDS={mente:{nome:'Mente em Cena',plat:'TikTok',handle:'@menteemcenaa',campos:[['seguidores','seguidores'],['views','visualizações (28 dias)'],['curtidas','curtidas (28 dias)'],['posts','posts no mês']]},
  prisma:{nome:'Prisma',plat:'Instagram',handle:'@prismadigital.tec',campos:[['seguidores','seguidores'],['alcance','alcance (28 dias)'],['interacoes','interações (28 dias)'],['cliques','cliques no link']]},
  mvic:{nome:'Mvic',plat:'Instagram',handle:'@mvic.saovicente',campos:[['seguidores','seguidores'],['alcance','alcance (28 dias)'],['interacoes','interações (28 dias)'],['cliques','cliques no link']]}};
const VIEWS=[];
const defView=v=>VIEWS.push(v);
const DIG=['pauta','novopost','numeros','clientes','shopee'];
const route=()=>{const[v,s,s2]=location.hash.slice(1).split('-');const view=VIEWS.find(x=>x.id===v)||VIEWS[0];
  const sub=view.subs&&view.subs.some(x=>x.id===s)?s:(ST.sub[view.id]||(view.subs&&view.subs[0].id));
  let child=null,sub2=null;
  if(view.children){child=view.children.find(x=>x.id===sub)||view.children[0];sub2=child.subs&&child.subs.some(x=>x.id===s2)?s2:(ST.sub[child.id]||(child.subs&&child.subs[0].id))}
  return{view,sub,child,sub2}};
function go(view,sub){if(DIG.includes(view)){location.hash='digital-'+view+(sub?'-'+sub:'');return}location.hash=sub?view+'-'+sub:view}
let raf=0,pending=false;
function render(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;paint()})}
function paint(force){
  const main=$('#view');
  const a=document.activeElement;
  const typing=a&&main.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&!a.dataset.safe&&(a.tagName==='SELECT'||a.value!=='');
  if(!force&&typing){pending=true;return}
  const keep=a&&main.contains(a)&&a.getAttribute('aria-label')&&a.value===''?a.getAttribute('aria-label'):null;
  pending=false;
  if(ST.timer){clearInterval(ST.timer);ST.timer=null}
  const{view,sub,child,sub2}=route();ST.sub[view.id]=sub;if(child)ST.sub[child.id]=sub2;
  document.querySelectorAll('.rail .nv').forEach(b=>b.setAttribute('aria-current',b.dataset.v===view.id?'page':'false'));
  const eb=view.eyebrow?view.eyebrow():new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(new Date())+' · '+(child?child.nome:view.nome);
  $('#ttl').replaceChildren(h('div',{class:'eb'},eb),h('h1',{},view.title[0],h('i',{},view.title[1])),h('div',{class:'fringe','aria-hidden':'true'}),st('lua','lab-st lm'),st('borboleta-rosa','lab-st bf'));
  $('#stks').replaceChildren(...(view.stk||[]).map(s=>{const e=st(s[0],'stk','left:'+s[1]+';top:'+s[2]+';width:'+(s[3]||60)+'px;height:'+(s[3]||60)+'px;transform:rotate('+(s[4]||0)+'deg)');return e}));
  document.title='Minha central · '+(child?child.nome:view.nome);
  const kids=[];
  if(view.subs&&!view.subsHidden){kids.push(h('div',{class:'subs',role:'tablist','aria-label':'Abas de '+view.nome},...view.subs.map(s=>h('button',{type:'button',role:'tab','aria-selected':String(s.id===sub),onclick:()=>go(view.id,s.id)},s.nome))))}
  if(child&&child.subs)kids.push(h('div',{class:'subs inner',role:'tablist','aria-label':'Abas de '+child.nome},...child.subs.map(s=>h('button',{type:'button',role:'tab','aria-selected':String(s.id===sub2),onclick:()=>{location.hash='digital-'+child.id+'-'+s.id}},s.nome))));
  try{kids.push(child?child.render(sub2):view.render(sub))}catch(e){kids.push(h('div',{class:'note'},'Algo deu errado nesta aba. Tente trocar de aba e voltar.'));console.error(e)}
  main.replaceChildren(...kids);
  if(keep){const n=[...main.querySelectorAll('[aria-label]')].find(x=>x.getAttribute('aria-label')===keep);if(n&&!force)n.focus({preventScroll:true})}}
document.addEventListener('focusout',()=>setTimeout(()=>{if(pending)paint()},60));
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);paint(true)});
