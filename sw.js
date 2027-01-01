// Seaninho no celular: guarda a casca da página (abre sem rede) e mostra as notificações.
// v24 (12/11): as Decisões em cards, as Entregas, os Meus pedidos e o "⚡ Rodar no PC" (decisoes.js, entregas.js,
// pedidos.js e rodar.js entram na casca), o aviso de lote novo de decisões e o uso de IA igual ao TeamZone (ninja.js e
// usoia.js novos); v23 (11/11): o banco novo (config.js) e o push com a VAPID nova; 0.9.0.7: o workflows.js novo (o
// STATUS tolerante); 0.9.0.4: ele entra na casca
// v24, o corte de tráfego (12/11): o volta.js (a leve a cada 4 s e o inteiro só quando precisa) entra na casca; o
// CACHE continua seaninho-v24 (a v24 ainda não foi publicada); o push avisa a página aberta (ver abaixo)
// v25 (12/11, a página 0.9.0.15): a mensagem em qualquer sessão (terminal, app do Claude e segundo plano), o selo de por
// onde foi e o grupo Segundo plano. A v24 chegou a ser preparada, mas a página é outra: a casca nova não mistura as duas
// v27 (13/11, a página 0.9.0.16): a VPS no Computadores (o maquinas.js entra na casca). A v25 e a v26 são das páginas
// que vão na frente dela (a 0.9.0.15 e as reações); na junção, fica o número seguinte ao último publicado
// v28 (13/11, a página 0.9.0.17, o trem do celular): as branches juntas numa casca só: a VPS (v27), a mensagem em
// qualquer sessão (v25), as reações (v26), as prioridades das seções, o ninja por faixa e o ninja vivo, o uso de IA ao vivo
// v29 (13/11, a página 0.9.0.18): o padrão Opus da VPS (o maquinas.js e o index.html novos: Modelo opus, Esforço,
// Ultracode e US$ 50 na folha "Mandar tarefa"), sobre o trem da v28; na junção, o número seguinte ao último publicado.
// O trem 0.9.0.18 (14/11) junta na mesma v29 as 6 telas do Monitor no celular: cards.js e paravoce.js (1, as Entregas
// completas), revisoes.js (2), mosaico.js (3, as Sessões em mosaico e os Meus pedidos), estoque.js (4), espaco.js e
// sobras.js (5, o Início organizável e as sobras do chat) e chrome.js (6). Publicar a página COM a pasta ninja/ (sem ela,
// o celular fica sem o ninja; ver o LEIA-ME).
// v30 (16/11, a página 0.9.0.19): o ⚡ Rodar no PC com o comando de administrador (PR #37: o rodar.js, o paravoce.js e o
// index.html novos; a frase "Precisa de administrador: só no PC" no lugar do ⚡, a recusa do Windows com a frase e o fim
// da saída, o PC do item, as letras bidi e os espaços raros barrados). Nenhum arquivo novo na casca: a CASCA é a da v29.
// v31 (16/11, PR #39): o pcs.js (Pcs.avisosDaRede) e o index.html (o aviso da rede no cartão do PC do Início), sobre a v30 publicada em 16/11
// v32 (16/11, a página 0.9.0.21, PRs #34 e #41): os cartões do dia do Monitor geral (o cartoes-dia.js entra na casca, depois do chrome.js),
// o nome deles no Início organizável (espaco.js) e o index.html novo. Sobre a v31 do agente 0.9.0.20, que saiu sem eles:
// o activate apaga a seaninho-v31 e não ficam duas casas v31 diferentes. Publicar o cartoes-dia.js no repositório da
// página ANTES ou junto do sw.js: sem ele, o addAll da instalação falha e o iPhone fica na casca velha
// v33 (17/11, pro-104, a página 0.9.0.21, sem agente novo): a v32 subiu sem o usoia.js e o index.html da pro-93 e sem o
// maquinas.js da pro-94 (a publicação copiou só os arquivos da branch da versão). Esta casca leva a celular/web INTEIRA
// da main, com o usoia.js da pro-104 (a prévia da faixa também na conta da página); nenhum arquivo novo na casca. Sem o
// número novo, o iPhone seguiria com o usoia.js da v32 guardado. Publicar sempre a pasta inteira e conferir com o
// celular/conferir_pagina.py (LEIA-ME). O Modo da IA (PR #49) passa para a v34.
// v34 (17/11, a página 0.9.0.22, pro-102): o Modo da IA, Pool ⇄ Proxy pelo celular (o modo_ia.js entra na casca, depois
// do maquinas.js) e o index.html novo, sobre a v33 da pro-104. Publicar a celular/web INTEIRA da main já juntada, pelo
// conferir_pagina.py, nunca só o modo_ia.js e o maquinas.js.
// v35 (17/11, a página 0.9.0.23, pro-95): os workflows ao vivo na aba Workflows e no mosaico (o workflows.js, o
// mosaico.js e o index.html novos: a fase, os agentes e o "agora", a imagem mais nova em destaque com o ✏ Marcar e o
// ▭ Compacto). Nenhum arquivo novo na casca. Entra depois da v34 do Modo da IA (pro-102, PR #49, já publicada): a casca sobe para a v35, para o celular pegar o workflows.js, o mosaico.js e o index.html novos
// v36 (17/11, a página 0.9.0.24, pro-103): o painel "Atividade da VPS" (o vpsatividade.js e o vpsatividade.css entram
// na casca, depois do modo_ia.js) e o index.html novo, sobre a v35 da PRO-95 (já publicada). Publicar a celular/web
// INTEIRA da main já juntada, pelo conferir_pagina.py (sem os dois arquivos novos, o addAll da instalação falha e o
// iPhone fica na casca velha).
// v37 (17/11, a página 0.9.0.26, pro-106): o OK do Seaninho no Chrome pelo celular (o ok_chrome.js entra na casca, depois
// do chrome.js) e o index.html novo (o bloco "Seaninho no Chrome pede o seu OK" no alto do Início, com Permitir e Negar;
// o push "ok_chrome" abre o Início nele), sobre a v36 da pro-103. Publicar a celular/web INTEIRA da main já juntada,
// pelo conferir_pagina.py (sem o ok_chrome.js, o addAll da instalação falha e o iPhone fica na casca velha).
// v38 (18/11, a página 0.9.0.27, pro-99 + pro-110): sem script novo na casca; o usoia.js (a leitura mais nova entre os
// PCs e o chip "lido no TeamZone pelo WIN"), o modo_ia.js (os textos ESTE PC / OUTRO PC do Monitor) e o index.html
// novo, sobre a v37 da pro-106. Publicar a celular/web INTEIRA da main já juntada, pelo conferir_pagina.py.
// v42 (20/11, a página 0.9.0.31, celular-aprovacao-herdr-2011): o cartão do recado de outra sessão (os botões
// Entregar e Negar, o destaque no Negar, o aviso do recado cortado) e o chat.js sem o "Cancelar (Esc)" nesse
// cartão — ali o Esc nega o recado de verdade. O agente 0.9.0.31 também recusa o "nao" nesse quadro, para a casca
// guardada de antes não conseguir descartar um recado. Na mesma v42: o pedido mais alto que a tela do Herdr passa a
// ter botões (o cartão mostra o que apareceu, quantas linhas ficaram acima e, quando dá, o começo que faltava) e o
// diálogo de trocar de modelo entra como pergunta comum, em português. A casca guardada de antes não responde o
// quadro cortado: ela não manda o "cortado_visto" que o agente 0.9.0.31 exige.
// v41 (19/11, a página 0.9.0.30, celular-herdr-1911; a v39 é da pro-113 e a v40 de quem juntar depois dela): sem
// script novo na casca; o index.html (a caixa que não trava na pergunta do Herdr, o quadro do Herdr respondível, o
// texto inteiro da trava) e o chat.js (os rótulos do terminal), sobre a v38. Publicar a celular/web INTEIRA da main já
// juntada, pelo conferir_pagina.py.
// v43 (20/11, a página 0.9.0.32 com o Para você premium da pro-105, PR #52, sobre a v42 do PR #62, na main 4637b91): o
// pvlista.js (as contas da lista compacta, iguais às do Monitor geral) entra na casca, antes do cards.js, e o
// paravoce.js e o index.html novos (a lista compacta por grupo, a folha do detalhe com o texto inteiro e o anexo).
// O agente 0.9.0.32 traz o texto inteiro, o anexo e os 30 itens: publicar o agente nos dois PCs ANTES da página. Com
// o 0.9.0.31 ou de antes, a lista chega com 12 itens e o texto cortado, e todo item cortado pede o ✓ Confirmar (a trava não vê o
// resto). Publicar a celular/web INTEIRA da main já juntada, pelo conferir_pagina.py (sem o pvlista.js, o addAll da
// instalação falha e o iPhone fica na casca velha).
// v44 (04/12, a página vira a Orquestradora, branch celular-orquestradora-0412, sem agente novo: o 0.9.0.32 serve): o nome do app
// (título, manifest), a aldeia atrás do topo das telas principais, o Hokage no lugar do "◌ Parada", o cartão Contas e IA no lugar
// da faixa (a tela e o ninja de faixa saíram: usoia.js, ninja.js e ninjavivo.js deixaram a casca), orq.js e contas_ia.js e o
// rosto do Hokage (orq/*.png) entram na casca. Publicar a celular/web INTEIRA, pelo conferir_pagina.py: sem o orq.js e o
// contas_ia.js, o addAll da instalação falha e o iPhone fica na casca velha (a v44 nunca baixa).
// v45 (07/12, a página 0.9.0.34, a Orquestradora inteira, sobre a v44, com o agente 0.9.0.34): entram na casca a navegação
// e o Início (nav_orq.js, galeria_sessoes.js, andamento.js, contas_pc.js, limite.js, inicio_orq.js), o chat do Hokage
// como grupo (grupo.js, arroba.js, links.js, lapis.js), o fundo trocável (fundo.js), as Preferências do Hokage
// (preferencias.js) e os blocos vivos (vivo.js, vivo_mais.js). Os rostinhos do grupo (rostos/ninja-NN.webp) ficam fora
// da casca e passam pelo doNinja, guardados pelo nome no 1º uso. Com o agente 0.9.0.32, as Preferências, os blocos vivos e
// o @ do Konoha mostram o resumo e a nota "precisa do Seaninho do PC atualizado", sem estrago. Publicar a celular/web
// INTEIRA (com a pasta rostos/), pelo conferir_pagina.py: sem um dos 14 scripts novos, o addAll falha e o iPhone fica
// na casca velha.
// pro-116 (04/12, juntada na v45 em 07/12): a Conta do Claude 2.0 em vidro (conta_glass.js e conta_glass.css na casca,
// depois do modo_ia.js; o MESMO arquivo do Monitor geral do Pro, conferido por byte nos testes) e o cartão da conta em
// vidro no cartão de cada PC e na aba Contas. Os 4 bustos do ninja (ninja/*-busto-azul|roxa.webp) vão pelo nome.
// fixar
// 07/12 (as mensagens fixadas e o Ficar em dia): fixadas_msg.js, emdia.js e fixar.css entram na CASCA, logo depois do
// reacoes.js (os testes leem a CASCA literal, então é na linha dela). O número do CACHE sai na junção; publicar o agente
// com o msg_fixadas e o em_dia nos dois PCs ANTES da página.
// /fixar
// pro-117 (07/12, na v45): o modo do proxy de IA se chama Proxy no cartão de vidro (o conta_glass.js e a cabeça do
// conta_glass.css recopiados do Pro 1.6.47, o mesmo arquivo por byte). Nenhum arquivo novo na casca: publicar a v45
// com a pro-117 junto; se a v45 já tiver saído sem ela, o CACHE sobe para a v46.
// historico
// 08/12 (o 🕓 das últimas mensagens no chat do Hokage, celular-chat-historico-0812): o historico.js entra na CASCA logo
// depois do lapis.js (os módulos do chat; o par das tarefas junto, que o test_tarefas.cjs acha pelo indexOf). O número
// do CACHE sobe na publicação (a v46, com as outras frentes). Sem agente novo a página já mostra as falas da conversa
// e as daqui; as do PC (hoje.painel.chat_historico) chegam com o agente que tem o historico_celular.py.
// /historico
// agenda (08/12): copiloto_agenda.js e .css (o card «📅 Copiloto», as próximas reuniões) entram na CASCA antes do par das
// tarefas; o número do CACHE sai na publicação, junto das outras frentes.
// personagens (08/12, celular-naruto-0812): o personagens.js entra na CASCA antes do grupo.js (quem o usa); os avatares
// novos ficam fora dela (o NARUTO, pelo doNinja). O CACHE sobe na publicação, junto das outras frentes.
// 09/12 (a central de Suna é o Kazekage): orq/kazekage-96.png e -192.png entram na CASCA, ao lado do rosto de antes do
// Hokage (o Kazekage não tem outra reserva no sw); o rostos/naruto/kazekage.webp vai pelo NARUTO, como os outros.
// foco (08/12, o #71): foco.js e foco.css no fim. Os testes de cada frente acham o seu par pelo indexOf (o padrão do
// test_tarefas.cjs), e não pelo fim da lista: a próxima frente entra sem quebrar as outras.
// v46 (11/12, a página do Foco só com o telhado, branch celular-pagina-foco-v46-1112, sobre a v45 publicada em 08/12 e o
// config.js de 10/12; o agente 0.9.0.35 do WIN já publica o hoje.painel.foco): entram na casca o foco.js e o foco.css (o
// painel «🎯 Foco» com os 8 quadros «<vista> · telhado» e a vista sem o telhado vazia, «sem versão com telhado ainda»),
// o copiloto_agenda.js e o .css (o card «📅 Copiloto») e o historico.js (o 🕓 do chat do Hokage), os três juntados na
// main em 08/12 (#71 e #72) e nunca publicados; o espaco.js, o inicio_orq.js e o index.html deles; no canto do quadro,
// o nome da vista e a etiqueta «telhado» em duas linhas (numa só, o selo da etapa cobria o nome a 390 px); o AGENTE do
// ok_chrome.js no 0.9.0.35 (só o número exportado). A pro-119 (#73), que também pedia a v46, passa para a v47. Publicar a
// celular/web INTEIRA, pelo conferir_pagina.py (sem os 5 arquivos novos, o addAll falha e o iPhone fica na v45).
// v47 (11/12, a página do Foco com o antes × agora em slider, branch celular-foco-slider-v47-1112, sobre a v46 publicada,
// a origin/main 8b5630e; sem agente novo): o foco.js e o foco.css novos (o toque no quadro abre a tela «antes × agora» com
// o slider por padrão, «Lado a lado» e «Só a final», o toque longo como o botão direito, com o menu das sessões) e o
// index.html (o menu e o aviso por cima da tela, o puxar fora dela). Nenhum arquivo novo na casca: só o número sobe, para
// o iPhone trocar o foco.js e o foco.css guardados. O PR #73 (pro-119), que também pedia a v47, passa para a v48 se esta
// entrar antes (ou esta para a v48, se ele entrar antes). Publicar a celular/web INTEIRA, pelo conferir_pagina.py.
// v48 (11/12, o Foco do celular igual ao do PC, branch celular-v48-foco-1112, sobre a v47 da origin/main 59e057a; com o
// agente 0.9.0.37): o «o que falta» embaixo de cada imagem (o andamento: foco.js, foco.css e o visor em linhas do
// marcar.js) e o «↻ Atualizar» do Foco (foco_atualizar.js e foco_atualizar.css, os 2 arquivos novos no fim da CASCA; o
// index.html os carrega). O PR #73 (pro-119), ainda aberto e com a v46 no título, passa para a v49 se esta entrar antes.
// Publicar a celular/web INTEIRA, pelo conferir_pagina.py (sem os 2 arquivos novos, o addAll falha e o iPhone fica na v47).
// v50 (12/12, o «+» único e as ações de texto da caixa, branch celular-caixa-texto-1212, sobre a v48 da origin/main
// bc40546; com o agente 0.9.0.39): o caixa_texto.js e o caixa_texto.css (os 2 arquivos novos no fim da CASCA; o index.html
// os carrega). A v49 é a da celular-chat-reserva-1112 (o chat reserva), que entrou ANTES desta (o rebase de 12/12): no conflito desta
// linha da CASCA, ficam os arquivos novos das duas (os dela e estes 2), e o CACHE fica seaninho-v50. Publicar a
// celular/web INTEIRA, pelo conferir_pagina.py (sem os 2 arquivos novos, o addAll falha e o iPhone fica na versão de antes).
// v49 (11/12, o chat reserva, branch celular-chat-reserva-1112, sobre a v48 da origin/main bc40546; com o agente
// 0.9.0.38): a entrada «🛟 Chat reserva» nas Telas, a faixa no topo das duas conversas dele (o lado do IA Hub e o do
// Nemotron, o modelo com o seletor, o número do Hub, a causa do erro do porteiro), o modelo no pé de cada balão do
// Claude e o «Usar o chat reserva» no cartão de limite e na tira «central fora» (chat_reserva.js e chat_reserva.css,
// os 2 arquivos novos no fim da CASCA; o index.html os carrega; o limite.js e o nav_orq.js mudam). O número foi conferido
// às 22h3x de 11/12: nenhuma branch remota nem PR aberto passa da v48 (o #73, pro-119, ainda diz v46: se ele entrar
// antes, esta sobe para a v50). Publicar a celular/web INTEIRA, pelo conferir_pagina.py.
// foco_360 (12/12, os aéreos 360 no Foco, branch celular-foco-360-1212, sobre a celular-melhorias-1212; com o agente
// novo do foco_celular.py): o foco_360.js e o .css e o Pannellum 2.5.6 local (lib/pannellum-2.5.6/pannellum.js e .css, a
// cópia byte a byte do tour 360 da Kel no 3D viewer), os 4 arquivos novos no fim da CASCA; o index.html os carrega. O
// número do CACHE sai na publicação: se a v50 (a caixa e as melhorias) sair antes, esta sobe para a v51. Publicar a
// celular/web INTEIRA (com a pasta lib/), pelo conferir_pagina.py: sem os 4 arquivos, o addAll falha.
// avisos em vidro (08/12, celular-avisos-glass-0812): mudam o index.html, o estoque.js, o decisoes.js, o emdia.js, o
// fixar.css e o marcar.js (os consertos do cético), que já estão na casca; nenhum
// arquivo novo e nenhum agente novo. 14/12 (celular-avisos-glass-1412, os 3 commits de 08/12 sobre a celular-foco-360-1212):
// o CACHE fica o da base (seaninho-v50); o número sobe na publicação, com o trem do celular.
// v51 (14/12, o trem: avisos em vidro, Manda / Não manda e as frentes da pilha juntas, branch trem-celular-1412): o manda.js e o manda.css, os 2 arquivos novos no fim da CASCA (o index.html os carrega no bloco <!-- manda -->). Publicar a celular/web INTEIRA, pelo conferir_pagina.py.
// manda
// 14/12 («Manda / Não manda» no balão do Hokage que pede o «Manda?» de um rascunho, branch celular-manda-1412, sobre a
// origin/main bc40546; sem agente novo): o manda.js e o manda.css, os 2 arquivos novos no fim da CASCA (o index.html os
// carrega no bloco <!-- manda -->). O número do CACHE sobe na publicação (quem publica escolhe, junto das outras frentes);
// sem os 2 arquivos no site, o addAll falha e o iPhone fica na versão de antes.
// /manda
// v53 (18/12, celular-pv-central-1812, sobre a trem-celular-1412 / v52; sem arquivo novo e sem agente novo): o Para você
// do Início é o da central principal (a do Chat: o WIN ligado com sessão), não a primeira da lista (o Suna parado); o
// «⚡ Rodar no PC» da «🔧 Ação sua» do Hokage volta a aparecer (o Arthur às 06h34: «Não apareceu o ⚡️»).
// personagens e vilas (17/12, a junção da celular-naruto-0812 na linha viva, branch celular-ninjas-nome-1712): o vilas.js
// (logo depois do index.html), o personagens.js (antes do grupo.js) e o orq/kazekage-96|192.png entram na CASCA; o CACHE
// fica o da viva (seaninho-v52) e sobe na publicação, com o trem (os rostos/naruto/*.webp e o orq/naruto-hokage ficam
// fora dela, pelo NARUTO).
// 18/12 (ninjas-com-nome, a parte 2: os 64 nomes e o contrato dos nomes): seaninho-v54. A v53 já é da celular-pv-central-1812
// (o Para você do Início, frente raio-no-chat), então esta pega a seguinte livre (conferido com git grep em todas as
// branches locais e remotas às 07h5x de 18/12); a konoha-conexoes, que rebaseia sobre esta, fica com a v55.
// kages
// 15/12 (os Kages das vilas e a VPS como Kumogakure no Contas e IA, com o «💬 Falar com o …» e o «🔌 Conectar VPS»; branch
// celular-kages-1512, sobre a trem-celular-1412; sem agente novo): o kages.js e o rosto do Kazekage (orq/kazekage-rosto-96.png),
// os 2 arquivos novos no fim da CASCA (o index.html carrega o kages.js no bloco <!-- kages -->). O CACHE fica o da base: o
// número sobe na publicação (o trem); sem os 2 arquivos no site, o addAll falha e o iPhone fica na versão de antes.
// /kages
// kages_chat
// 18/12 (o seletor Hokage · Kazekage · Raikage no Chat, branch celular-kages-chat-1812; sem agente novo): o kages_chat.js no
// fim da CASCA (o index.html o carrega logo depois do kages.js, no bloco <!-- kages -->). O CACHE sobe na publicação (o
// trem); sem o arquivo no site, o addAll falha e o iPhone fica na versão de antes.
// /kages_chat
// v55 (18/12, à noite, celular-release-1812): a release do celular, a build 0.9.0.41 (180d57b, os nomes e as fotos das
// ninjas) com a rodada 3 do raio-no-chat (3e52059: o 🔒 no balão, o grupo «parado desde…», um Hokage só) e o seletor
// Hokage · Kazekage · Raikage no Chat (c5cb78a, celular-kages-chat-1812, com a celular-kages-1512). A v54 já estava em três
// branches e a v55 estava livre. A CASCA é a da c5cb78a, sem arquivo novo nesta junção: o vilas.js, o personagens.js, o
// orq/kazekage-96|192.png, o kages.js, o orq/kazekage-rosto-96.png e o kages_chat.js já estão nela (os rostos/naruto/*.webp
// e o orq/naruto-hokage ficam fora, pelo NARUTO). A konoha-conexoes (ainda na v52) passa à seguinte livre ao ser publicada.
// vivo_chat (18/12, celular-vivo-tipo-1812, f176de0, o bloco vivo desenhado no chat; sem agente novo): o vivo_chat.js
// entra na CASCA logo depois do vivo_mais.js (o index.html o carrega depois dele). Ele vai na v55 da release (a central,
// 19h4x de 18/12); sem ele no site, o addAll falha e o iPhone fica na versão de antes.
// v56 (18/12, à noite, celular-sem-resposta-1812; sem arquivo novo e sem agente novo): o chat.js novo, que tira do chat
// o balão do Claude só com «No response requested.» (Chat.semResposta no conversaDe), enquanto o retrato no banco ainda
// o traz (até o agente 0.9.0.43). A v56 estava livre em todas as branches locais e remotas. A CASCA é a da v55.
// v57 (19/12, de madrugada, kumo-conversa-1812; sem arquivo novo na casca e sem agente novo nos PCs): a Kumo vira conversa
// como Konoha e Suna (o Raikage como a central da VPS, com as ninjas da fila), sem o ramo da fila desenhada como conversa
// no kages_chat.js; pcs.js, personagens.js, kages.js, kages_chat.js, maquinas.js e o index.html mudam. A CASCA é a da v56.
// v58 (21/12, celular-a-pagina-v58-com; sem arquivo novo na casca e sem agente novo nos PCs): a página publicada passa a ter o fundo do
// chat de cada Kage na vila dele (Konoha, Suna ou Kumo), que a main já tinha desde o PR #87 (6031e66) e a v57 publicada não. A CASCA é a da v57.
// v60 (21/12, celular-sem-telhado-2112; sem arquivo novo na casca; o agente 0.9.0.47 nos PCs; Arthur 17/12, 09h11: «Retira
// essa parada de "telhado"»): o Foco com uma imagem por vista, como o do Konoha 08ed63b (o foco.js, o foco.css e o
// foco_atualizar.js novos: o nome da base no quadro, sem a etiqueta «telhado», sem o «sem versão com telhado ainda», o
// «(cenário 02)» só no lado a lado e o aro do ↻ Atualizar no quadro da base) e, na 2ª rodada (a central, 20h4x), até 60
// quadros (eram 24) e a arquivada que volta sozinha com imagem nova. O número foi combinado pela central às 20h4x: a v59
// fica com a recado-cara-kage e a v61 com a celular-popup-ok. A CASCA é a da v58; é o CACHE novo que faz o iPhone largar o
// foco.js da v58 guardado.
// v61 (21/12, celular-popup-ok-2112; o arquivo novo popup_prazo.js na casca; o agente 0.9.0.48 nos PCs; Arthur 21/12, 18h4x:
// «Isso aqui deveria aparecer num popup na minha cara aqui no celular»): o popup do que vence, na frente de qualquer aba,
// com a contagem, o bipe e o «Ver depois» que vira a pílula «⏱ N esperando você» no alto (o OK do Chrome e do Desktop, a
// decisão e a Ação sua com prazo, a reunião), o ok_chrome.js com os cards do Desktop, o volta.js com o OK no AVISO_DO_HOJE
// e o push com "vence" em requireInteraction aqui embaixo. O número foi combinado pela central às 20h4x de 21/12 (a v60 é
// da celular-sem-telhado). A CASCA é a da v60 com o popup_prazo.js no fim.
// v62 (22/12, recado-cara-kage-2112-celular; o arquivo novo orq/raikage-96.png na casca; sem agente novo nos PCs, segue o
// 0.9.0.48): o recado de um Kage ou de uma ninja digitado na conversa de outro chega com o rosto e o nome de quem mandou,
// não como «Você» (grupo.js, chat.js), e o Raikage ganha rosto: o orq/raikage-96.png no seletor dos Kages (kages_chat.js)
// e no cartão do recado (grupo.js), com o ⚡ desenhado de reserva. Sem ele no site, o addAll falha e o iPhone fica na
// versão de antes. A central tinha guardado a v59 para esta frente, mas a v60 e a v61 entraram antes: a v59 não saiu em
// nenhuma página, e esta sai como v62, depois do rebase sobre a 01b0f73. A CASCA é a da v61 com o orq/raikage-96.png no fim.
// v63 (22/12, celular-vivo-enviar-2112; sem arquivo novo na casca e sem agente novo nos PCs: o agente segue o 0.9.0.48; Arthur
// 21/12, 22h2x: «aqui acho que altou um botão»): a caixa de comentário do bloco vivo no chat sempre com o botão Enviar, também
// com "enviar": "" (o «ok» escrito sozinho sai), como no vivo.js do Konoha; o texto que o bloco não leva segura o Enviar com
// o aviso ao lado. Só o vivo.js muda, por cima da v62 da main (PR #98, a da recado-cara-kage). A central tinha guardado a v62
// para esta frente, mas a v62 da recado-cara-kage entrou antes. A CASCA é a da v62.
// v64 (22/12, celular-imagens-2212; o arquivo novo foto_alta.js na casca, logo depois do marcar.js; o agente 0.9.0.49 nos
// PCs; Arthur 21/12, 12h05: «Tem umas que aparecem borradas, outras como as do foco aparecem nítidas»): a imagem que o
// Claude mostra no chat abre nítida no visor, com o zoom, como as do Foco. Quando ela abre, a página pede a alta ao PC da
// conversa (o foto_alta.js, a ação foto_alta) e troca a «media» de 1080 px por ela; a imagem de trabalho de uma ninja,
// que vinha só com a prévia de 120 px esticada em blocos, vira a linha 🔧 no balão e abre nítida sob pedido. O ✏ Marcar
// abre na hora, na imagem da tela, e troca pela alta quando ela chega (o index.html, o marcar.js no baixarAlta, o volta.js,
// o lista.js e o galeria_sessoes.js). Sem o foto_alta.js no site, o addAll falha e o iPhone fica na versão de antes.
// A CASCA é a da v63 com o foto_alta.js depois do marcar.js. O popup_prazo.js e o orq/raikage-96.png seguem no fim.
// v65 (22/12, celular-lapis-foco-2212; sem arquivo novo na casca; o agente 0.9.0.50 nos PCs; Arthur 22/12, 21h48, com o print
// do visor aberto de um quadro do Foco: «Add o lápis aqui»): o visor do Foco ganha o lápis, só com o ícone, ao lado do
// copiar e do compartilhar; ele abre o editor de marcas de sempre e manda a imagem marcada à ninja dona do quadro, ou à
// central quando ela não está recebendo (o foco.js, o marcar.js e o index.html). O agente 0.9.0.50 manda a dona de cada
// quadro; com o de antes, a página a acha pelo «quem» do andamento. A CASCA é a da v64.
// v66 (22/12, celular-lapis-nome-2212; sem arquivo novo na casca e sem agente novo nos PCs: segue o 0.9.0.50; a central do
// Konoha, 23h47, no print do aviso da v65: «o nome da dona saiu com o título cru»): o aviso do lápis do Foco diz a dona
// pelo personagem e o tema curto, como na galeria («Mandei a marcação para Hiruzen (Farol d101 2112).»), no lugar do
// rótulo longo com a tarefa de agora e o projeto. Só o index.html muda. A CASCA é a da v65.
// v67 (23/12, celular-chat-segue-central-2312; 1 arquivo novo na casca e sem agente novo na página: segue o 0.9.0.50;
// a central do Konoha, 08h5x: «quando a central troca, o chat do Hokage aberto no celular pula sozinho para a conversa
// nova, sem perder o que ele estava digitando»): o chat aberto como a central segue a central do mesmo PC quando ela
// troca de sessão, firmada em duas voltas, com o texto, o cursor, os anexos e a citação, e a linha discreta «A conversa
// continua aqui» na conversa nova. E os bastidores (o Arthur, 09h23: «Quero que apareça no chat só o que realmente for
// para eu ver.»): a passagem da central, o TESTE de ninja, o «/orquestra» do laço e os avisos de tarefa saem do chat, e a
// fileira de ferramentas fica pequena e fechada, pela regra do bastidores.json (a mesma do Konoha). O bastidores.js entra
// na CASCA logo depois do chat.js (quem o usa).
// v68 (23/12, recados-formatos-2312; sem arquivo novo na casca e sem agente novo na página: segue o 0.9.0.50;
// o Arthur, 21/12, 15h0x: «mensagens chegandop sem imagem e nome do ninja»): mais recados digitados na conversa de
// outro chegam com o rosto e o nome de quem mandou, não como «Você»: o da central pela vila («Da central do Konoha…»,
// «Central do Konoha (…) → …», «Orquestra · Konoha (PC)…»), o da ninja com a vila («ninja do Konoha, hora:»), os que o
// cético achou na conversa do Suna e o do Kage com um complemento curto depois da hora («Kazekage, 09h3x, URGENTE»). Só o
// grupo.js muda, com os casos comuns do recado-kage-casos.json (os mesmos do origem.py do Konoha). A CASCA é a da v67.
// v69 (28/12, pro-119-celular-contraste; sem arquivo novo na casca e sem agente novo na página: segue o 0.9.0.50; o PR #73
// refeito por merge sobre a v68 da main 971e5d3): um tempo só do proxy no cartão de vidro. O conta_glass.js e a cabeça do
// conta_glass.css recopiados do Pro 1.6.52 (a pro-119, seaninho-pro #168; o mesmo arquivo por byte): o Proxy lento diz o
// tempo da frase da medida («Proxy lento · 4,1 s. Voltar ao Pool?», a mediana, o mesmo da linha do Modo da IA) e o lento
// pelas falhas fica sem tempo («Proxy lento. Voltar ao Pool?», nunca «lento · 0,9 s»). No Computadores, com o vidro, a
// pergunta do Pool sai da seção do modo (o miaSecao do index.html) e vem uma vez só, no vidro. O contraste do celular é o
// da v68 (o estiloVidroOrq e o azul-marinho da vila, b337004), que vence o conta_glass.css. A v46 que o PR pedia saiu com
// outra frente; a v69 estava livre em todas as branches remotas e na pasta do PC (28/12, 09h4x). A CASCA é a da v68.
// v71 (29/12, celular-cache-karin-2912; sem arquivo novo na casca e sem agente novo na página: segue o 0.9.0.50; o PR #115,
// celular-karin-e-aviso-2912, juntou na main 4edd314 sem subir o CACHE, que ficou para a publicação; o Arthur, 29/12, 13h36:
// «aqui é a Karin, use a imagem da ninja karin»): o nome que termina com um personagem entre parênteses («AGENTE DE VENDAS
// (KARIN)») ganha o rosto e o nome dele (o Personagens.entreParenteses no quemFala do grupo.js), e o aviso técnico do
// Claude Code no recado de outra sessão sai do balão (o Bastidores.semAviso, pelo bastidores.json versão 4, a mesma cópia do
// Konoha); o recado que só tinha o aviso não vira balão. Mudam o bastidores.js, o personagens.js e o grupo.js (o
// rostos/naruto/karin.webp já estava no site, fora da casca, pelo NARUTO). A v70 é da celular-slack-no-chat-2812 (o PR
// #114, nas branches locais celular-slack-no-chat-2812 e celular-slack-juncao-2912), então esta pega a seguinte livre
// (conferido às 15h4x de 29/12 nas branches remotas, nos PRs abertos #114 e #66, nas branches locais e no site publicado,
// que está na v69). A CASCA é a da v69.
// custos (29/12, celular-painel-custos-2912; o Arthur no painel do Konoha: «essa parte de custos junta elas para um lugar
// só»): o cartão «💰 Custos» do Início, o custos.js e o custos.css, os 2 arquivos novos no fim da CASCA (o index.html os
// carrega no bloco <!-- custos -->). O CACHE sobe na publicação (o próximo livre entre as branches, com a central).
// v73 (29/12, celular-slack-no-chat-2812; 2 arquivos novos na casca, o slack.js e o slack.css no fim; o agente 0.9.0.60
// nos PCs; o Arthur, 28/12, 13h4x: «As mensagens que recebermos no slack. Dm todas e de grupos as que me citarem entram
// aqui no chat com a foto e nome de quem mandou»): as mensagens do Slack no chat da central, como balão de quem mandou (a
// foto, o nome, o selo «Slack · DM», a hora, os arquivos e o «Abrir no Slack»), o «+N» das que chegaram antes, a linha da
// leitura parada e o ↩, que manda à central a citação com a marca da mensagem (o mesmo texto do PC). O agente 0.9.0.60 põe
// o s.slack na sessão da central (o retrato do Konoha) e o hoje.painel.custos do cartão «💰 Custos»; com o de antes, nada
// do Slack aparece. Sem o slack.js e o slack.css no site, o addAll falha e o iPhone fica na versão de antes. A v70 e a v72
// que a frente tinha guardado não saíram em nenhuma página: a v71 (a Karin, PR #115) publicou antes, e a v72 é a do painel
// de custos (#117), que sobe na publicação dele. A main 2196adc e depois a main d549415 (o #117) entraram nesta branch por
// junção, sem rebase. A CASCA é a da main (a v71 com o custos.js e o custos.css no fim) com o slack.js e o slack.css no fim.
// lado (29/12, celular-lado-pessoal-2912; o Arthur no painel do Konoha, 14h3x: «uma forma de eu ver a sessao aqui no
// painel, para trabahar indeppendente nela aqui [...] par a nao misturar as coisas»): a fase 0 do lado Pessoal, a chave
// «Seazone | Pessoal» logo abaixo do cabeçalho e o Pessoal só em número com «Abra no PC», o lado.js e o lado.css, os 2
// arquivos novos no fim da CASCA (o index.html os carrega no bloco <!-- lado -->). O CACHE sobe na publicação (o próximo
// livre entre as branches, com a central); o agente que põe o hoje.painel.pessoal também (com o de antes, a chave some).
// v74 (30/12, celular-pessoal-liga-3012; sem arquivo novo na casca; o agente 0.9.0.61): o PC liga sozinho o lado
// Pessoal (o Arthur, 12h1x: «Pode ligar sozinho»), e a vista Pessoal diz o estado: «Ligando o Pessoal…», «Falta o login
// da conta pessoal» e «Não deu para ligar: <porquê>», pelos códigos ligar e porque que o agente 0.9.0.61 repassa do
// retrato do Konoha (o pessoal_celular.py). Só o lado.js e o lado.css mudam; com o agente de antes, a vista mostra o
// estado sem o «Ligando…» nem o porquê. A CASCA é a da v73.
// chat_visto (30/12, celular-chat-novo-3012; o Arthur, 10h31: «deixar ele travado na ultima parte que eu vi. para nao perder
// mensagens [...] uma linha de "-- novo --"»): o chat da central abre na faixa «— N novas —», o «↓ N» desce até a 1ª não
// vista, o cache do aparelho nunca tira a não vista e o visto volta ao Konoha pelo pedido «chat_visto» (CONTRATO-CHAT-NOVO.md
// da central). O chat_visto.js e o chat_visto.css, os 2 arquivos novos no fim da CASCA (o index.html os carrega no bloco
// <!-- chat_visto -->). Como o lado (#119): o CACHE sobe na publicação (o próximo livre entre as branches, com a central),
// junto do VERSAO_APP e do teste da versão. Sem o agente novo (o s.chat_visto da central), nada muda no chat.
// v75 (30/12, celular-chat-novo-3012; 2 arquivos novos na casca, o chat_visto.js e o chat_visto.css no fim; o agente
// 0.9.0.62): o chat da central parado na última vista (o Arthur, 10h31: «deixar ele travado na ultima parte que eu vi.
// para nao perder mensagens»): a faixa «— N novas —», o «↓ N» até a 1ª não vista, a não vista que não sai do cache do
// aparelho e o visto que volta ao Konoha pelo pedido «chat_visto». O agente 0.9.0.62 põe o s.chat_visto na central
// (a marca do PC, a 1ª não vista, quantas e o lido_t); com o de antes, nada muda no chat. Sem o chat_visto.js e o
// chat_visto.css no site, o addAll falha e o iPhone fica na v74. A CASCA é a da v74 com os 2 do chat_visto no fim.
// pessoal_chat (31/12, celular-pessoal-pagina-3112; o Arthur do celular, 11h38: «Faça funcionar aqui tbm.»): a conversa
// Pessoal no celular, cifrada de ponta a ponta (o código digitado uma vez, a chave não exportável no IndexedDB, o
// pes_ler e o pes_falar; CONTRATO-PESSOAL-CELULAR.md da central). O pessoal_chat.js, o arquivo novo no fim da CASCA (o
// index.html o carrega no bloco <!-- lado -->; o lado.js e o lado.css mudam). O CACHE sobe na publicação (o próximo
// livre entre as branches, com a central), junto do VERSAO_APP. Sem o pessoal_chat.js, a vista mostra o «Abra no PC».
// O leitor de QR (lib/jsqr-1.4.0/jsQR.js, 250 KB) fica FORA da CASCA: só baixa ao tocar «Ler o QR do PC» (parear precisa
// de rede de todo jeito) e o fetch daqui o guarda na 1ª vez.
// v76 (31/12, celular-pessoal-conversa-3112; 1 arquivo novo na casca, o pessoal_chat.js no fim; o agente 0.9.0.63):
// a conversa Pessoal no celular (o Arthur, 11h38: «Faça funcionar aqui tbm.»; 13h46: «Melhor fazer o chat como se
// fosse o do Hokage.»), cifrada de ponta a ponta, com o desenho do chat do Hokage, o «Ler o QR do PC» e o código de 24
// letras. O agente 0.9.0.63 publica a conversa cifrada e entrega as falas (o pessoal_canal_celular.py); com o de antes,
// o aparelho conecta e a conversa não chega. Sem o pessoal_chat.js no site, o addAll falha e o iPhone fica na v75.
// A CASCA é a da v75 com o pessoal_chat.js no fim.
// v77 (31/12, celular-pessoal-barra-3112; sem arquivo novo na casca; o agente segue o 0.9.0.63): a barra de escrever
// da conversa Pessoal igual à do Hokage (o Arthur, 13h46: «Melhor fazer o chat como se fosse o do Hokage.»): o 🕓 das
// últimas mensagens só na memória da página, o 🎤 pelo reconhecimento de fala do aparelho (nada vai à Seazone nem ao PC)
// e o «+» desenhado, ainda desligado nesta conversa (a imagem cifrada é o passo seguinte). Mudam o pessoal_chat.js, o
// lado.css e uma linha do index.html. A CASCA é a da v76.
// pessoal_anexo (31/12, celular-pessoal-imagem-pagina-3112; a central, 15h2x: a imagem cifrada, «é ferramenta»): o «+» da
// conversa Pessoal liga «Foto ou print» e «Colar imagem» (o PDF segue desligado); a imagem reduzida no aparelho (JPEG
// até 1600 px, sem EXIF), cifrada em partes iguais pelo pes_anexar e só depois a fala (CONTRATO-IMAGEM-CIFRADA.md). O
// pessoal_anexo.js, o arquivo novo no fim da CASCA (o index.html o carrega no bloco <!-- lado -->). O CACHE sobe na
// publicação (a junção, com o banco e o agente que aceitam as partes). Sem o pessoal_anexo.js, o «+» segue desligado.
// v78 (31/12, celular-pessoal-imagem-3112; 1 arquivo novo na casca, o pessoal_anexo.js no fim; o agente 0.9.0.64):
// a imagem cifrada na conversa Pessoal (a central, 15h2x): o «Foto ou print» e o «Colar imagem» do «+», a foto reduzida
// no aparelho (JPEG até 1600 px, sem EXIF) e cifrada em partes iguais antes de sair. O agente 0.9.0.64 busca as partes,
// decifra, confere e entrega a imagem à central pessoal (o pessoal_canal_celular.py); com o de antes, a fala com imagem
// espera no banco até vencer. Sem o pessoal_anexo.js no site, o addAll falha e o iPhone fica na v77.
// A CASCA é a da v77 com o pessoal_anexo.js no fim.
// v79 (01/01, celular-manda-rodape-0101; sem arquivo novo na casca; o agente segue o 0.9.0.64): os botões Manda / Não
// manda também quando o «Manda?» do rascunho vem seguido só do rodapé (a revisão diária do chat, 01/01: em 31/12 11h12 a
// linha «ENTREGA: …» embaixo do «Manda?» tirou os botões): ENTREGA, TASKDEX, STATUS, um caminho ou um link sozinho.
// Muda só o manda.js (o mesmo conserto do konoha-local, com o manda-casos.json igual nos dois). A CASCA é a da v78.
const CACHE = "seaninho-v79";
const CASCA = ["./", "./index.html", "./vilas.js", "./config.js", "./markdown.js", "./chat.js", "./bastidores.js", "./reacoes.js", "./fixadas_msg.js", "./emdia.js", "./fixar.css", "./lista.js", "./prioridades.js", "./workflows.js", "./estoque.js", "./pcs.js", "./maquinas.js", "./modo_ia.js", "./conta_glass.js", "./conta_glass.css", "./vpsatividade.js", "./vpsatividade.css", "./chrome.js", "./ok_chrome.js", "./cartoes-dia.js", "./volta.js", "./espaco.js", "./sobras.js", "./marcar.js", "./foto_alta.js", "./decisoes.js", "./aldeia.js", "./fundo.js", "./batelada.js", "./vivo.js", "./vivo_mais.js", "./vivo_chat.js", "./personagens.js", "./grupo.js", "./arroba.js", "./links.js", "./lapis.js", "./historico.js", "./orq.js", "./contas_ia.js", "./preferencias.js", "./nav_orq.js", "./galeria_sessoes.js", "./andamento.js", "./contas_pc.js", "./limite.js", "./inicio_orq.js", "./orq/hokage-rosto-96.png", "./orq/hokage-rosto-192.png", "./orq/kazekage-96.png", "./orq/kazekage-192.png", "./pvlista.js", "./cards.js", "./paravoce.js", "./entregas.js", "./pedidos.js", "./mosaico.js", "./rodar.js", "./revisoes.js", "./manifest.webmanifest", "./icone-180.png", "./icone-192.png", "./copiloto_agenda.js", "./copiloto_agenda.css", "./tarefas.js", "./tarefas.css", "./foco.js", "./foco.css", "./foco_atualizar.js", "./foco_atualizar.css", "./chat_reserva.js", "./chat_reserva.css", "./caixa_texto.js", "./caixa_texto.css", "./lib/pannellum-2.5.6/pannellum.js", "./lib/pannellum-2.5.6/pannellum.css", "./foco_360.js", "./foco_360.css", "./manda.js", "./manda.css", "./modelo_central.js", "./memoria.js", "./memoria.css", "./kages.js", "./orq/kazekage-rosto-96.png", "./kages_chat.js", "./popup_prazo.js", "./orq/raikage-96.png", "./custos.js", "./custos.css", "./slack.js", "./slack.css", "./lado.js", "./lado.css", "./chat_visto.js", "./chat_visto.css", "./pessoal_chat.js", "./pessoal_anexo.js"];

