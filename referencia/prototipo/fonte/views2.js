/* ================= NÚMEROS ================= */
function spark(hist,w=200,hh=46){
  if(!hist||hist.length<2)return null;const vs=hist.map(x=>x.v);const mn=Math.min(...vs),mx=Math.max(...vs),r=(mx-mn)||1;
  const pts=vs.map((v,i)=>`${(i/(vs.length-1)*(w-8)+4).toFixed(1)},${(hh-6-(v-mn)/r*(hh-12)).toFixed(1)}`).join(' ');
  return sv('svg',{viewBox:`0 0 ${w} ${hh}`,class:'spark',role:'img','aria-label':'Evolução'},sv('polyline',{points:pts,fill:'none',stroke:'var(--accent)','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}))}
function numeroTile(brand,campo,rotulo,kind){
  const id=brand+'_'+campo;const d=byId('numeros',id)||{};const v=d.valor||0;
  const t=h('div',{class:'tile t-'+kind,style:'min-height:170px'},h('div',{class:'lb'},rotulo,h('small',{},'toque no número pra atualizar')),
    h('button',{type:'button','aria-label':'Atualizar '+rotulo,style:'border:0;background:transparent;padding:0;text-align:left;color:inherit',onclick:ev=>{
      const i=h('input',{type:'text',inputmode:'decimal',value:String(v),'aria-label':rotulo,style:'max-width:160px'});let done=false;
      const fin=()=>{if(done)return;done=true;const nv=num(i.value);const hist=(d.hist||[]).slice(-59);if(nv!==v)hist.push({d:dkey(),v:nv});put('numeros',id,{valor:nv,hist,brand,campo},true)};
      i.addEventListener('keydown',e=>{if(e.key==='Enter')i.blur()});i.addEventListener('blur',fin);ev.currentTarget.replaceWith(i);i.focus();i.select()}},pix(String(v).replace('.',','),null,'big')),
    spark(d.hist));return t}
defView({id:'numeros',nome:'Números',title:['seus','números'],icon:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
  stk:[['olho','calc(100% - 250px)','-54px',74,0]],
  subs:[...Object.entries(NUMERO_BRANDS).map(([id,b])=>({id,nome:b.nome})),{id:'geral',nome:'Geral'}],
  render(sub){
    const aviso=h('div',{class:'note',style:'margin-bottom:16px'},h('b',{},'Por enquanto à mão. '),'Na versão final o Claude Code puxa esses números sozinho de cada conta. Aqui você já vê como vai ficar e cada atualização vira um ponto no gráfico.');
    if(sub==='geral'){const seg=Object.keys(NUMERO_BRANDS).reduce((a,b)=>a+((byId('numeros',b+'_seguidores')||{}).valor||0),0);
      return h('div',{},aviso,h('div',{class:'grid g3'},tile('butter',String(seg),'seguidores somados','as 3 contas','estrela'),
        tile('lilac',String(get('posts').filter(p=>p.status==='postado').length),'posts postados','na fila marcada como feito','nuvem'),
        tile('rose',String(get('shopee').filter(x=>/^conta/.test(x.id)&&String(x.dia).startsWith(mkey())).reduce((a,x)=>a+(x.videos||0),0)),'vídeos Shopee no mês','conta 1 + conta 2','laco')))}
    const b=NUMERO_BRANDS[sub];const kinds=['butter','lilac','rose','mint'];
    return h('div',{},aviso,card(h('div',{class:'hd'},h('div',{},hd(b.nome,''),h('p',{class:'sub'},b.plat+' · '+b.handle)),h('span',{class:'tag ex'},'preenchimento manual')),h('div',{class:'grid g4'},...b.campos.map((c,i)=>numeroTile(sub,c[0],c[1],kinds[i])))))}});

/* ================= CLIENTES ================= */
defView({id:'clientes',nome:'Clientes',title:['seus','clientes'],icon:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6"/>',
  stk:[['borboleta-azul','calc(100% - 250px)','-58px',74,-6]],
  subs:Object.entries(NUMERO_BRANDS).map(([id,b])=>({id,nome:b.nome})),
  render(sub){const b=NUMERO_BRANDS[sub];const nota=byId('notas',sub)||{};
    const ta=h('textarea',{placeholder:'Combinados, tom de voz, cores, o que não pode, datas importantes…','aria-label':'Anotações de '+b.nome,value:nota.texto||''});ta.addEventListener('blur',()=>{if(ta.value!==(nota.texto||''))put('notas',sub,{texto:ta.value},true)});
    const papel=sub==='mente'?'Marca sua':sub==='prisma'?'Marca sua (agência)':'Cliente';
    return h('div',{class:'split'},h('div',{class:'grid',style:'gap:16px'},card(hd('tarefas','de '+b.nome),tarefasList(null,sub)),card(hd('anotações',''),ta,h('p',{class:'sub',style:'margin-top:6px'},'Salva sozinho quando você sai do campo.'))),
      h('div',{class:'grid',style:'align-content:start'},card(hd(b.nome,''),h('p',{},h('span',{class:'tag'},papel)),h('p',{class:'sub',style:'margin:8px 0'},b.plat+' · '+b.handle),h('div',{class:'row'},btn('Ver números',()=>go('numeros',sub)),btn('Escrever post',()=>{ST.gen.marca=sub;go('novopost','roteiro')},'ghost'))),
        card(hd('posts','na fila'),...(get('posts').filter(p=>p.marca===sub&&p.status!=='postado').length?get('posts').filter(p=>p.marca===sub&&p.status!=='postado').map(p=>h('div',{class:'item',style:'margin-bottom:6px'},h('span',{class:'grow'},p.titulo),h('span',{class:'tag'},p.status))):[empty('Nada na fila.')]))))}});

/* ================= SHOPEE ================= */
const ROTINA=[['garimpar','Garimpar produtos'],['gravar','Gravar os vídeos'],['editar','Editar'],['postar','Postar'],['comentarios','Responder comentários'],['comissao','Conferir comissão']];
function docShopee(conta,dia){return byId('shopee',conta+'_'+dia)||{}}
function contaView(conta,nome){
  const dia=dkey();const d=docShopee(conta,dia);const v=d.videos||0;const rot=d.rotina||{};
  const saveD=p=>put('shopee',conta+'_'+dia,{conta,dia,...p},true);
  const ks=[...Array(7)].map((_,i)=>{const x=new Date();x.setDate(x.getDate()-6+i);return dkey(x)});
  const max=Math.max(15,...ks.map(k=>docShopee(conta,k).videos||0));
  const mes=get('shopee').filter(x=>x.conta===conta&&String(x.dia).startsWith(mkey()));
  const totalMes=mes.reduce((a,x)=>a+(x.comissao||0),0);
  return h('div',{class:'split'},h('div',{class:'grid',style:'gap:16px'},
    card(hd('vídeos','de hoje'),h('div',{class:'row',style:'gap:20px;justify-content:center;padding:10px 0'},h('button',{class:'ib',type:'button','aria-label':'Menos um vídeo',style:'width:56px;height:56px;font-size:28px',onclick:()=>saveD({videos:Math.max(0,v-1)})},'−'),h('div',{style:'text-align:center'},pix(pad(v)+'/15',null,'big'),h('p',{class:'sub'},'meta: 12 a 15 por dia')),h('button',{class:'ib add',type:'button','aria-label':'Mais um vídeo',style:'width:56px;height:56px;font-size:28px',onclick:()=>saveD({videos:v+1})},'+')),
      h('div',{class:'bar'},h('i',{style:'width:'+Math.min(100,v/15*100)+'%'}))),
    card(hd('rotina','do dia'),h('div',{class:'list'},...ROTINA.map(([k,n])=>h('div',{class:'item'+(rot[k]?' done':'')},check(rot[k],()=>saveD({rotina:{...rot,[k]:!rot[k]}}),n),h('span',{class:'grow tx'},n))))),
    card(hd('últimos','7 dias'),h('div',{style:'display:flex;gap:8px;align-items:flex-end;height:130px'},...ks.map(k=>{const n=docShopee(conta,k).videos||0;return h('div',{style:'flex:1;text-align:center'},h('div',{style:`height:${Math.max(4,n/max*100)}px;background:linear-gradient(var(--rose),var(--accent));border-radius:10px 10px 4px 4px`}),h('p',{class:'sub',style:'font-size:12px'},k.slice(8)+'/'+k.slice(5,7)),h('b',{style:'font-size:12px'},String(n)))})))),
    h('div',{class:'grid',style:'align-content:start'},
      card(hd('comissão','do dia'),h('p',{},inlineEdit(d.comissao||0,x=>saveD({comissao:x}),{num:true,fmt:money,label:'comissão do dia'})),h('p',{class:'sub',style:'margin-top:8px'},'Neste mês: ',h('b',{},money(totalMes)))),
      card(hd('api','de afiliados'),h('span',{class:'tag ex'},'não conectada'),h('p',{class:'sub',style:'margin:10px 0'},'Cada conta terá a sua própria ligação com o programa de afiliados da Shopee, para trazer comissões e cliques sozinhos.'),
        h('details',{class:'guide'},h('summary',{},'Como conecto?'),h('p',{},'No Claude Code a gente verifica o que o programa de afiliados da Shopee libera pra você (chaves de acesso, relatórios) e liga conta por conta. Eu te guio passo a passo nessa hora. Até lá, anote a comissão à mão aqui.')))))}
function grupoView(){const dia=dkey();const d=docShopee('grupo',dia);const rot=d.rotina||{};const s=p=>put('shopee','grupo_'+dia,{conta:'grupo',dia,...p},true);
  const itens=[['garimpo','Garimpo das ofertas do dia'],['manha','Postar ofertas da manhã'],['tarde','Postar ofertas da tarde'],['noite','Postar ofertas da noite'],['fixar','Fixar a melhor oferta']];
  return h('div',{class:'grid g2'},card(hd('grupo','de ofertas'),h('p',{class:'sub',style:'margin-bottom:10px'},'Gerenciado pela conta 2 · ligado ao Garimpo Shopee'),h('div',{class:'list'},...itens.map(([k,n])=>h('div',{class:'item'+(rot[k]?' done':'')},check(rot[k],()=>s({rotina:{...rot,[k]:!rot[k]}}),n),h('span',{class:'grow tx'},n))))),
    card(hd('ofertas','enviadas hoje'),h('div',{class:'row',style:'justify-content:center;gap:20px;padding:14px 0'},h('button',{class:'ib',type:'button','aria-label':'Menos uma',style:'width:56px;height:56px;font-size:28px',onclick:()=>s({ofertas:Math.max(0,(d.ofertas||0)-1)})},'−'),pix(pad(d.ofertas||0),null,'big'),h('button',{class:'ib add',type:'button','aria-label':'Mais uma',style:'width:56px;height:56px;font-size:28px',onclick:()=>s({ofertas:(d.ofertas||0)+1})},'+'))))}
function suporteView(){const k='suporte_'+mkey();const d=byId('shopee',k)||{};
  return h('div',{class:'grid g2'},tile('mint','700','suporte do curso','por mês (o que você informou)','cereja'),card(hd('atendimentos','do mês'),h('div',{class:'row',style:'justify-content:center;gap:20px;padding:14px 0'},h('button',{class:'ib',type:'button','aria-label':'Menos um',style:'width:56px;height:56px;font-size:28px',onclick:()=>put('shopee',k,{conta:'suporte',dia:mkey(),atendimentos:Math.max(0,(d.atendimentos||0)-1)},true)},'−'),pix(pad(d.atendimentos||0),null,'big'),h('button',{class:'ib add',type:'button','aria-label':'Mais um',style:'width:56px;height:56px;font-size:28px',onclick:()=>put('shopee',k,{conta:'suporte',dia:mkey(),atendimentos:(d.atendimentos||0)+1},true)},'+'))))}
function comissoesView(){const mes=c=>get('shopee').filter(x=>x.conta===c&&String(x.dia).startsWith(mkey())).reduce((a,x)=>a+(x.comissao||0),0);
  const a=mes('conta1'),b=mes('conta2'),tot=a+b+700;
  return h('div',{class:'grid g3'},tile('butter',String(Math.round(a)),'conta 1','comissão do mês (R$)','estrela'),tile('lilac',String(Math.round(b)),'conta 2','comissão do mês (R$)','nuvem'),tile('rose',String(Math.round(tot)),'total do mês','contas + suporte (R$ 700)','coracao'))}
defView({id:'shopee',nome:'Shopee',title:['sua','shopee'],icon:'<path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2"/>',
  stk:[['cereja','calc(100% - 250px)','-54px',68,6]],
  subs:[{id:'conta1',nome:'Conta 1'},{id:'conta2',nome:'Conta 2'},{id:'grupo',nome:'Grupo de ofertas'},{id:'suporte',nome:'Suporte do curso'},{id:'comissoes',nome:'Comissões'}],
  render(sub){return sub==='conta1'?contaView('conta1','Conta 1'):sub==='conta2'?contaView('conta2','Conta 2'):sub==='grupo'?grupoView():sub==='suporte'?suporteView():comissoesView()}});

/* ================= FINANÇAS ================= */
const CATS=['mercado','comida fora','transporte','casa','saúde','estudos','lazer','assinaturas','roupas','presentes','dívida','investimento','transferência','outros'];
const CATS_N=['Mente em Cena','Prisma','Mvic','Shopee','Suporte do curso','ferramentas','impostos','outros'];
function lancs(){const m=ST.fin.modo;return get('lancamentos').filter(l=>(l.modo||'pessoal')===m)}
function doMes(l){return l.filter(x=>String(x.data).startsWith(mkey()))}
function restante(d){return d.falta!=null?d.falta:Math.max(0,d.parcelas-(d.pagas||0))*d.valor}
function totais(l){l=l.filter(x=>x.cat!=='transferência');const e=l.filter(x=>x.tipo==='entrada').reduce((a,x)=>a+x.valor,0),s=l.filter(x=>x.tipo!=='entrada').reduce((a,x)=>a+x.valor,0);return{e,s,saldo:e-s}}
function barras(pares,cor){const mx=Math.max(1,...pares.map(p=>p[1]));return h('div',{class:'list'},...pares.map(([n,v])=>h('div',{},h('div',{class:'row',style:'justify-content:space-between'},h('span',{},n),h('b',{},money(v))),h('div',{class:'bar'},h('i',{style:'width:'+v/mx*100+'%'})))))}
function formLanc(){
  const modo=ST.fin.modo;const tipo=h('select',{'aria-label':'Tipo'},h('option',{value:'saida'},'Saída'),h('option',{value:'entrada'},'Entrada'));
  const v=h('input',{type:'text',inputmode:'decimal',placeholder:'0,00','aria-label':'Valor'});const d=h('input',{type:'date',value:dkey(),'aria-label':'Data'});
  const c=h('select',{'aria-label':'Categoria'},...(modo==='pessoal'?CATS:CATS_N).map(x=>h('option',{value:x},x)));const ds=inp({placeholder:'Descrição (opcional)','aria-label':'Descrição'});
  const conta=h('select',{'aria-label':'Pagou com'},...['Pix C6','Mercado Pago (cartão)','Nubank (cartão)','Dinheiro','Outro'].map(x=>h('option',{value:x},x)));
  return h('div',{class:'form'},field('Tipo',tipo),field('Valor',v),field('Data',d),field('Categoria',c),field('Pagou com',conta),field('Descrição',ds),btn('Lançar',()=>{const n=num(v.value);if(!n)return;put('lancamentos',null,{tipo:tipo.value,valor:n,data:d.value||dkey(),cat:c.value,desc:ds.value.trim(),conta:conta.value,modo,criado:Date.now()});v.value='';ds.value=''}))}
function importarCSV(){
  const f=h('input',{type:'file',accept:'.csv,.txt','aria-label':'Arquivo do extrato'});
  const msg=h('p',{class:'sub','aria-live':'polite'});
  f.addEventListener('change',async()=>{const file=f.files[0];if(!file)return;const txt=await file.text();let n=0;const modo=ST.fin.modo;
    for(const ln of txt.split(/\r?\n/).slice(0,500)){const p=ln.split(/[;\t]|,(?=\s*-?\d)/);if(p.length<3)continue;const m=p[0].match(/(\d{2})\/(\d{2})\/(\d{4})/)||p[0].match(/(\d{4})-(\d{2})-(\d{2})/);if(!m)continue;
      const data=m[0].includes('/')?`${m[3]}-${m[2]}-${m[1]}`:m[0];const val=num(p[p.length-1].replace(/[^\d,.\-]/g,''));if(!val)continue;
      await put('lancamentos',null,{tipo:val<0?'saida':'entrada',valor:Math.abs(val),data,cat:'outros',desc:p.slice(1,-1).join(' ').trim().slice(0,80),conta:'extrato',modo,criado:Date.now()});n++}
    msg.textContent=n?`Importei ${n} lançamentos. Dá uma olhada em "Dia a dia" e ajuste as categorias.`:'Não reconheci o formato. Na versão final o Claude Code cuida de cada banco (Mercado Pago, C6, Nubank).'});
  return h('div',{},h('label',{class:'f'},'Importar extrato (CSV simples: data; descrição; valor)'),f,msg)}
function financasView(sub){
  const modo=ST.fin.modo;const ml=doMes(lancs());const T=totais(ml);
  if(sub==='geral'){
    const porCat={};ml.filter(x=>x.tipo!=='entrada'&&x.cat!=='transferência').forEach(x=>porCat[x.cat]=(porCat[x.cat]||0)+x.valor);
    const dv=get('dividas').reduce((a,x)=>a+restante(x),0);const m=get('metas')[0];
    const topo=h('div',{class:'grid g4'},tile('butter',String(T.e.toFixed(2)).replace('.',','),'entrou no mês','em R$','brilho-dourado'),tile('lilac',String(T.s.toFixed(2)).replace('.',','),'saiu no mês','em R$','nuvem'),tile(T.saldo>=0?'mint':'rose',(T.saldo<0?'-':'')+String(Math.abs(T.saldo).toFixed(2)).replace('.',','),'sobrou','em R$','coracao'),
      modo==='pessoal'?tile('cream',String(dv.toFixed(2)).replace('.',','),'dívidas restantes','em R$','chave'):tile('cream',String(ml.length),'lançamentos no mês','','estrela'));
    const por=Object.entries(porCat).sort((a,b)=>b[1]-a[1]);
    return h('div',{class:'grid',style:'gap:16px'},topo,h('div',{class:'grid g2'},card(hd('pra onde','foi'),por.length?barras(por):empty('Sem gastos lançados neste mês ainda.')),
      card(hd('meta','principal'),m?h('div',{},h('p',{},m.nome),h('div',{class:'bar',style:'margin:10px 0'},h('i',{style:'width:'+Math.min(100,(m.guardado||0)/(m.alvo||1)*100)+'%'})),h('p',{},h('b',{},money(m.guardado||0)),' de ',money(m.alvo)),btn('Ver metas',()=>go('financas','metas'),'ghost sm')):empty('Crie uma meta na aba Metas.'))))}
  if(sub==='dia'){const list=lancs().sort((a,b)=>(b.data+(b.criado||0)).localeCompare(a.data+(a.criado||0))).slice(0,60);
    return h('div',{class:'grid',style:'gap:16px'},card(hd('novo','lançamento'),formLanc()),card(hd('últimos','lançamentos'),h('div',{class:'list'},...(list.length?list.map(x=>h('div',{class:'item'},h('span',{class:'tag'},x.data.slice(8)+'/'+x.data.slice(5,7)),h('span',{class:'grow'},x.cat+(x.desc?' · '+x.desc:''),h('small',{class:'sub',style:'display:block'},x.conta||'')),h('b',{style:'color:'+(x.tipo==='entrada'?'var(--ok)':'var(--danger)')},(x.tipo==='entrada'?'+':'−')+money(x.valor)),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('lancamentos',x.id)},'×'))):[empty('Nada lançado ainda.')]))),card(hd('importar','extrato'),importarCSV(),h('div',{class:'note',style:'margin-top:12px'},h('b',{},'Porquim IA: '),'os gastos que você manda pro Porquim no WhatsApp entram aqui na versão final (o Claude Code faz essa ponte).')))}
  if(sub==='marcas'){const por={};ml.filter(x=>x.tipo==='entrada').forEach(x=>por[x.cat]=(por[x.cat]||0)+x.valor);return card(hd('entradas','por marca'),Object.keys(por).length?barras(Object.entries(por)):empty('Lance entradas do negócio em "Dia a dia" para ver por marca.'))}
  if(sub==='cartoes')return cartoesView();
  if(sub==='dividas')return dividasView();
  if(sub==='metas')return metasView();
  if(sub==='investir')return investirView();
  return milhasView()}
function cartoesView(){
  const cs=get('cartoes');const ps=get('parcelas');
  const nome=inp({placeholder:'Compra parcelada (ex.: tênis)','aria-label':'Compra'}),val=h('input',{type:'text',inputmode:'decimal',placeholder:'Valor da parcela','aria-label':'Valor da parcela'}),tot=h('input',{type:'number',min:'1',placeholder:'Nº de parcelas','aria-label':'Número de parcelas'}),cart=h('select',{'aria-label':'Cartão'},...['Mercado Pago','Nubank'].map(x=>h('option',{value:x},x)));
  return h('div',{class:'grid',style:'gap:16px'},h('div',{class:'grid g3'},...(cs.length?cs.map(c=>card(h('div',{class:'hd'},h('h2',{},c.nome),h('span',{class:'tag'},c.tipo==='conta'?'conta / pix':'cartão')),
      h('div',{class:'list'},c.nota?h('p',{class:'sub'},c.nota):null,c.tipo!=='conta'?h('div',{class:'item'},h('span',{class:'grow'},'Limite'),inlineEdit(c.limite||0,x=>put('cartoes',c.id,{limite:x},true),{num:true,fmt:money,label:'limite'})):null,
        h('div',{class:'item'},h('span',{class:'grow'},c.tipo==='conta'?'Saldo':'Fatura atual'),inlineEdit(c.fatura||0,x=>put('cartoes',c.id,{fatura:x},true),{num:true,fmt:money,label:'valor'})),
        c.tipo!=='conta'?h('div',{class:'item'},h('span',{class:'grow'},'Vence dia'),inlineEdit(c.venc||'',x=>put('cartoes',c.id,{venc:x},true),{ph:'definir',w:'70px',label:'vencimento'})):null))):[card(null,empty('Seus cartões aparecem aqui.'))])),
    card(hd('compras','parceladas'),h('div',{class:'list'},...(ps.length?ps.map(p=>h('div',{class:'item'},h('div',{class:'grow'},h('b',{},p.nome),h('div',{class:'sub'},p.cartao+' · '+money(p.valor)+' × '+p.total+' · pagas '+(p.pagas||0))),h('div',{class:'bar',style:'width:90px'},h('i',{style:'width:'+((p.pagas||0)/p.total*100)+'%'})),btn('+ paga',()=>put('parcelas',p.id,{pagas:Math.min(p.total,(p.pagas||0)+1)},true),'ghost sm'),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('parcelas',p.id)},'×'))):[empty('Nenhuma compra parcelada cadastrada.')])),
      h('div',{class:'form',style:'margin-top:14px'},field('O quê',nome),field('Parcela',val),field('Parcelas',tot),field('Cartão',cart),btn('Adicionar',()=>{if(!nome.value.trim()||!num(val.value)||!parseInt(tot.value))return;put('parcelas',null,{nome:nome.value.trim(),valor:num(val.value),total:parseInt(tot.value),pagas:0,cartao:cart.value});nome.value='';val.value='';tot.value=''}))))}
