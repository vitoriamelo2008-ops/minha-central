/* ================= INÍCIO ================= */
const hoje=()=>dkey();
function diasPara2027(){const t=new Date();t.setHours(0,0,0,0);return Math.max(0,Math.ceil((new Date(2027,0,1)-t)/864e5))}
function tarefasList(filtro,marca){
  const list=get('tarefas').filter(t=>!marca||t.marca===marca).sort((a,b)=>(!!a.feito-!!b.feito)||((a.criado||0)-(b.criado||0)));
  const box=h('div',{class:'list'});
  if(!list.length)box.append(empty('Nada por aqui. Adicione a primeira tarefa lá embaixo.'));
  for(const t of list)box.append(h('div',{class:'item'+(t.feito?' done':'')},check(t.feito,()=>put('tarefas',t.id,{feito:!t.feito},true),'Concluir '+t.texto),
    h('span',{class:'grow tx'},t.texto,t.marca?h('span',{class:'tag',style:'margin-left:8px'},(NUMERO_BRANDS[t.marca]||{nome:t.marca}).nome):null),
    h('button',{class:'ib',type:'button','aria-label':'Apagar '+t.texto,onclick:()=>del('tarefas',t.id)},'×')));
  const i=inp({placeholder:'Nova tarefa…','aria-label':'Nova tarefa',maxlength:'140'});
  const addIt=()=>{const v=i.value.trim();if(!v)return;put('tarefas',null,{texto:v,feito:false,criado:Date.now(),...(marca?{marca}:{})});i.value=''};
  i.addEventListener('keydown',e=>{if(e.key==='Enter')addIt()});
  return h('div',{},box,h('div',{class:'row',style:'margin-top:12px'},h('div',{class:'grow'},i),h('button',{class:'ib add',type:'button','aria-label':'Adicionar tarefa',onclick:addIt},'+')))}

defView({id:'inicio',nome:'Início',title:['minha','central'],icon:'<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  stk:[['sol','calc(100% - 330px)','-62px',78,8],['estrelinhas','calc(100% - 140px)','-50px',70,0]],
  subs:[{id:'resumo',nome:'Resumo'},{id:'tarefas',nome:'Tarefas'},{id:'ver',nome:'Pra ver depois'}],
  render(sub){
    if(sub==='tarefas')return card(hd('suas','tarefas'),tarefasList());
    if(sub==='ver')return verDepois();
    const ab=get('tarefas').filter(t=>!t.feito).length;const fila=get('posts').filter(p=>p.status!=='postado').length;
    const sh=get('shopee').filter(x=>x.dia===hoje()&&/^conta/.test(x.id)).reduce((a,x)=>a+(x.videos||0),0);
    const nome=(byId('config','perfil')||{}).nome||'Vic';const hr=new Date().getHours();
    const afs=get('afirmacoes');const frase=afs.length?afs[new Date().getDate()%afs.length].texto:null;
    const metas=get('metas');const m=metas[0];
    const main=h('div',{},
      h('div',{class:'hd'},h('div',{},
        h('h2',{style:'font:800 28px var(--display);letter-spacing:-.03em'},(hr<12?'Bom dia, ':hr<18?'Boa tarde, ':'Boa noite, '),h('i',{style:'font:italic 400 1.15em var(--serif);color:var(--accent)'},nome)))),
      h('div',{class:'grid g4'},
        tile('butter',pad(ab),'tarefas abertas','toque pra ver','estrela',()=>go('inicio','tarefas')),
        tile('lilac',pad(fila),'posts na fila','da ideia até postar','nuvem',()=>go('novopost','fila')),
        tile('rose',pad(diasPara2027()),'dias pra 2027','vision board','borboleta-branca',()=>go('vision','2027')),
        tile('cream',sh+'/30','vídeos Shopee hoje','2 contas × 15','laco',()=>go('shopee','conta1'))),
      h('div',{class:'grid g2',style:'margin-top:16px'},
        card(hd('precisa','de você'),tarefasList()),
        card(hd('seus','agentes'),h('p',{class:'sub',style:'margin-bottom:10px'},'Toque num setor para ver quem trabalha nele.'),
          h('div',{class:'grid g4',style:'gap:10px'},...SETORES.map(s=>h('button',{class:'tile t-'+s.cor,type:'button',style:'min-height:96px;align-items:center;justify-content:center;text-align:center;gap:6px',onclick:()=>{ST.setor=s.id;go('agentes','mapa')}},st(s.st,'',"width:40px;height:40px"),h('b',{style:'font:800 13px var(--display)'},s.nome)))))),
      h('div',{class:'grid g2',style:'margin-top:16px'},
        card(hd('seus','clientes'),h('div',{class:'list'},...Object.entries(NUMERO_BRANDS).map(([id,b])=>h('button',{class:'item',type:'button',style:'border:0;text-align:left',onclick:()=>go('clientes',id)},h('b',{class:'grow'},b.nome,h('span',{class:'sub',style:'display:block;font-weight:500'},b.plat+' '+b.handle)),h('span',{class:'tag'},get('tarefas').filter(t=>t.marca===id&&!t.feito).length+' abertas'))))),
        card(hd('radar','de ideias'),h('p',{class:'sub',style:'margin-bottom:10px'},'Peça pro Claude buscar o que está em alta e transforme em post.'),
          h('div',{class:'row'},btn('Abrir o radar',()=>go('pauta','tiktok')),btn('Escrever um post',()=>go('novopost','roteiro'),'ghost'))))
    );
    const side=h('div',{class:'grid',style:'align-content:start'},
      card(hd('meta','de 2027'),m?h('div',{},h('p',{class:'sub'},m.nome),h('div',{class:'bar',style:'margin:10px 0'},h('i',{style:'width:'+Math.min(100,(m.guardado||0)/(m.alvo||1)*100)+'%'})),h('p',{},h('b',{},money(m.guardado||0)),' de ',money(m.alvo))):empty('Cadastre sua meta em Finanças → Metas.'),btn('Ver finanças',()=>go('financas','metas'),'ghost sm')),
      card(hd('pra','hoje'),frase?h('p',{style:'font:italic 400 22px/1.2 var(--serif)'},'“'+frase+'”'):empty('Escreva suas palavras de afirmação no Vision board.')),
      h('div',{style:'text-align:center'},st('margarida','',"width:90px;height:90px"),st('cereja','',"width:80px;height:80px;margin-left:-14px")));
    return h('div',{class:'split'},main,side)}});

