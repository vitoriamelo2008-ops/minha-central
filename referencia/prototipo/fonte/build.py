css=open('style.css').read(); js=open('core.js').read()+open('views1.js').read()+open('views2.js').read()+open('views3.js').read()+open('shell.js').read()
sprite=open('../stickers/work/sprite.html').read()
html=f'''<title>Minha central</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="claude:search" content="Painel pessoal para tablet em rosa e creme com toldo listrado e adesivos vintage: início, empresa de agentes, pauta de ideias, novo post, semana, números das redes, clientes, Shopee, finanças pessoais e de negócios e vision board, tudo com abas e sub-abas, em português.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>
{css}
</style>
{sprite}
<div class="app">
  <aside class="rail" aria-label="Menu principal"><div class="me" aria-hidden="true">V</div><nav id="nav"></nav>
    <button class="theme" id="theme" type="button" aria-label="Alternar claro e escuro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg></button></aside>
  <div class="main">
    <div class="top"><header class="awning" aria-hidden="true"></header>
    <div class="titlebar"><div class="label" id="ttl"></div><div id="stks"></div></div></div>
    <main class="wrap" id="view" aria-live="off"></main>
  </div>
</div>
<script>
{js}
</script>
'''
open('../minha-central.html','w').write(html);print(len(html))