function dividasView(){const ds=get('dividas');const rest=ds.reduce((a,x)=>a+restante(x),0);
  const n=inp({placeholder:'Nome (ex.: financiamento)','aria-label':'Nome'}),v=h('input',{type:'text',inputmode:'decimal',placeholder:'Valor da parcela','aria-label':'Valor da parcela'}),p=h('input',{type:'number',min:'1',placeholder:'Nº de parcelas','aria-label':'Parcelas'});
  return h('div',{class:'grid',style:'gap:16px'},h('div',{class:'grid g3'},tile('rose',String(rest.toFixed(2)).replace('.',','),'falta pagar','em R$','chave'),tile('mint',String(ds.reduce((a,x)=>a+(x.pagas||0),0)),'parcelas pagas','','coracao')),
    ...(ds.length?ds.map(d=>card(h('div',{class:'hd'},h('h2',{},d.nome),h('span',{class:'tag'},money(d.valor)+' × '+d.parcelas)),h('p',{class:'sub',style:'margin-bottom:10px'},'Falta pagar '+money(restante(d))+(d.nota?' · '+d.nota:'')+'. Toque numa parcela quando pagar.'),
      h('div',{class:'row'},...[...Array(d.parcelas)].map((_,i)=>h('button',{class:'chip',type:'button','aria-pressed':String(i<(d.pagas||0)),onclick:()=>put('dividas',d.id,{pagas:i+1===(d.pagas||0)?i:i+1},true)},(i<(d.pagas||0)?'✓ ':'')+(i+1)+'ª')),h('button',{class:'ib',type:'button','aria-label':'Apagar dívida',onclick:()=>del('dividas',d.id)},'×')),
      (()=>{const ab=h('input',{type:'text',inputmode:'decimal',placeholder:'Valor pago…','aria-label':'Valor para abater',style:'max-width:150px'});return h('div',{class:'row',style:'margin-top:12px'},ab,btn('abater',()=>{const x=num(ab.value);if(x)put('dividas',d.id,{falta:Math.max(0,Math.round((restante(d)-x)*100)/100)},true)},'ghost sm'))})(),
      h('div',{class:'bar',style:'margin-top:12px'},h('i',{style:'width:'+((d.pagas||0)/d.parcelas*100)+'%'})))):[card(null,empty('Nenhuma dívida cadastrada. Bom sinal!'))]),
    card(hd('nova','dívida'),h('div',{class:'form'},field('Nome',n),field('Parcela',v),field('Parcelas',p),btn('Adicionar',()=>{if(!n.value.trim()||!num(v.value)||!parseInt(p.value))return;put('dividas',null,{nome:n.value.trim(),valor:num(v.value),parcelas:parseInt(p.value),pagas:0});n.value='';v.value='';p.value=''}))))}