function agendaView(){
  const evs=get('eventos').sort((a,b)=>(a.dia+(a.hora||'')).localeCompare(b.dia+(b.hora||'')));
  const t=inp({placeholder:'Compromisso','aria-label':'Compromisso'}),d=h('input',{type:'date',value:hoje(),'aria-label':'Dia'}),hr=h('input',{type:'time','aria-label':'Hora'});
  return h('div',{class:'grid g2'},
    card(hd('seus','compromissos'),
      h('div',{class:'list'},...(evs.length?evs.map(e=>h('div',{class:'item'},h('span',{class:'tag'},e.dia.split('-').reverse().slice(0,2).join('/')),h('span',{class:'grow'},(e.hora?e.hora+' · ':'')+e.texto),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('eventos',e.id)},'×'))):[empty('Nenhum compromisso ainda.')])),
      h('div',{class:'form',style:'margin-top:14px'},field('O quê',t),field('Dia',d),field('Hora',hr),btn('Adicionar',()=>{if(!t.value.trim())return;put('eventos',null,{texto:t.value.trim(),dia:d.value||hoje(),hora:hr.value||''});t.value=''}))),
    card(hd('google','agenda'),h('div',{class:'note'},h('b',{},'Como vai funcionar: '),'na versão final o Claude Code liga esta tela ao seu Google Agenda e os compromissos aparecem aqui sozinhos. Eles ficam no mesmo lugar que o Claude Duet lê. Por enquanto você pode anotar à mão ao lado.'),
      h('div',{style:'text-align:center;margin-top:12px'},st('chave','',"width:90px;height:90px"))))}
function verDepois(){
  const i=inp({placeholder:'Link ou ideia pra ver depois','aria-label':'Pra ver depois'});
  const a=()=>{const v=i.value.trim();if(!v)return;put('verdepois',null,{texto:v,criado:Date.now()});i.value=''};
  i.addEventListener('keydown',e=>{if(e.key==='Enter')a()});
  return card(hd('pra ver','depois'),h('div',{class:'list'},...(get('verdepois').length?get('verdepois').sort((x,y)=>y.criado-x.criado).map(v=>h('div',{class:'item'},h('span',{class:'grow',style:'overflow-wrap:anywhere'},v.texto),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('verdepois',v.id)},'×'))):[empty('Guarde aqui o que você não quer perder.')])),
    h('div',{class:'row',style:'margin-top:12px'},h('div',{class:'grow'},i),h('button',{class:'ib add',type:'button','aria-label':'Guardar',onclick:a},'+')))}