self.addEventListener("install", e => {
  // "reload": sem o cache HTTP do GitHub Pages (10 min), que podia misturar arquivos de duas versões
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CASCA.map(u => new Request(u, {cache: "reload"})))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// 12/11, o ninja por faixa: as imagens e as animações dele (ninja/*.webp) não mudam sem a casca nova (o CACHE muda e o
// activate apaga a velha): a cópia guardada primeiro, pelo nome, e a rede só na primeira vez de cada uma. Nunca no banco.
// pro-72: o ninja vivo (o ninjavivo.js na casca; as folhas ninja/*-vivo-*.webp e o ninja/ninja-vivo.json pelo nome).
const NINJA = /\/ninja\/[a-z0-9-]+\.(webp|json)$/;
// 04/12: os rostinhos do chat como grupo (rostos/ninja-NN.webp, 37 de ~3,7 KB): fora da casca, só os que aparecem, pelo nome
const ROSTO = /\/rostos\/ninja-\d{2}\.webp$/;
// personagens 08/12: os rostos dos personagens (rostos/naruto/<slug>.webp) e o Naruto Hokage (orq/naruto-hokage-96|192.png)
// também fora da casca e pelo nome: chegam depois da página (a reserva cobre) e o addAll da instalação não falha por eles.
// 17/12 e 18/12: só os 64 da lista (o personagens-lista.json, na ordem do arquivo; os 32 novos com hífen, como o killer-b),
// mais o naruto e o kazekage (as centrais), e nada mais (o test_personagens.cjs confere com o JSON)
const NARUTO = /\/rostos\/naruto\/(?:sasuke|sakura|kakashi|shikamaru|hinata|rock-lee|neji|gaara|itachi|jiraiya|tsunade|minato|choji|ino|tenten|kiba|shino|temari|kankuro|sai|yamato|iruka|konohamaru|boruto|sarada|mitsuki|might-guy|asuma|kurenai|kushina|shisui|himawari|shizune|konan|hashirama|tobirama|hiruzen|anko|obito|haku|killer-b|darui|mei|onoki|kurotsuchi|chiyo|baki|suigetsu|karin|jugo|genma|ebisu|hayate|ibiki|yugito|utakata|roshi|kawaki|moegi|sumire|fu|yashamaru|madara|orochimaru|naruto|kazekage)\.webp$|\/orq\/naruto-hokage-(?:96|192)\.png$/;
async function doNinja(req) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(req, {ignoreSearch: true});
  if (guardada) return guardada;
  const r = await fetch(req);
  if (r.ok && r.type === "basic") await cache.put(req, r.clone()).catch(() => {});
  return r;
}