function metasView(){const ms=get('metas');
  const n=inp({placeholder:'Nome da meta','aria-label':'Nome da meta'}),a=h('input',{type:'text',inputmode:'decimal',placeholder:'Valor alvo','aria-label':'Valor alvo'}),pz=h('input',{type:'date','aria-label':'Prazo'});
  return h('div',{class:'grid',style:'gap:16px'},...ms.map(m=>{const falta=Math.max(0,(m.alvo||0)-(m.guardado||0));const dias=m.prazo?Math.max(0,Math.ceil((new Date(m.prazo+'T00:00')-new Date())/864e5)):0;const meses=Math.max(1,dias/30.4);
    const dep=h('input',{type:'text',inputmode:'decimal',placeholder:'Guardei hoje…','aria-label':'Valor guardado',style:'max-width:170px'});
    return card(h('div',{class:'hd'},h('h2',{},m.nome),h('button',{class:'ib',type:'button','aria-label':'Apagar meta',onclick:()=>del('metas',m.id)},'×')),
      h('div',{class:'grid g2'},h('div',{},pix(String(Math.round(m.guardado||0)),null,'big'),h('p',{class:'sub'},'guardado de '+money(m.alvo)),h('div',{class:'bar',style:'margin:12px 0'},h('i',{style:'width:'+Math.min(100,(m.guardado||0)/(m.alvo||1)*100)+'%'})),
        h('div',{class:'row'},dep,btn('+ guardar',()=>{const x=num(dep.value);if(x)put('metas',m.id,{guardado:(m.guardado||0)+x},true)}))),
        h('div',{class:'list'},h('div',{class:'item'},h('span',{class:'grow'},'Falta'),h('b',{},money(falta))),h('div',{class:'item'},h('span',{class:'grow'},'Prazo'),inlineEdit(m.prazo||'',x=>put('metas',m.id,{prazo:x},true),{ph:'AAAA-MM-DD',w:'130px',label:'prazo',fmt:x=>x.split('-').reverse().join('/')})),
          m.prazo&&falta?h('div',{class:'item'},h('span',{class:'grow'},'Por mês, até lá'),h('b',{},money(falta/meses))):null,m.prazo&&falta?h('div',{class:'item'},h('span',{class:'grow'},'Por semana'),h('b',{},money(falta/(meses*4.35)))):null)))}),
    card(hd('nova','meta'),h('div',{class:'form'},field('Nome',n),field('Valor alvo',a),field('Prazo',pz),btn('Criar meta',()=>{if(!n.value.trim()||!num(a.value))return;put('metas',null,{nome:n.value.trim(),alvo:num(a.value),guardado:0,prazo:pz.value||''});n.value='';a.value=''}))))}
