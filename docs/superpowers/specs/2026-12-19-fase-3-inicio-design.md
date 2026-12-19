# Fase 3, pedaço 1: Início com dados reais

## Por quê
A casca já existe e o login funciona. Agora o Início passa a guardar o que a Vic escreve, igual no tablet e no celular. Este pedaço também deixa pronta a base de dados que as outras abas vão reaproveitar.

## Metas
- **Tarefas:** criar, marcar como feita, apagar. Texto até 140 caracteres. Feitas vão para o fim da lista.
- **Pra ver depois:** adicionar e apagar; mais novas primeiro.
- **Resumo:** o cartão "tarefas abertas" mostra o número real; "precisa de você" mostra a lista de tarefas; "dias pra 2027" continua calculado.
- **Afirmação do dia:** uma frase que muda a cada dia.
- Animações em tudo (entrada de item, check, apagar), com respeito a movimento reduzido.
- Estados claros: carregando, lista vazia e erro ("Não consegui salvar agora"), em português simples.
- Alvos de toque de pelo menos 44 px; funciona no Redmi Pad 2 em pé e com teclado (Enter adiciona).

## Não-metas
Posts, clientes, meta de 2027 e Finanças (outras abas); botão "+" global; tarefas por marca/cliente (entram com Digital).

## Abordagens
1. **Cada tela lê e grava direto no banco** (recomendada): usa `criarDados` (já pronta e testada). Atualiza na hora na tela e sincroniza entre aparelhos. Simples e igual ao protótipo.
2. Guardar no aparelho e sincronizar depois: funciona offline, mas é bem mais complexo; fica para a fase de PWA.
3. Rotas de servidor para cada ação: mais código sem ganho aqui.

Escolhida: 1.

## Decisões minhas (a Vic pode mudar)
- Coleções: `tarefas` {texto, feito, criado} e `verdepois` {texto, criado}.
- Afirmações: lista fixa com algumas frases até o Vision board existir; depois passa a ler as da Vic.
- Cartões do Resumo que dependem de outras abas (posts na fila, meta de 2027) mostram "em breve" com o atalho para a aba.
- Atualização otimista: o item aparece na hora e some com aviso se o banco recusar.

## Testes
Unitários da lógica (ordenar tarefas, frase do dia) e e2e com Supabase falso para criar/concluir/apagar, estados vazio e de erro, e animações.