/* ================= AGENTES ================= */
const SETORES=[
 {id:'conteudo',nome:'Conteúdo',cor:'butter',st:'estrela',agentes:[['🔎','Pesquisadora de tendências','Acha o que está em alta no TikTok, Instagram e na psicologia'],['✍️','Roteirista','Escreve roteiros com gancho nos primeiros 3 segundos'],['🎠','Designer de carrossel','Monta os slides e o texto de cada um'],['💬','Legendas e hashtags','Fecha o post com legenda no seu tom']]},
 {id:'clientes',nome:'Clientes',cor:'lilac',st:'borboleta-azul',agentes:[['🛍️','Atendimento Mvic','Rascunha respostas e avisos da loja'],['📋','Relatório do cliente','Resume o mês de cada cliente em uma página']]},
 {id:'vendas',nome:'Vendas',cor:'rose',st:'laco',agentes:[['🧺','Garimpeira Shopee','Separa produtos pros 12–15 vídeos do dia'],['📣','Postadora de ofertas','Prepara as mensagens do grupo de ofertas']]},
 {id:'numeros',nome:'Números',cor:'mint',st:'brilho-dourado',agentes:[['📈','Analista de redes','Lê os números de cada conta e diz o que mudou'],['💰','Contadora','Organiza gastos, faturas e metas (vem do Porquim IA e dos extratos)']]}];
const CHEFE=['👑','A chefe','Recebe seu pedido, decide quem resolve e junta tudo num resultado só'];
defView({id:'agentes',nome:'Agentes',title:['sua empresa de','agentes'],icon:'<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="17" r="3"/><path d="M9.5 9.5l1.5 5M14.5 9.5L13 14.5"/>',
  stk:[['mariposa','calc(100% - 190px)','-70px',90,6]],
  eyebrow:()=>'4 setores · '+SETORES.reduce((a,s)=>a+s.agentes.length,0)+' agentes · todas em stand-by',
  subs:[{id:'mapa',nome:'Mapa'},{id:'lista',nome:'Quem faz o quê'},{id:'pedir',nome:'Pedir algo'}],
  render(sub){
    const ag=(a,tag)=>h('div',{class:'agent'},h('span',{class:'av'},a[0]),h('div',{style:'flex:1'},h('b',{},a[1]),h('p',{class:'sub'},a[2])),h('span',{class:'tag '+(tag==='chefe'?'':'ex')},tag==='chefe'?'chefe':'stand-by'));
    if(sub==='lista')return h('div',{class:'grid',style:'gap:16px'},card(hd('a','chefe'),ag(CHEFE,'chefe')),h('div',{class:'grid g2'},...SETORES.map(s=>card(hd('setor',s.nome.toLowerCase()),h('div',{class:'list'},...s.agentes.map(a=>ag(a))))))); 
    if(sub==='pedir')return pedirAgente();
    const sel=SETORES.find(s=>s.id===ST.setor)||SETORES[0];
    const pos=[[50,10],[94,50],[50,90],[6,50]];
    const orbit=h('div',{class:'orbit'},h('div',{class:'ring r2'}),h('div',{class:'ring'}),h('div',{class:'ring r3'}),h('div',{class:'core'},st('sol'),'a chefe · você + claude'),
      ...SETORES.map((s,i)=>h('button',{class:'node t-'+s.cor,type:'button','aria-pressed':String(s.id===sel.id),style:`left:${pos[i][0]}%;top:${pos[i][1]}%`,onclick:()=>{ST.setor=s.id;paint()}},st(s.st),s.nome)));
    return h('div',{class:'split',style:'grid-template-columns:minmax(0,1fr) 340px'},card(hd('a empresa','da Vic'),orbit,h('p',{class:'sub',style:'text-align:center;margin-top:8px'},'Toque num setor. A chefe fica no centro e chama cada um.')),
      card(hd('setor',sel.nome.toLowerCase()),h('div',{class:'list'},...sel.agentes.map(a=>ag(a))),
        h('div',{class:'note',style:'margin-top:14px'},h('b',{},'Stand-by: '),'por enquanto elas só existem no desenho. A gente liga uma por uma no Claude Code, quando você quiser.')))}});
function pedirAgente(){
  const all=['A chefe',...SETORES.flatMap(s=>s.agentes.map(a=>a[1]))];
  const sel=h('select',{'aria-label':'Agente'},...all.map(a=>h('option',{value:a},a)));
  const t=h('textarea',{placeholder:'Ex.: me ajuda a pensar em 5 vídeos sobre ansiedade pro Mente em Cena','aria-label':'O que pedir'});
  const out=h('div',{class:'out',hidden:true,'aria-live':'polite'});
  const b=btn('Pedir',async()=>{
    if(!t.value.trim())return;b.disabled=true;b.textContent='Pensando…';out.hidden=false;out.textContent='';
    try{out.textContent=await ask(`${CONTEXTO}\nVocê é a agente "${sel.value}" da empresa de agentes da Vic. Pedido dela: ${t.value.trim()}\nResponda de forma prática e curta.`)}
    catch{out.textContent='Não consegui falar com o Claude agora. Tente de novo em instantes.'}
    b.disabled=false;b.textContent='Pedir'});
  return card(hd('pedir','algo'),h('div',{class:'note',style:'margin-bottom:12px'},h('b',{},'Simulação: '),'as agentes ainda estão em stand-by. Aqui o Claude responde no papel delas, pra você sentir como vai ser.'),h('div',{class:'grid',style:'gap:12px'},field('Pra quem',sel),field('O que você quer',t),h('div',{},b),out))}