function investirView(){
  const pm=h('input',{type:'text',inputmode:'decimal',value:'100','aria-label':'Aporte por mês',style:'max-width:140px'}),tx=h('input',{type:'text',inputmode:'decimal',value:'10','aria-label':'Taxa ao ano em %',style:'max-width:110px'}),ms=h('input',{type:'number',value:'24','aria-label':'Meses',style:'max-width:110px'});
  const res=h('div',{'aria-live':'polite'});const calc=()=>{const p=num(pm.value),i=Math.pow(1+num(tx.value)/100,1/12)-1,n=parseInt(ms.value)||0;let s=0;for(let k=0;k<n;k++)s=(s+p)*(1+i);
    res.replaceChildren(h('p',{},'Você colocaria ',h('b',{},money(p*n)),' e chegaria a ',h('b',{style:'color:var(--accent)'},money(s)),h('span',{class:'sub',style:'display:block'},'Só uma simulação com a taxa que você digitou. Rendimento real varia, tem imposto e não é garantido.')))};
  [pm,tx,ms].forEach(i=>i.addEventListener('input',calc));calc();
  const nome=inp({placeholder:'Onde está (ex.: Tesouro Selic)','aria-label':'Onde'}),v=h('input',{type:'text',inputmode:'decimal',placeholder:'Valor','aria-label':'Valor investido'});
  const inv=get('investimentos');
  return h('div',{class:'grid',style:'gap:16px'},h('div',{class:'note'},h('b',{},'Comecinho do zero. '),'Isto é educação financeira, não recomendação de investimento. Antes de escolher onde colocar, vale conferir condições e taxas na própria instituição.'),
    card(hd('começando','do zero'),h('div',{class:'guide'},
      h('details',{open:true},h('summary',{},'1. Arrume a casa primeiro'),h('p',{},'Dívida cara costuma custar mais juros do que qualquer investimento simples rende. Por isso, olhar o empréstimo (aba Dívidas) vem antes. Sem culpa: são 4 parcelas pequenas e já dá pra ver o fim.')),
      h('details',{},h('summary',{},'2. Monte uma reserva de emergência'),h('p',{},'É dinheiro pra imprevistos, não pra render muito. A regra mais comum é guardar de 3 a 6 meses do seu custo de vida, em algo seguro e que dá pra resgatar rápido (por exemplo, Tesouro Selic ou CDB com liquidez diária de banco grande).')),
      h('details',{},h('summary',{},'3. Entenda 4 palavras'),h('ul',{},h('li',{},'Liquidez: em quanto tempo você consegue tirar o dinheiro.'),h('li',{},'Risco: chance de render menos do que o esperado ou perder.'),h('li',{},'Renda fixa: regras de rendimento combinadas na hora de aplicar.'),h('li',{},'Renda variável: o valor oscila (ações, fundos…).'))),
      h('details',{},h('summary',{},'4. Comece pequeno e repita'),h('p',{},'Um valor fixo por mês, mesmo pequeno, ganha de uma grande quantia que nunca sai do lugar. Defina o dia do mês, aporte e esqueça.')),
      h('details',{},h('summary',{},'5. Só depois diversifique'),h('p',{},'Com dívida controlada e reserva pronta, aí sim vale estudar outras opções. Sua meta de R$ 5 mil com o namorado pode ser o primeiro "investimento" de verdade.')))),
    h('div',{class:'grid g2'},card(hd('simulador','simples'),h('div',{class:'form'},field('Aporte por mês (R$)',pm),field('Taxa ao ano (%)',tx),field('Meses',ms)),res),
      card(hd('meus','investimentos'),h('div',{class:'list'},...(inv.length?inv.map(x=>h('div',{class:'item'},h('span',{class:'grow'},x.nome),h('b',{},money(x.valor)),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('investimentos',x.id)},'×'))):[empty('Nada investido ainda — e tudo bem, é o ponto de partida.')])),
        h('div',{class:'form',style:'margin-top:12px'},field('Onde',nome),field('Valor',v),btn('Adicionar',()=>{if(!nome.value.trim()||!num(v.value))return;put('investimentos',null,{nome:nome.value.trim(),valor:num(v.value)});nome.value='';v.value=''})))))}
