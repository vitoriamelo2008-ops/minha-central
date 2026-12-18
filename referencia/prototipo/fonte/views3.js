/* ================= LEITURAS ================= */
const cfgL=()=>byId('notas','leitura')||{};
const metaDia=()=>cfgL().metaDia||10;
const metaAno=()=>cfgL().metaAno||12;
function pagsPorDia(){const m={};for(const l of get('leituras'))m[l.dia]=(m[l.dia]||0)+(l.paginas||0);return m}
function ofensiva(){
  const m=pagsPorDia(),meta=metaDia();const d=new Date();d.setHours(12,0,0,0);
  let atual=0;const cur=new Date(d);if((m[dkey(cur)]||0)<meta)cur.setDate(cur.getDate()-1);
  while((m[dkey(cur)]||0)>=meta){atual++;cur.setDate(cur.getDate()-1)}
  const dias=Object.keys(m).filter(k=>m[k]>=meta).sort();let rec=0,run=0,prev=null;
  for(const k of dias){if(prev){const df=Math.round((new Date(k+'T12:00')-new Date(prev+'T12:00'))/864e5);run=df===1?run+1:1}else run=1;rec=Math.max(rec,run);prev=k}
  return{atual,rec,hojeOk:(m[dkey()]||0)>=meta,hoje:m[dkey()]||0}}
function ultimosDias(n){return[...Array(n)].map((_,i)=>{const x=new Date();x.setDate(x.getDate()-(n-1-i));return x})}
function logarLeitura(livroId,pag){
  const l=byId('livros',livroId);if(!l||!pag)return;
  put('leituras',null,{dia:dkey(),livro:livroId,paginas:pag,criado:Date.now()});
  const lidas=(l.lidas||0)+pag;const fim=l.paginas&&lidas>=l.paginas;
  put('livros',livroId,fim?{lidas:l.paginas,status:'lido',fim:dkey()}:{lidas},true);
  if(fim)toast('Terminou "'+l.titulo+'"! 🎉')}
function hojeLeitura(){
  const o=ofensiva();const meta=metaDia();const lendo=get('livros').filter(l=>l.status==='lendo');
  const sel=h('select',{'aria-label':'Qual livro'},...(lendo.length?lendo.map(l=>h('option',{value:l.id},l.titulo)):[h('option',{value:''},'Cadastre um livro em Estante')]));
  const pg=h('input',{type:'number',min:'1',inputmode:'numeric',placeholder:'Páginas lidas','aria-label':'Páginas lidas'});
  const sem=ultimosDias(7);const m=pagsPorDia();
  const faixa=h('div',{class:'row',style:'justify-content:center;gap:10px'},...sem.map(d=>{const k=dkey(d);const ok=(m[k]||0)>=meta;const ho=k===dkey();
    return h('div',{style:'text-align:center'},h('div',{style:`width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:800 18px var(--display);border:3px solid ${ok?'var(--accent)':ho?'var(--rose)':'var(--line)'};background:${ok?'var(--accent)':'var(--surface2)'};color:${ok?'var(--on-accent)':'var(--muted)'}`,'aria-label':DIAS[d.getDay()]+(ok?': meta batida':': sem meta')},ok?'✓':String(m[k]||'')),h('p',{class:'sub',style:'font-size:12px;margin-top:2px'},DIAS[d.getDay()]))}));
  return h('div',{class:'split'},h('div',{class:'grid',style:'gap:16px'},
    h('div',{class:'tile t-butter',style:'min-height:210px;flex-direction:row;align-items:center;gap:20px;justify-content:flex-start'},st('chama','',"width:120px;height:120px;flex:none"),
      h('div',{},h('div',{class:'lb'},o.atual===1?'dia seguido':'dias seguidos',h('small',{},o.hojeOk?'meta de hoje batida, a chama segue acesa!':o.atual?'leia hoje pra não perder a ofensiva':'leia hoje pra começar a sua')),pix(String(o.atual),null,'big'))),
    card(hd('sua','semana'),faixa,h('p',{class:'sub',style:'text-align:center;margin-top:10px'},'Dia conta quando você lê pelo menos '+meta+' páginas.')),
    card(hd('registrar','leitura'),h('div',{class:'bar',style:'margin-bottom:6px'},h('i',{style:'width:'+Math.min(100,o.hoje/meta*100)+'%'})),h('p',{class:'sub',style:'margin-bottom:12px'},'Hoje: '+o.hoje+' de '+meta+' páginas'),
      h('div',{class:'form'},field('Livro',sel),field('Páginas',pg),btn('Registrei',()=>{const n=parseInt(pg.value);if(!sel.value||!n||n<1)return;logarLeitura(sel.value,n);pg.value=''})))),
    h('div',{class:'grid',style:'align-content:start'},tile('lilac',String(o.rec),'seu recorde','dias seguidos','estrela'),
      tile('rose',String(Object.values(m).reduce((a,x)=>a+x,0)),'páginas lidas','no total','livro'),
      card(hd('lendo','agora'),h('div',{class:'list'},...(lendo.length?lendo.map(l=>h('div',{class:'row',style:'flex-wrap:nowrap;align-items:center'},capa(l,44,64),h('div',{style:'flex:1;min-width:0'},h('b',{},l.titulo),h('div',{class:'bar',style:'margin-top:6px'},h('i',{style:'width:'+(l.paginas?Math.min(100,(l.lidas||0)/l.paginas*100):0)+'%'})),h('p',{class:'sub'},(l.lidas||0)+(l.paginas?' / '+l.paginas:'')+' páginas')))):[empty('Nenhum livro em andamento.')])))))}