/* ================= PAUTA ================= */
const FONTES=[{id:'tiktok',nome:'TikTok',q:'tendências, sons, formatos e assuntos em alta no TikTok Brasil agora, com foco em psicologia, comportamento e criadoras iniciantes'},
 {id:'instagram',nome:'Instagram',q:'tendências de Reels e carrosséis no Instagram Brasil agora, com foco em marketing para pequenos negócios e lojas locais'},
 {id:'shopee',nome:'Shopee',q:'produtos e categorias da Shopee Brasil em alta para vídeos de afiliada, achadinhos e ofertas da temporada'},
 {id:'psicologia',nome:'Psicologia',q:'temas de psicologia em debate agora (saúde mental, relacionamentos, comportamento) que viram bons conteúdos de divulgação científica para redes sociais, sem diagnosticar ninguém'},
 {id:'nichos',nome:'Nichos dos clientes',q:'assuntos em alta para conteúdo de loja de roupas/acessórios local e de agência digital para pequenos negócios'}];
const COLS_PAUTA=[['texto','texto','✍️'],['carrossel','carrossel','🎠'],['som','som em alta','🎵'],['video','vídeo','🎬']];
defView({id:'pauta',nome:'Pauta',title:['pauta','de hoje'],icon:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  stk:[['brilho-dourado','calc(100% - 300px)','-56px',64,0],['estrela-cadente','calc(100% - 200px)','-40px',84,0]],
  subs:[...FONTES.map(f=>({id:f.id,nome:f.nome})),{id:'minhas',nome:'Minhas ideias'}],
  render(sub){
    if(sub==='minhas')return minhasIdeias();
    const f=FONTES.find(x=>x.id===sub);const rad=byId('radar',f.id);const itens=(rad&&rad.itens)||[];
    const msg=h('p',{class:'sub','aria-live':'polite'},rad?'Atualizado em '+new Date(rad.em).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Ainda não buscou nada aqui.');
    const b=btn('Buscar no radar',async()=>{
      b.disabled=true;b.textContent='Buscando…';msg.textContent='O Claude está pesquisando, pode levar um minutinho…';
      try{const r=await ask(`${CONTEXTO}\nVocê é a pesquisadora de tendências. Pesquise na web e liste 8 oportunidades de conteúdo sobre: ${f.q}. Hoje é ${new Date().toLocaleDateString('pt-BR')}.\nResponda só JSON: [{"titulo":"...","formato":"texto|carrossel|som|video","porque":"uma frase de por que está em alta","marca":"mente|prisma|mvic|shopee"}]`,{json:true,web:true});
        const arr=(Array.isArray(r)?r:(r&&r.itens)||[]).slice(0,8).map(x=>({titulo:String(x.titulo||'').slice(0,140),formato:['texto','carrossel','som','video'].includes(x.formato)?x.formato:'video',porque:String(x.porque||'').slice(0,200),marca:['mente','prisma','mvic','shopee'].includes(x.marca)?x.marca:'mente'})).filter(x=>x.titulo);
        await put('radar',f.id,{itens:arr,em:Date.now()})}
      catch{msg.textContent='Não consegui buscar agora. Tente de novo em instantes.'}
      b.disabled=false;b.textContent='Buscar no radar'});
    const ticker=itens.length?h('div',{class:'note',style:'margin-bottom:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis'},h('b',{},'no radar: '),itens.slice(0,4).map(x=>x.titulo).join(' · ')):null;
    return h('div',{},h('div',{class:'row',style:'margin-bottom:14px'},b,msg),ticker,
      itens.length?h('div',{class:'kb'},...COLS_PAUTA.map(([id,nome,em])=>{const col=itens.filter(x=>x.formato===id);return h('div',{class:'col'},h('h3',{},em+' '+nome,h('span',{class:'tag'},String(col.length))),
        ...(col.length?col.map(x=>h('div',{class:'paper'},h('b',{},x.titulo),h('p',{class:'sub'},x.porque),h('div',{class:'acts'},h('span',{class:'tag'},(NUMERO_BRANDS[x.marca]||{nome:'Shopee'}).nome),btn('vira post',()=>{ST.prefill={tema:x.titulo,marca:x.marca};go('novopost','roteiro')},'sm'),btn('guardar',()=>{put('ideias',null,{titulo:x.titulo,gancho:x.porque,marca:x.marca,formato:x.formato,criado:Date.now()});toast('Guardada em Minhas ideias')},'ghost sm')))):[h('p',{class:'sub'},'nada aqui ainda')]))})):card(null,empty('Toque em "Buscar no radar" para o Claude trazer o que está em alta em '+f.nome+'.')))}});
function minhasIdeias(){
  const i=inp({placeholder:'Anote uma ideia solta…','aria-label':'Nova ideia'});
  const a=()=>{const v=i.value.trim();if(!v)return;put('ideias',null,{titulo:v,marca:'mente',criado:Date.now()});i.value=''};
  i.addEventListener('keydown',e=>{if(e.key==='Enter')a()});
  const list=get('ideias').sort((x,y)=>(y.criado||0)-(x.criado||0));
  return card(hd('minhas','ideias'),h('div',{class:'row',style:'margin-bottom:14px'},h('div',{class:'grow'},i),h('button',{class:'ib add',type:'button','aria-label':'Guardar ideia',onclick:a},'+')),
    h('div',{class:'grid g2'},...(list.length?list.map(x=>h('div',{class:'paper'},h('b',{},x.titulo),x.gancho?h('p',{class:'sub'},x.gancho):null,h('div',{class:'acts'},h('span',{class:'tag'},(NUMERO_BRANDS[x.marca]||{nome:'Geral'}).nome),btn('vira post',()=>{ST.prefill={tema:x.titulo,marca:x.marca};go('novopost','roteiro')},'sm'),btn('pôr na fila',async()=>{await put('posts',null,{marca:x.marca,titulo:x.titulo,formato:x.formato||'',status:'ideia',texto:x.gancho||'',criado:Date.now()});await del('ideias',x.id);toast('Foi pra fila')},'ghost sm'),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('ideias',x.id)},'×')))):[empty('Sem ideias guardadas ainda.')])))}