function milhasView(){const ps=get('milhas');
  return h('div',{class:'grid',style:'gap:16px'},card(hd('meus','pontos'),h('div',{class:'grid g4'},...(ps.length?ps.map(p=>h('div',{class:'tile t-cream',style:'min-height:120px'},h('div',{class:'lb'},p.programa,h('small',{},'validade: ',inlineEdit(p.validade||'',x=>put('milhas',p.id,{validade:x},true),{ph:'definir',w:'110px',label:'validade'}))),h('div',{},pix(String(p.pontos||0),null),inlineEdit(p.pontos||0,x=>put('milhas',p.id,{pontos:x},true),{num:true,label:'pontos',fmt:()=>'editar pontos'})))):[empty('Cadastre seus programas.')]))),
    card(hd('como','juntar do zero'),h('div',{class:'guide'},
      h('details',{open:true},h('summary',{},'O que são pontos e milhas'),h('p',{},'São uma moeda dos programas de fidelidade. Você junta com compras e outras ações e troca por passagens, produtos ou descontos. Funciona bem quando o ponto vem de um gasto que você já faria.')),
      h('details',{},h('summary',{},'Passo 1: cadastre-se nos programas'),h('p',{},'Crie conta (grátis) em Livelo, Esfera, Smiles e LATAM Pass. É só pra ter onde os pontos caírem.')),
      h('details',{},h('summary',{},'Passo 2: veja o que já pontua'),h('p',{},'Confira, nos apps do Mercado Pago e do Nubank, se existe algum programa de pontos ou cashback ligado ao cartão e como funciona. Condições mudam, então olhe a regra atual.')),
      h('details',{},h('summary',{},'Passo 3: use portais de compras'),h('p',{},'Alguns programas têm portal: você entra por ele antes de comprar numa loja e ganha pontos extras na mesma compra.')),
      h('details',{},h('summary',{},'Cuidados'),h('ul',{},h('li',{},'Não gaste mais só pra pontuar.'),h('li',{},'Pontos vencem: anote a validade ao lado.'),h('li',{},'Não pague anuidade pensando só em pontos sem fazer a conta.'),h('li',{},'Transferir pontos entre programas só vale quando há bônus e você vai usar logo.'))))))}