async function subirCapa(file){const api=await getAssets();if(!api||!file)return null;try{const blob=await reduzir(file,700);const r=await api.upload(blob);return r.id}catch{toast('A foto da capa não subiu');return null}}
function capa(l,w=64,hh=92){
  const inner=l.capa?h('img',{src:'/_blob/'+l.capa,alt:'Capa de '+l.titulo,style:`width:${w}px;height:${hh}px;object-fit:cover;border-radius:6px;box-shadow:0 4px 10px rgba(60,20,40,.3);display:block`}):h('span',{style:`width:${w}px;height:${hh}px;border-radius:6px;border:2px dashed var(--rose);display:grid;place-items:center;background:var(--surface2)`},st('livro','',`width:${Math.round(w*.6)}px;height:${Math.round(w*.6)}px;filter:none`));
  const fi=h('input',{type:'file',accept:'image/*',hidden:true,'aria-label':'Foto da capa'});
  fi.addEventListener('change',async()=>{const id=await subirCapa(fi.files[0]);if(id)put('livros',l.id,{capa:id},true)});
  return h('span',{style:'flex:none'},h('button',{type:'button','aria-label':l.capa?'Trocar a capa de '+l.titulo:'Adicionar capa de '+l.titulo,style:'border:0;background:transparent;padding:0',onclick:()=>fi.click()},inner),fi)}
const STATUS=[['lendo','Lendo'],['quero','Quero ler'],['lido','Lidos']];
function estante(){
  const t=inp({placeholder:'Título','aria-label':'Título do livro'}),a=inp({placeholder:'Autora/autor','aria-label':'Autor'}),p=h('input',{type:'number',min:'1',placeholder:'Nº de páginas','aria-label':'Número de páginas'});
  const tp=h('select',{'aria-label':'Tipo'},h('option',{value:'lazer'},'Lazer'),h('option',{value:'faculdade'},'Faculdade')),sts=h('select',{'aria-label':'Situação'},...STATUS.map(([v,n])=>h('option',{value:v},n)));
  const cap=h('input',{type:'file',accept:'image/*','aria-label':'Foto da capa'});
  const livros=get('livros');
  const cols=h('div',{class:'kb'},...STATUS.map(([id,nome])=>{const col=livros.filter(l=>(l.status||'quero')===id).sort((x,y)=>(y.criado||0)-(x.criado||0));
    return h('div',{class:'col'},h('h3',{},nome,h('span',{class:'tag'},String(col.length))),...(col.length?col.map(l=>h('div',{class:'paper'},h('div',{class:'row',style:'flex-wrap:nowrap;align-items:flex-start;margin-bottom:6px'},capa(l),h('div',{style:'flex:1;min-width:0'},h('b',{style:'font:800 16px var(--display);line-height:1.15'},l.titulo),h('p',{class:'sub'},l.autor||''))),h('div',{class:'acts'},h('span',{class:'tag'},l.tipo==='faculdade'?'faculdade':'lazer'),l.fim?h('span',{class:'tag ok'},'fim '+l.fim.split('-').reverse().slice(0,2).join('/')):null),
      id==='lendo'?h('div',{style:'margin-top:8px'},h('div',{class:'bar'},h('i',{style:'width:'+(l.paginas?Math.min(100,(l.lidas||0)/l.paginas*100):0)+'%'})),h('p',{class:'sub'},'página ',inlineEdit(l.lidas||0,x=>put('livros',l.id,{lidas:x},true),{num:true,w:'70px',label:'página atual',fmt:String}),l.paginas?' de '+l.paginas:'')):null,
      id==='lido'?h('div',{class:'row',style:'margin-top:6px'},...[1,2,3,4,5].map(n=>h('button',{class:'ib',type:'button','aria-label':n+' estrelas',style:'width:34px;height:34px;font-size:16px;'+((l.nota||0)>=n?'background:var(--butter)':''),onclick:()=>put('livros',l.id,{nota:n},true)},'★'))):null,
      h('div',{class:'acts'},id!=='lendo'?btn('começar',()=>put('livros',l.id,{status:'lendo',inicio:dkey()},true),'sm'):null,id==='lendo'?btn('terminei',()=>put('livros',l.id,{status:'lido',fim:dkey(),lidas:l.paginas||l.lidas},true),'sm'):null,id==='lendo'?btn('pausar',()=>put('livros',l.id,{status:'quero'},true),'ghost sm'):null,h('button',{class:'ib',type:'button','aria-label':'Apagar '+l.titulo,onclick:()=>del('livros',l.id)},'×')))):[h('p',{class:'sub'},'vazio')]))}));
  return h('div',{class:'grid',style:'gap:16px'},cols,card(hd('novo','livro'),h('div',{class:'form'},field('Título',t),field('Autor',a),field('Páginas',p),field('Tipo',tp),field('Situação',sts),field('Foto da capa (opcional)',cap),btn('Adicionar',async()=>{if(!t.value.trim())return;const capaId=cap.files[0]?await subirCapa(cap.files[0]):null;put('livros',null,{...(capaId?{capa:capaId}:{}),titulo:t.value.trim(),autor:a.value.trim(),paginas:parseInt(p.value)||0,tipo:tp.value,status:sts.value,lidas:0,inicio:sts.value==='lendo'?dkey():'',criado:Date.now()});t.value='';a.value='';p.value='';cap.value=''}))))}