// A página (navegação): a rede, se responder em até 2,5 s (a versão nova entra logo); senão, a cópia guardada na hora,
// e a rede atualiza a cópia por trás (0.8.9: com rede ruim, o app abria só quando a rede desistia). Os scripts e o
// resto: a rede primeiro (até 8 s) e a cópia só sem rede, para uma página nova não rodar com um script velho. Só
// guarda resposta boa (antes, um 404 ou 5xx podia virar a cópia). O Supabase nunca passa por aqui.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const caminho = new URL(e.request.url).pathname;
  if (NARUTO.test(caminho)) { e.respondWith(doNinja(e.request)); return; }   // personagens 08/12
  if (NINJA.test(caminho) || ROSTO.test(caminho)) { e.respondWith(doNinja(e.request)); return; }   // 04/12: e os rostinhos do grupo
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardada = await cache.match(e.request, {ignoreSearch: true});
    const pedido = e.request.mode === "navigate" ? e.request.url : e.request;   // navigate não aceita init
    const rede = fetch(pedido, {cache: "no-cache"}).then(r => {
      if (r.ok && r.type === "basic") cache.put(e.request, r.clone()).catch(() => {});
      return r;
    });
    e.waitUntil(rede.catch(() => {}));
    if (!guardada) return rede.catch(() => cache.match("./index.html").then(x => x || Response.error()));
    const boa = rede.then(r => r.ok ? r : guardada, () => guardada);
    const espera = e.request.mode === "navigate" ? 2500 : 8000;
    return Promise.race([boa, new Promise(ok => setTimeout(() => ok(guardada), espera))]);
  })());
});