defView({id:'financas',nome:'Finanças',title:['suas','finanças'],icon:'<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7zM3 7l2-3h12M16 14h2"/>',
  stk:[['coracao','calc(100% - 350px)','-54px',60,-8],['cereja','calc(100% - 270px)','-50px',66,6],['brilho-rosa','calc(100% - 180px)','-62px',64,0]],
  subs:[{id:'geral',nome:'Visão geral'},{id:'dia',nome:'Dia a dia'},{id:'cartoes',nome:'Cartões'},{id:'dividas',nome:'Dívidas'},{id:'metas',nome:'Metas'},{id:'investir',nome:'Investir'},{id:'milhas',nome:'Milhas e pontos'},{id:'marcas',nome:'Por marca'}],
  render(sub){
    const neg=ST.fin.modo==='negocios';
    const permitidas=neg?['geral','dia','marcas','metas']:['geral','dia','cartoes','dividas','metas','investir','milhas'];
    const cur=permitidas.includes(sub)?sub:'geral';
    const toggle=h('div',{class:'subs mode',role:'group','aria-label':'Visão'},...[['pessoal','Pessoal'],['negocios','Negócios']].map(([id,n])=>h('button',{type:'button','aria-pressed':String(ST.fin.modo===id),'aria-selected':String(ST.fin.modo===id),onclick:()=>{ST.fin.modo=id;paint()}},n)));
    const abas=h('div',{class:'subs',role:'tablist'},...permitidas.map(id=>{const n=id==='marcas'?'Por marca':(VIEWS.find(v=>v.id==='financas').subs.find(s=>s.id===id)||{}).nome;return h('button',{type:'button',role:'tab','aria-selected':String(id===cur),onclick:()=>go('financas',id)},n)}));
    return h('div',{},toggle,abas,financasView(cur))}});