/* ================= NOVO POST ================= */
const TIPOS={roteiro:'Reels e vídeos',carrossel:'Carrossel',legenda:'Legenda'};
function textoDoResultado(tipo,r){
  if(tipo==='roteiro')return `GANCHO: ${r.gancho}\n\n`+(r.falas||[]).map((f,i)=>`${i+1}. ${f}`).join('\n')+`\n\nFECHAMENTO: ${r.cta||''}`;
  if(tipo==='carrossel')return (r.slides||[]).map((s,i)=>`Slide ${i+1} — ${s.titulo}\n${s.texto}`).join('\n\n');
  return `${r.legenda}\n\n${(r.hashtags||[]).map(x=>'#'+String(x).replace(/^#/,'')).join(' ')}`}
function novoPost(sub){
  const pf=ST.prefill;ST.prefill=null;
  const g=ST.gen;if(pf){g.tema=pf.tema;g.marca=pf.marca||g.marca}
  g.marca=g.marca||'mente';
  const tema=h('textarea',{placeholder:'Sobre o que é o post? Ex.: por que a gente procrastina mesmo sabendo que vai se arrepender','aria-label':'Tema',value:g.tema||'','data-safe':'1'});
  tema.addEventListener('input',()=>{g.tema=tema.value});
  const marcas=chips([...Object.entries(NUMERO_BRANDS).map(([id,b])=>({id,nome:b.nome})),{id:'shopee',nome:'Shopee'}],()=>g.marca,v=>{g.marca=v});
  const out=h('div',{'aria-live':'polite'});const key=sub;
  const show=r=>{out.replaceChildren();if(!r)return;
    if(sub==='roteiro'){
      const falas=[r.gancho,...(r.falas||[])].filter(Boolean);
      const w=h('div',{class:'w'});const scr=h('div',{class:'scr'},w);
      let btnPrev;const play=()=>{if(ST.timer){clearInterval(ST.timer);ST.timer=null;btnPrev.textContent='Ver legenda palavra por palavra';w.textContent='';return}
        const words=falas.join(' ').split(/\s+/).filter(Boolean);let i=0;btnPrev.textContent='Parar';ST.timer=setInterval(()=>{w.textContent=words[i%words.length];i++;if(i>words.length){clearInterval(ST.timer);ST.timer=null;btnPrev.textContent='Ver legenda palavra por palavra';w.textContent=''}},330)};
      btnPrev=btn('Ver legenda palavra por palavra',play,'ghost sm');
      out.append(h('div',{class:'split',style:'grid-template-columns:minmax(0,1fr) 230px'},h('div',{},h('div',{class:'paper'},h('span',{class:'tag'},'gancho (3 primeiros segundos)'),h('b',{style:'font:800 18px var(--display);margin-top:6px'},r.gancho)),
        h('div',{class:'list'},...(r.falas||[]).map((f,i)=>h('div',{class:'item'},h('span',{class:'tag'},String(i+1)),h('span',{class:'grow'},f)))),h('div',{class:'paper',style:'margin-top:10px'},h('span',{class:'tag'},'fechamento'),h('p',{},r.cta||''))),
        h('div',{},h('div',{class:'phone'},scr),h('div',{style:'text-align:center;margin-top:10px'},btnPrev),h('p',{class:'sub',style:'text-align:center;margin-top:6px'},'Legendas pequenas, uma palavra por vez, sem cobrir você.'))))}
    else if(sub==='carrossel')out.append(h('div',{class:'grid g3'},...(r.slides||[]).map((s,i)=>h('div',{class:'paper',style:'aspect-ratio:4/5;display:flex;flex-direction:column;justify-content:center'},h('span',{class:'tag',style:'width:fit-content'},'slide '+(i+1)),h('b',{style:'font:800 18px var(--display);margin:8px 0 6px'},s.titulo),h('p',{},s.texto)))));
    else out.append(h('div',{class:'out'},textoDoResultado('legenda',r)));
    out.append(h('div',{class:'row',style:'margin-top:14px'},btn('Salvar na fila',async()=>{await put('posts',null,{marca:g.marca,titulo:(g.tema||'').slice(0,100),formato:TIPOS[sub],status:'roteiro',texto:textoDoResultado(sub,r),criado:Date.now()});toast('Salvo na fila')}),
      btn('Copiar texto',async()=>{try{await navigator.clipboard.writeText(textoDoResultado(sub,r));toast('Copiado')}catch{toast('Não deu pra copiar aqui')}},'ghost')))};
  show(g['r_'+key]);
  const b=btn('Gerar com o Claude',async()=>{
    if(!(g.tema||'').trim()){tema.focus();return}
    b.disabled=true;b.textContent='Escrevendo…';
    const formatos={roteiro:'Roteiro de vídeo curto (Reels/TikTok) de 30 a 45 segundos. JSON: {"gancho":"frase dos primeiros 3 segundos","falas":["fala 1","fala 2",...5 a 7 falas curtas],"cta":"fechamento curto"}',
      carrossel:'Carrossel de 7 slides. JSON: {"slides":[{"titulo":"curto","texto":"até 25 palavras"}]}',
      legenda:'Legenda de post com gancho na primeira linha, corpo curto e chamada pra ação. JSON: {"legenda":"...","hashtags":["8 a 10 hashtags sem #"]}'};
    try{const r=await ask(`${CONTEXTO}\nMarca do post: ${(NUMERO_BRANDS[g.marca]||{nome:'Shopee (afiliada)'}).nome}. Tema: ${g.tema}\nFormato: ${formatos[sub]}\nResponda só o JSON.`,{json:true});g['r_'+key]=r;show(r)}
    catch{out.replaceChildren(h('div',{class:'note'},'Não consegui gerar agora. Tente de novo em instantes.'))}
    b.disabled=false;b.textContent='Gerar com o Claude'});
  return h('div',{class:'grid',style:'gap:16px'},card(hd('seu','post'),h('div',{class:'grid',style:'gap:12px'},field('Pra qual marca',marcas),field('Tema',tema),h('div',{},b))),out.childNodes.length?card(hd('o que','saiu'),out):card(null,out,empty('O resultado aparece aqui.')))}