// O aviso de decisões: a tag e o lote que a página abre ("<PC do lote>|<id>", a chave da página; só o id sem o PC).
const tagDecisoes = d => (/^dc:./.test(String(d.tag || "")) ? String(d.tag) : `dc:${d.lote || d.id || ""}`);
const loteDoAviso = d => { const id = String(d.lote || d.id || ""); return id && d.pc ? `${d.pc}|${id}` : id; };
// popup_prazo 21/12 (celular-popup-ok-2112, o agente 0.9.0.48; o Arthur: «Isso aqui deveria aparecer num popup na minha cara
// aqui no celular»): o aviso do que vence. O OK do Chrome e o do Desktop, e o aviso com o "vence" (a decisão e a Ação sua com
// prazo; época em ms), saem para ficar na tela até o toque, tocar de novo com a mesma tag, com som e vibração (o
// requireInteraction, o renotify e o vibrate valem no Android; o iOS ignora quase tudo, mas mostra o banner com o som); todo
// push continua mostrando a notificação (o iOS desassina quem não mostra). O toque abre o popup no item:
// "#prazo=<tipo>|<pc>|<id>" na URL (com o "#okchrome=1" de antes, para a casca velha) e o "prazo" no recado à janela aberta.
const urgenteDoAviso = d => d.tipo === "ok_chrome" || d.tipo === "ok_desktop" || (Number.isFinite(Number(d.vence)) && Number(d.vence) > 0);
const PRAZO_TIPO = {ok_chrome: ["ok_chrome", /^okc:/], ok_desktop: ["ok_desktop", /^okd:/], decisoes: ["decisao", null], para_voce: ["para_voce", /^pv:/]};
function prazoDoAviso(d) {
  const t = PRAZO_TIPO[d.tipo];
  if (!t || !urgenteDoAviso(d)) return "";
  const tag = String(d.tag || ""), id = d.tipo === "decisoes" ? String(d.lote || d.id || "") : t[1].test(tag) ? tag.replace(t[1], "") : String(d.id || "");
  return id ? `${t[0]}|${String(d.pc || "")}|${id}`.slice(0, 300) : "";
}