/* esconde a barra de sub-abas padrão de Finanças (ela monta a própria, que muda com Pessoal/Negócios) */
const _fv=VIEWS.find(v=>v.id==='financas');_fv.subsHidden=true;

/* ================= VISION BOARD ================= */
const AREAS=['Finanças','Carreira','Viagens','Saúde','Relacionamento','Comunicação','Estilo de vida','Estudos','Desejos'];
let assetsApi=null;
async function getAssets(){if(assetsApi)return assetsApi;try{assetsApi=await window.claude?.use('assets')}catch{assetsApi=null}return assetsApi}
function reduzir(file,max=1100){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>b?res(b):rej(),'image/jpeg',.85)};im.onerror=()=>{URL.revokeObjectURL(url);rej()};im.src=url})}
function muralView(area){
  const fotos=get('visao').filter(f=>!area||f.area===area).sort((a,b)=>(b.criado||0)-(a.criado||0));
  const sel=h('select',{'aria-label':'Área da foto'},...AREAS.map(a=>h('option',{value:a,selected:a===area},a)));
  const fi=h('input',{type:'file',accept:'image/*',multiple:true,'aria-label':'Escolher fotos',hidden:true});const msg=h('p',{class:'sub','aria-live':'polite'});
  fi.addEventListener('change',async()=>{const api=await getAssets();if(!api){msg.textContent='Subir fotos não está disponível nesta tela.';return}
    let ok=0;for(const f of fi.files){try{msg.textContent='Enviando '+(ok+1)+' de '+fi.files.length+'…';const blob=await reduzir(f);const r=await api.upload(blob);await put('visao',null,{asset:r.id,area:sel.value,nota:'',criado:Date.now()});ok++}catch{msg.textContent='Uma das fotos não subiu.'}}
    msg.textContent=ok?ok+' foto(s) no mural.':msg.textContent;fi.value=''});
  return h('div',{},card(hd('suba','suas fotos'),h('p',{class:'sub',style:'margin-bottom:10px'},'Salve as imagens do Pinterest no tablet (segure na imagem → salvar) e escolha aqui.'),h('div',{class:'row'},h('div',{style:'min-width:200px'},field('Área',sel)),btn('Escolher fotos',()=>fi.click()),fi,msg)),
    h('div',{style:'height:16px'}),fotos.length?h('div',{class:'mural'},...fotos.map((f,i)=>h('figure',{class:'polaroid',style:`transform:rotate(${[-2.5,1.8,-1,2.6,-1.8][i%5]}deg)`},h('img',{src:'/_blob/'+f.asset,alt:f.nota||'Foto do vision board — '+f.area,loading:'lazy'}),h('figcaption',{},inlineEdit(f.nota||'',x=>put('visao',f.id,{nota:x},true),{ph:f.area,label:'legenda',w:'100%'})),h('button',{class:'rm',type:'button','aria-label':'Remover foto',onclick:()=>del('visao',f.id)},'×')))):card(null,empty('Seu mural está vazio. Suba a primeira foto e vá montando.')))}