defView({id:'novopost',nome:'Novo post',title:['novo','post'],icon:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  stk:[['coracao','calc(100% - 260px)','-48px',62,10],['laco','calc(100% - 160px)','-44px',70,-8]],
  subs:[{id:'roteiro',nome:'Reels e vídeos'},{id:'carrossel',nome:'Carrossel'},{id:'legenda',nome:'Legenda'},{id:'fila',nome:'Fila'}],
  render(sub){return sub==='fila'?fila():novoPost(sub)}});
const ETAPAS=[['ideia','Ideia'],['roteiro','Roteiro'],['gravado','Gravado/Pronto'],['postado','Postado']];
function fila(){const posts=get('posts');
  return h('div',{class:'kb'},...ETAPAS.map(([id,nome],ix)=>{const col=posts.filter(p=>(p.status||'ideia')===id).sort((a,b)=>(a.criado||0)-(b.criado||0));
    return h('div',{class:'col'},h('h3',{},nome,h('span',{class:'tag'},String(col.length))),...(col.length?col.map(p=>h('div',{class:'paper'},h('b',{},p.titulo||'(sem título)'),h('div',{class:'acts'},h('span',{class:'tag'},(NUMERO_BRANDS[p.marca]||{nome:'Shopee'}).nome),p.formato?h('span',{class:'tag ex'},p.formato):null),
      p.texto?h('details',{style:'margin-top:6px'},h('summary',{class:'sub'},'ver texto'),h('p',{class:'out',style:'margin-top:6px;font-size:13px'},p.texto)):null,
      h('div',{class:'acts'},ix>0?btn('←',()=>put('posts',p.id,{status:ETAPAS[ix-1][0]},true),'ghost sm'):null,ix<3?btn('avançar →',()=>put('posts',p.id,{status:ETAPAS[ix+1][0]},true),'sm'):h('span',{class:'tag ok'},'feito'),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('posts',p.id)},'×')))):[h('p',{class:'sub'},'vazio')]))}))}