// Corretor de 12/11 (o corte de tráfego): o aviso também vai à página aberta ({tipo: "mudou"}), que traz já o que ele
// anuncia: a lista do PC da sessão que pergunta, terminou ou parou no limite (antes, ~30 s até a lista seguinte; com 6
// sessões, mais) e o inteiro no de decisões e do Para você. Só quando há aviso: não custa nada parado.
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  const avisar = self.registration.showNotification(d.titulo || "Orquestradora", {
    // v24: um aviso por lote de decisões (com a tag de sempre, um lote apagava o aviso do outro). O agente 0.9.0.14 manda
    // o id do lote ("lote") e a tag "dc:<PC do lote>|<id>", a mesma nos dois PCs (o iPhone troca um aviso pelo outro);
    // sem ela, "dc:<lote>"
    body: d.texto || "", tag: d.tipo === "decisoes" ? tagDecisoes(d) : d.tag || d.sessao || "seaninho", data: d, icon: "icone-192.png",
    // popup_prazo 21/12: o que vence fica na tela até o toque, toca de novo e vibra (a tag nunca é vazia: o renotify pede)
    ...(urgenteDoAviso(d) ? {requireInteraction: true, renotify: true, silent: false, vibrate: [300, 120, 300, 120, 300], timestamp: Date.now()} : {}),
  });
  const contar = self.clients.matchAll({type: "window", includeUncontrolled: true}).then(abertas => {
    for (const c of abertas) c.postMessage({tipo: "mudou", aviso: d.tipo || "", pc: d.pc || "", sessao: d.sessao || ""});
  }).catch(() => {});
  e.waitUntil(Promise.all([avisar, contar]));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {};
  const doPc = d.tipo === "pc" || d.tipo === "seaninho_caiu";   // 0.9.0.7: o Seaninho do PC caiu: o cartão do PC
  const okc = d.tipo === "ok_chrome" || d.tipo === "ok_desktop", prazo = prazoDoAviso(d);   // popup_prazo 21/12: o do Desktop e o item do popup
  const url = d.tipo === "ai_rats" ? "./#airats=1"   // a prévia do post do AI Rats
    : d.tipo === "decisoes" ? `./#decisoes=1${loteDoAviso(d) ? `&lote=${encodeURIComponent(loteDoAviso(d))}` : ""}`   // v24: o lote novo, já aberto
    : d.tipo === "entregas" ? `./#entregas=1${d.entrega ? `&lote=${encodeURIComponent(d.entrega)}` : ""}`   // 13/11: a entrega nova, no detalhe
    : okc ? "./#okchrome=1"   // pro-106: o OK do Seaninho no Chrome: o Início, no card (popup_prazo 21/12: e o do Desktop, no mesmo bloco)
    : d.tipo === "aparelho" ? "./#ajustes=1"   // 0.9.0: aparelho novo na conta: o ⚙ (aprovar ou não)
    : doPc ? `./#pcs=${encodeURIComponent(d.pc || "")}`   // 0.9.0: o PC caiu, voltou ou vai desligar: o cartão dele
    : d.tipo === "para_voce" || d.tipo === "teste" ? "./#pv=1"   // o Para você (0.8.9)
    : `./#sessao=${encodeURIComponent(d.sessao || "")}&pc=${encodeURIComponent(d.pc || "")}`;
  // app aberto: a página recebe o recado e abre a sessão (0.8.9; o navigate só mudava o "#" e a página não via)
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(abertas => {
    for (const c of abertas) {
      c.postMessage({tipo: "abrir", sessao: doPc ? "" : d.sessao || "", pc: d.pc || "", airats: d.tipo === "ai_rats",
                     pv: d.tipo === "para_voce" || d.tipo === "teste", ...(doPc ? {pcs: d.pc || ""} : {}),
                     ...(d.tipo === "aparelho" ? {ajustes: true, sessao: ""} : {}),
                     ...(okc ? {okchrome: true, sessao: ""} : {}),   // pro-106 (popup_prazo 21/12: e o do Desktop)
                     ...(prazo ? {prazo} : {}),   // popup_prazo 21/12: o popup abre nesse item
                     ...(d.tipo === "decisoes" ? {decisoes: true, sessao: "", lote: loteDoAviso(d)} : {}),
                     ...(d.tipo === "entregas" ? {entregas: true, sessao: "", lote: String(d.entrega || "")} : {})});
      return c.focus();
    }
    return self.clients.openWindow(prazo ? `${url}&prazo=${encodeURIComponent(prazo)}` : url);   // popup_prazo 21/12
  }));
});