defView({id:'vision',nome:'Vision board',title:['vision','board'],icon:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  stk:[['estrelinhas','calc(100% - 270px)','-58px',74,0],['lua-cheia','calc(100% - 170px)','-48px',64,0]],
  subs:[{id:'mural',nome:'Mural'},{id:'areas',nome:'Áreas'},{id:'filme',nome:'O filme da minha vida'},{id:'afirmacoes',nome:'Palavras de afirmação'},{id:'2027',nome:'Rumo a 2027'}],
  render(sub){
    if(sub==='mural')return muralView(null);
    if(sub==='areas'){const a=ST.areaViz||AREAS[0];return h('div',{},chips(AREAS.map(x=>({id:x,nome:x})),()=>ST.areaViz||AREAS[0],v=>{ST.areaViz=v;paint()}),h('div',{style:'height:16px'}),muralView(a))}
    if(sub==='filme'){const i=inp({placeholder:'Uma cena da vida que você quer…','aria-label':'Nova cena'}),a=()=>{if(!i.value.trim())return;put('filme',null,{texto:i.value.trim(),criado:Date.now()});i.value=''};i.addEventListener('keydown',e=>{if(e.key==='Enter')a()});
      return h('div',{},card(hd('o filme','da minha vida'),h('div',{class:'row'},h('div',{class:'grow'},i),h('button',{class:'ib add',type:'button','aria-label':'Adicionar cena',onclick:a},'+'))),h('div',{style:'height:16px'}),h('div',{class:'grid g3'},...(get('filme').length?get('filme').sort((x,y)=>(x.criado||0)-(y.criado||0)).map((c,ix)=>h('div',{class:'tile t-'+['butter','lilac','rose','mint'][ix%4],style:'min-height:150px'},h('div',{class:'lb'},'cena '+pad(ix+1)),h('p',{style:'font:italic 400 22px/1.15 var(--serif)'},c.texto),h('button',{class:'ib',type:'button','aria-label':'Apagar cena',style:'position:absolute;right:10px;top:10px',onclick:()=>del('filme',c.id)},'×'))):[card(null,empty('Escreva as cenas do seu filme.'))])))}
    if(sub==='afirmacoes'){const i=inp({placeholder:'Escreva uma frase pra você…','aria-label':'Nova afirmação'}),a=()=>{if(!i.value.trim())return;put('afirmacoes',null,{texto:i.value.trim(),criado:Date.now()});i.value=''};i.addEventListener('keydown',e=>{if(e.key==='Enter')a()});
      return card(hd('palavras','de afirmação'),h('div',{class:'list'},...(get('afirmacoes').length?get('afirmacoes').map(x=>h('div',{class:'item'},h('span',{class:'grow',style:'font:italic 400 21px var(--serif)'},'“'+x.texto+'”'),h('button',{class:'ib',type:'button','aria-label':'Apagar',onclick:()=>del('afirmacoes',x.id)},'×'))):[empty('Nenhuma ainda.')])),h('div',{class:'row',style:'margin-top:12px'},h('div',{class:'grow'},i),h('button',{class:'ib add',type:'button','aria-label':'Adicionar',onclick:a},'+')))}
    return h('div',{class:'grid g2'},h('div',{class:'tile t-rose',style:'min-height:240px;justify-content:center;align-items:center;text-align:center;gap:14px'},st('estrela','stk',''),h('div',{class:'lb'},'faltam'),pix(pad(diasPara2027()),null,'big'),h('div',{class:'lb'},'dias pra 1º de janeiro de 2027')),
      card(hd('minha','meta de 2027'),(()=>{const m=get('metas')[0];return m?h('div',{},h('p',{},m.nome),h('div',{class:'bar',style:'margin:10px 0'},h('i',{style:'width:'+Math.min(100,(m.guardado||0)/(m.alvo||1)*100)+'%'})),h('p',{},h('b',{},money(m.guardado||0)),' de ',money(m.alvo)),btn('Ver em Finanças',()=>go('financas','metas'),'ghost sm')):empty('Crie sua meta em Finanças → Metas.')})()))}});

/* ================= DIGITAL (junta Pauta, Novo post, Números, Clientes e Shopee) ================= */
(function(){
  const kids=DIG.map(id=>VIEWS.find(x=>x.id===id));
  const nomes={pauta:'Pauta',novopost:'Novo post',numeros:'Números',clientes:'Clientes',shopee:'Shopee'};
  for(const k of kids){VIEWS.splice(VIEWS.indexOf(k),1);k.nome=nomes[k.id]}
  const dig={id:'digital',nome:'Digital',title:['meu','digital'],icon:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    stk:[['brilho-dourado','calc(100% - 330px)','-56px',62,0],['estrela-cadente','calc(100% - 250px)','-40px',84,0],['cereja','calc(100% - 130px)','-54px',64,8]],
    subs:kids.map(k=>({id:k.id,nome:k.nome})),children:kids,render(){return h('div')}};
  const at=VIEWS.findIndex(x=>x.id==='agentes')+1;VIEWS.splice(at,0,dig);
  const ag=VIEWS.find(x=>x.id==='agenda');VIEWS.splice(VIEWS.indexOf(ag),1);VIEWS.splice(at+1,0,ag);
})();