/* ================= SEMANA ================= */
function segunda(){const d=new Date();d.setHours(0,0,0,0);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return d}
function diasSemana(){const s=segunda();return[...Array(7)].map((_,i)=>{const d=new Date(s);d.setDate(s.getDate()+i);return d})}
defView({id:'agenda',nome:'Agenda',title:['sua','agenda'],icon:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  stk:[['borboleta-rosa','calc(100% - 260px)','-60px',76,8]],
  subs:[{id:'plano',nome:'Semana'},{id:'mes',nome:'Mês'},{id:'compromissos',nome:'Compromissos'},{id:'resumo',nome:'Resumo'},{id:'fechar',nome:'Fechar a semana'}],
  render(sub){
    if(sub==='compromissos')return agendaView();
    if(sub==='mes')return mesView();
    const dias=diasSemana();const ks=dias.map(d=>dkey(d));const itens=get('semana').filter(x=>ks.includes(x.dia));
    if(sub==='resumo'){const tot=itens.length,ok=itens.filter(x=>x.feito).length;
      return h('div',{class:'grid g3'},tile('butter',pad(tot),'itens na semana','planejados','estrela'),tile('lilac',pad(ok),'feitos','concluídos','nuvem'),tile('rose',tot?Math.round(ok/tot*100)+'%':'0%','da semana','cumprido','coracao'),
        card(hd('por','tipo'),h('div',{class:'list'},...['post','tarefa','shopee','outro'].map(t=>h('div',{class:'item'},h('b',{class:'grow'},t),h('span',{class:'tag'},itens.filter(x=>x.tipo===t).length+' itens'))))))}
    if(sub==='fechar'){
      const nota=h('textarea',{placeholder:'Como foi a semana? O que rolou, o que travou…','aria-label':'Como foi a semana'});const out=h('div',{class:'out',hidden:true});
      const sem=get('semanas').sort((a,b)=>b.id.localeCompare(a.id));
      const b=btn('Fechar com o Claude',async()=>{b.disabled=true;b.textContent='Pensando…';out.hidden=false;out.textContent='';
        try{const r=await ask(`${CONTEXTO}\nFeche a semana da Vic como amiga sincera. Itens planejados: ${itens.length}, feitos: ${itens.filter(x=>x.feito).length}. Lista: ${itens.map(x=>(x.feito?'[x] ':'[ ] ')+x.texto).join('; ')||'nenhum'}. O que ela contou: ${nota.value||'nada'}.\nDê: 1) o que foi bem, 2) o que ficou pra trás e por quê (sem passar pano), 3) três prioridades pra semana que vem. Curto.`);
          out.textContent=r;await put('semanas',ks[0],{texto:r,nota:nota.value,em:Date.now()})}catch{out.textContent='Não consegui agora. Tente de novo em instantes.'}
        b.disabled=false;b.textContent='Fechar com o Claude'});
      return h('div',{class:'grid g2'},card(hd('fechar','a semana'),h('div',{class:'grid',style:'gap:12px'},field('Seu resumo',nota),h('div',{},b),out)),card(hd('semanas','passadas'),...(sem.length?sem.map(s=>h('details',{class:'guide'},h('summary',{},'Semana de '+s.id.split('-').reverse().slice(0,2).join('/')),h('p',{style:'white-space:pre-wrap'},s.texto))):[empty('Nada fechado ainda.')])))}
    const usados=new Set(itens.map(x=>x.ref).filter(Boolean));
    const pool=[...get('tarefas').filter(t=>!t.feito).map(t=>({ref:'t'+t.id,texto:t.texto,tipo:'tarefa'})),...get('posts').filter(p=>p.status!=='postado').map(p=>({ref:'p'+p.id,texto:p.titulo||'post',tipo:'post'}))].filter(x=>!usados.has(x.ref));
    const poolBox=card(hd('pra','encaixar'),h('p',{class:'sub',style:'margin-bottom:8px'},ST.pick?'Agora toque em "colocar aqui" no dia.':'Toque num item e depois no dia.'),
      h('div',{class:'list'},...(pool.length?pool.map(x=>h('button',{class:'item',type:'button',style:'border:0;text-align:left;'+(ST.pick&&ST.pick.ref===x.ref?'outline:3px solid var(--accent)':''),onclick:()=>{ST.pick=ST.pick&&ST.pick.ref===x.ref?null:x;paint()}},h('span',{class:'tag'},x.tipo),h('span',{class:'grow'},x.texto))):[empty('Nada sobrando — tudo já está na semana.')])));
    const semana=h('div',{class:'week'},...dias.map((d,i)=>{const k=ks[i];const its=itens.filter(x=>x.dia===k);const isT=k===dkey();
      const manual=inp({placeholder:'+ anotar','aria-label':'Anotar em '+DIAS[d.getDay()],style:'min-height:40px;padding:6px 10px'});
      manual.addEventListener('keydown',e=>{if(e.key==='Enter'&&manual.value.trim()){put('semana',null,{dia:k,texto:manual.value.trim(),tipo:'outro',feito:false,criado:Date.now()});manual.value=''}});
      return h('div',{class:'day'+(isT?' today':'')},h('h3',{},DIAS[d.getDay()],h('span',{},pad(d.getDate())+'/'+pad(d.getMonth()+1))),
        ...get('eventos').filter(e=>e.dia===k).sort((p,q)=>(p.hora||'').localeCompare(q.hora||'')).map(e=>h('div',{class:'dayitem',style:'background:var(--butter);color:var(--butter-ink);border-color:transparent'},h('span',{style:'flex:1'},(e.hora?e.hora+' ':'')+e.texto))),
        ...its.map(x=>h('div',{class:'dayitem'+(x.feito?' done':'')},check(x.feito,()=>put('semana',x.id,{feito:!x.feito},true),'Concluir'),h('span',{style:'flex:1'},x.texto),h('button',{class:'ib',type:'button','aria-label':'Tirar da semana',style:'width:30px;height:30px;font-size:16px',onclick:()=>del('semana',x.id)},'×'))),
        ST.pick?h('button',{class:'place',type:'button',onclick:()=>{put('semana',null,{dia:k,texto:ST.pick.texto,tipo:ST.pick.tipo,ref:ST.pick.ref,feito:false,criado:Date.now()});ST.pick=null}},'colocar aqui'):null,manual)}));
    return h('div',{class:'grid',style:'gap:16px'},semana,poolBox)}});