function historicoLeitura(){
  const m=pagsPorDia(),meta=metaDia();const dias=ultimosDias(84);const mx=Math.max(meta,...Object.values(m),1);
  const mesPag=Object.entries(m).filter(([k])=>k.startsWith(mkey())).reduce((a,[,v])=>a+v,0);const diasMes=new Date().getDate();
  const ano=get('livros').filter(l=>l.status==='lido'&&String(l.fim||'').startsWith(String(new Date().getFullYear()))).length;
  const heat=h('div',{style:'display:grid;grid-template-rows:repeat(7,1fr);grid-auto-flow:column;gap:4px;overflow-x:auto;padding-bottom:4px'},...(()=>{const first=(dias[0].getDay()+6)%7;return[...Array(first).fill(null),...dias]})().map(d=>{if(!d)return h('span',{style:'width:20px;height:20px'});const v=m[dkey(d)]||0;const o=v?Math.min(1,.25+v/mx*.75):0;return h('span',{title:dkey(d)+': '+v+' páginas',style:`width:20px;height:20px;border-radius:6px;background:${v?`color-mix(in srgb,var(--accent) ${Math.round(o*100)}%,var(--rose-soft))`:'var(--surface2)'};border:1.5px solid var(--line)`})}));
  const u14=ultimosDias(14);const mx14=Math.max(meta,...u14.map(d=>m[dkey(d)]||0));
  const bars=h('div',{style:'display:flex;gap:6px;align-items:flex-end;height:150px'},...u14.map(d=>{const v=m[dkey(d)]||0;return h('div',{style:'flex:1;text-align:center;min-width:0'},h('div',{style:`height:${Math.max(4,v/mx14*110)}px;background:${v>=meta?'linear-gradient(var(--rose),var(--accent))':'var(--rose-soft)'};border-radius:8px 8px 3px 3px`}),h('p',{class:'sub',style:'font-size:11px'},pad(d.getDate())),h('b',{style:'font-size:11px'},String(v||'')))}));
  const meta0=metaAno();
  return h('div',{class:'grid',style:'gap:16px'},h('div',{class:'grid g3'},tile('butter',String(mesPag),'páginas no mês','','livro'),tile('lilac',String(Math.round(mesPag/diasMes)),'média por dia','neste mês','nuvem'),tile('rose',ano+'/'+meta0,'livros no ano','meta do ano','coracao')),
    card(hd('últimos','14 dias'),bars),card(hd('seu','calendário de leitura'),h('p',{class:'sub',style:'margin-bottom:10px'},'12 semanas. Quanto mais forte a cor, mais páginas.'),heat),
    card(hd('metas',''),h('div',{class:'list'},h('div',{class:'item'},h('span',{class:'grow'},'Páginas por dia (conta pra ofensiva)'),inlineEdit(meta,x=>put('notas','leitura',{metaDia:Math.max(1,Math.round(x))},true),{num:true,w:'70px',label:'meta de páginas por dia',fmt:String})),
      h('div',{class:'item'},h('span',{class:'grow'},'Livros lidos no ano'),inlineEdit(meta0,x=>put('notas','leitura',{metaAno:Math.max(1,Math.round(x))},true),{num:true,w:'70px',label:'meta de livros no ano',fmt:String})))))}
defView({id:'leituras',nome:'Leituras',title:['minhas','leituras'],icon:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v13"/>',
  stk:[['livro','calc(100% - 270px)','-62px',84,6],['chama','calc(100% - 160px)','-58px',70,-6]],
  subs:[{id:'hoje',nome:'Hoje'},{id:'estante',nome:'Estante'},{id:'historico',nome:'Histórico'}],
  render(sub){return sub==='estante'?estante():sub==='historico'?historicoLeitura():hojeLeitura()}});
(function(){const l=VIEWS.pop();const i=VIEWS.findIndex(x=>x.id==='financas');VIEWS.splice(i,0,l)})();