function mesView(){
  const hj=new Date();const ref=ST.mesRef||new Date(hj.getFullYear(),hj.getMonth(),1);const ano=ref.getFullYear(),m=ref.getMonth();
  const prim=(new Date(ano,m,1).getDay()+6)%7;const n=new Date(ano,m+1,0).getDate();
  const sel=ST.diaSel||dkey();
  const nome=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(ref);
  const cel=[];for(let i=0;i<prim;i++)cel.push(h('span'));
  for(let d=1;d<=n;d++){const k=ano+'-'+pad(m+1)+'-'+pad(d);const ne=get('eventos').filter(e=>e.dia===k).length,ni=get('semana').filter(e=>e.dia===k).length;
    cel.push(h('button',{type:'button','aria-pressed':String(k===sel),class:k===dkey()?'hoje':'','aria-label':d+' de '+nome,onclick:()=>{ST.diaSel=k;paint()}},String(d),ne?h('span',{class:'dot'},ne+' compromisso'+(ne>1?'s':'')):null,ni?h('span',{class:'dot',style:'color:var(--muted)'},ni+' item'+(ni>1?'s':'')):null))}
  const evs=get('eventos').filter(e=>e.dia===sel).sort((a,b)=>(a.hora||'').localeCompare(b.hora||''));const its=get('semana').filter(e=>e.dia===sel);
  const t=inp({placeholder:'Novo compromisso neste dia','aria-label':'Novo compromisso neste dia'}),hr=h('input',{type:'time','aria-label':'Hora'});
  return h('div',{class:'split',style:'grid-template-columns:minmax(0,1fr) 320px'},
    card(h('div',{class:'hd'},h('h2',{},nome),h('div',{class:'row'},h('button',{class:'ib',type:'button','aria-label':'Mês anterior',onclick:()=>{ST.mesRef=new Date(ano,m-1,1);paint()}},'‹'),h('button',{class:'ib',type:'button','aria-label':'Próximo mês',onclick:()=>{ST.mesRef=new Date(ano,m+1,1);paint()}},'›'))),
      h('div',{class:'cal'},...['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=>h('span',{class:'h'},x)),...cel)),
    card(hd(sel.split('-').reverse().slice(0,2).join('/'),''),h('div',{class:'list'},...[...evs.map(e=>h('div',{class:'item'},h('span',{class:'grow'},(e.hora?e.hora+' · ':'')+e.texto),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('eventos',e.id)},'×'))),...its.map(x=>h('div',{class:'item'},h('span',{class:'tag'},x.tipo),h('span',{class:'grow'},x.texto)))]),(evs.length||its.length)?null:empty('Dia livre.'),
      h('div',{class:'row',style:'margin-top:12px'},h('div',{class:'grow'},t),hr,h('button',{class:'ib add',type:'button','aria-label':'Adicionar',onclick:()=>{if(!t.value.trim())return;put('eventos',null,{texto:t.value.trim(),dia:sel,hora:hr.value||''});t.value=''}},'+'))))}
