# Diário de trabalho

## 01/01/2027 - versão 1
Pedido do Igor: assistente de sono em ciclos, com carinhas, calendário colorido, sequência, usuários com ADM, visual do APPLE.md em tema de terrário.

**Decisões dele:** margem de 30 min; amarelo ao acordar no fim de outro ciclo; sequência só com verdes de 4 ou 5 ciclos; ciclo começa em 1:30 e o app sugere ajuste; só site instalável, sem alarme; um hábito (tela na última hora); pergunta "rápido ou demorei" que pode pular e só ajusta as noites seguintes; cochilo à parte; sequência quebrada não mata o jardim; carinhas desenhadas; só se corrige noite esquecida, nunca a registrada; ADM não vê o sono dos outros.

**A regra do amarelo** (ele pediu para eu escolher a melhor): a margem menor, de 15 min, foi descartada. Ficou uma margem só, de 30 min, e o amarelo vale só para o ciclo vizinho da meta. Com isso sobra vermelho suficiente (meio de ciclo, ou dois ciclos ou mais de distância) e a regra cabe numa frase.

**Ajuste do ciclo:** procura, de 80 a 110 min, o tamanho que melhor explica as carinhas, descontada a duração do sono. Medido com pessoas inventadas: sem relação nenhuma, sugere à toa em uns 2 a 5% das vezes; com ciclo de 1:45 bem marcado e 60 noites, sugere em cerca de 70% dos casos, quase sempre o tamanho certo. Se o ciclo da pessoa varia muito de uma noite para a outra, quase nunca sugere nada.

**Achados nos testes:** desfazer o "Ainda não vou dormir" perdia a marca de tela; o terrário da tela escura ficava na página depois de fechar.

**NÃO verificado em aparelho real:** Moto G56 (instalar pelo Chrome, seletor de hora, vibração), Hermit, a VM de verdade e o `docker build` (aqui não há Docker; o serviço rodou com o mesmo gunicorn do container, e o instalador foi testado com comandos de mentira: 43 cenários e 30 estragos de propósito, todos pegos).

**Ideias para depois:** "que horas deitar para acordar às 6:30", cartão no Homer, aviso de hora de dormir, outros hábitos (café, comida).

## 01/01/2027 - versão 1.1: plantas também se perdem
Pedido do Igor: as plantas devem sumir uma por uma, na mesma frequência em que são ganhas (antes, nunca sumiam).

**Regra:** como um semáforo. Noite boa (verde com 4 ou 5 ciclos) planta uma; noite vermelha leva embora a última que nasceu; amarela, verde de 1 a 3 ciclos e dia sem registro não dão nem tiram. O amarelo e o dia sem registro neutros foram escolha minha; ele ainda não comentou. Cabem 28; cheio, noite boa não acumula crédito. O total de noites boas e o recorde, no calendário, não diminuem.

Tudo é calculado a partir das noites guardadas (`plantas()` em `jardim.js`): mudar a regra não exige mexer no banco e vale para o histórico inteiro.

**Achado:** com o garrafão cheio, o app dizia que nasceu uma muda sem ter nascido. Corrigido.

## 01/01/2027 - versão 1.2: que horas deitar, recontagem e lembretes
Pedido do Igor: fazer primeiro estas três ideias; as outras ficam para depois (raridades, estante, visitas, hábitos, resumo do mês, diário de sonhos).

- **Que horas deitar:** folha na aba Dormir. Conta ao contrário, já com o tempo para pegar no sono. Dá para escolher a meta e ligar um lembrete diário 30 min antes.
- **Acordei, mas vou voltar a dormir:** o sono até ali vale pelos ciclos inteiros mais próximos (sempre sobra pelo menos um) e o resto recomeça. Deitou 23:00, meta 5, tocou às 3:20: contam 3, faltam 2, novo ideal 6:35. Some quando já está na faixa verde. Dá para desfazer. Noite interrompida não entra no ajuste do tamanho do ciclo.
- **Lembretes (Web Push):** hora de deitar (todo dia, se ainda não deitou) e "esqueci de marcar" (sem som, 1 h depois da hora de acordar, ou ao meio-dia se não houver noite). Um aviso por vez, sem repetir. Botão de aviso de teste nos ajustes.
- **Banco:** colunas novas entram sozinhas; testado com um banco da versão 1, com noite em andamento. A versão 1 ainda grava nele.

**Achados nos testes:** a biblioteca de avisos recusa assinatura com endereço de site, só aceita e-mail (usado o noreply do GitHub do Igor); o aviso cobria os botões da tela escura; o navegador simplificado do teste não mostra avisos.

**NÃO verificado:** aviso chegando de verdade pelo serviço do Google (daqui não há acesso a ele; cifra, assinatura e exibição foram testadas em separado), no Moto e no Hermit.

## 01/01/2027 - versão 1.3: raridades e estante
Pedido do Igor: fazer as ideias 1 e 2 da lista; a 3 (visitas) foi para a gaveta (`sleeptarium/GAVETA.md`, no projeto).

- **Raridades:** caracol (7 noites seguidas), sapinho pingo-de-ouro (14) e flor-da-lua (30). Chegam na primeira vez e ficam para sempre, mesmo se a sequência quebrar. "Ficar para sempre" foi sugestão minha, ele não respondeu. Passam de um garrafão para o outro.
- **Estante:** com 28 plantas o garrafão é guardado e começa outro. Noite vermelha só tira planta do atual. Os guardados não têm vaga-lumes nem perdem a cor.
- Nada disso é gravado: sai do histórico de noites, então vale também para as noites antigas. Só telas, sem mudança no servidor nem no banco.

**NÃO verificado:** fluidez da troca de garrafão no Moto.

## 01/01/2027 - versão 1.4: resumo do mês, sonhos e cópia de segurança
Pedido do Igor: ideias 2, 3 e 5 da lista. Ele já pediu a próxima etapa: 40 plantas procedurais e plantas das estações (plano em `sleeptarium/PLANO-PLANTAS.md`, no projeto).

- **Resumo do mês:** pelo calendário, a partir de 3 noites; nos primeiros 7 dias do mês a aba Dormir avisa que o do mês passado está pronto. Só aponta o que atrapalhou se a diferença for clara. Se um garrafão foi completado no mês, é ele que aparece. A imagem é montada no aparelho.
- **Diário de sonhos:** botão recolhido na folha de acordar, até 500 letras, funciona sem internet, não muda depois de salvo.
- **Cópia de segurança:** uma por dia, conferida, 30 guardadas; também antes de uma versão nova mexer no banco. O ADM vê se está em dia, sem acesso ao conteúdo. Conta apagada ainda fica nas cópias por 30 dias, e o app avisa.

**Achado nos testes:** sonho anotado no segundo sono do mesmo dia não aparecia na folha do dia nem na contagem. Corrigido.

**NÃO verificado:** compartilhar a imagem no Moto; se o Kopia da VM já leva `/root/sleeptarium`.

## 01/01/2027 - versão 1.5: 40 plantas, jarros procedurais e compêndio
Decisões do Igor: estações na gaveta; plantas brasileiras com inventadas; aba nova "Jarros" ao lado de Padrões, com o compêndio dentro.

- **40 espécies** (`plantas.js`): 7 altas, 11 folhagens, 9 flores, 9 baixas, 4 rasteiras; 7 inventadas.
- **Regra** (`arranjo.js`): baralho de 28 com cota por grupo, as 12 de fora abrem o jarro seguinte (nascem nas 13 primeiras noites boas dele); seis paisagens, sem repetir em seguida; cada muda prova 30 lugares e fica no de melhor nota. Semente = conta + número do jarro. O jarro inteiro é decidido antes, então planta nova não mexe nas outras.
- **Aba Jarros:** o atual e os completos; compêndio com as 40 (sombra para quem ainda não nasceu) e as raridades. Planta que foi embora continua no compêndio. A estante e o botão dela na aba Dormir saíram. O ícone de Dormir virou uma lua, e o jarro passou para a aba nova.
- Ao salvar uma noite boa, aparece qual planta nasceu. A folha do dia também diz.
- Jarros que já existiam mudam de aparência uma vez, nesta versão. Nada no banco nem no servidor mudou.

**Medido:** 1.600 jarros no teste (3.000 na bancada): nenhuma repetição, 12 novas em cada seguinte, nenhum lado com mais de 70% do verde, nada acima do vidro.
**Achado:** a tela de quem está deitado se refazia inteira a cada 5 s, porque os ids do desenho mudavam. Corrigido, com teste.
**Para saber:** preencher como vermelha uma noite esquecida pode tirar do compêndio a última planta, porque tudo é recalculado do histórico.

**NÃO verificado:** fluidez no Moto.

## 01/01/2027 - versão 1.6: sorteio livre das plantas
Pedido do Igor: algumas plantas aparecem mais de uma vez, no máximo 3 da mesma espécie por jarro, nunca uma em seguida da outra, e qualquer planta pode sair, ao acaso.

- **Saiu** o baralho da 1.5 (28 sem repetir, cota por grupo, as 12 de fora no jarro seguinte).
- **Agora** cada noite boa sorteia a planta na hora, entre as 40, com a mesma chance. "Em seguida" foi lido dos dois jeitos: nem em duas noites boas seguidas, nem lado a lado no jarro (há sempre outra do mesmo porte entre duas iguais).
- Depois de uma noite vermelha, a próxima noite boa traz outra planta; na 1.5 voltaria a mesma.
- As regras de lugar e as paisagens continuam. Planta de pé não muda de lugar quando outra nasce ou vai embora.

**Medido em 6.000 jarros:** 14 a 26 espécies por jarro, em geral 21; completar o compêndio leva perto de 156 noites boas (de 116 a 229 em 8 de cada 10 pessoas). Na 1.5 eram 41. Os 20 jarros mais extremos de 2.700 (11 árvores, ou nenhuma) foram olhados e continuam bonitos, por isso não há limite por grupo.

**NÃO verificado:** fluidez no Moto.

## 01/01/2027 - versão 1.7: atalhos com cara de botão e vibração
Retorno do Igor com o app já no Moto: "Que horas deitar", "Cochilo" e "Esqueci de registrar" não pareciam clicáveis; e pediu vibração média em cada botão.

- Os três atalhos viraram cartões com ícone. "Ainda não vou dormir", na tela escura, tinha o mesmo defeito e ganhou contorno.
- **Vibração:** 30 ms em todo botão, link e chave, num lugar só (`nucleo.js`). Vibra ao soltar o toque, e não ao encostar, para não tremer quando a pessoa rola a tela. O navegador só deixa escolher a duração, não a força. iPhone não vibra por site.

**Confirmado por ele:** o serviço está no ar na VM e abre no Moto (tela da aba Dormir, com a aba Jarros).
**NÃO verificado:** se 30 ms é "média" no Moto.

## 01/01/2027 - versão 1.8: como foi o dia
Pedido do Igor: registrar mais hábitos, sem ocupar espaço no menu. Ele aprovou a proposta de uma linha só com painel, e estes seis: tela, café ou energético, comida pesada, álcool, treino e dia estressante.

- **Uma linha** na aba Dormir, no lugar da chave da tela e com a mesma altura. O toque abre o painel; cada marca já fica guardada. "Nada disso hoje" marca e fecha.
- A marca do dia fica só no aparelho até deitar e vence 18 horas depois do último toque. Não passa de um celular para outro. "Ainda não vou dormir" devolve a marca para a linha.
- **De manhã** a mesma linha vem recolhida na folha "Bom dia", para completar antes de salvar. Na noite esquecida também, já com a marca da véspera, se houver.
- **Banco:** coluna `habits`, nula quando a pessoa não informou. `screen` continua preenchida, então a versão anterior ainda funciona se for preciso voltar. As noites antigas só contam para a tela.
- **Padrões:** um achado por hábito, na nota ao acordar e na demora para dormir. Com seis comparações ao mesmo tempo, o rigor antigo acusaria algum hábito à toa em cerca de 40% das pessoas (simulado com 21 e 40 noites). Com o novo, de 4 a 7%. O preço: um efeito de 1 ponto na nota aparece em 60% dos casos com 40 noites, e em 95% com 90.

**NÃO verificado:** uso no Moto.

## 01/01/2027 - versão 1.9: base nova do jarro
Pedido do Igor: refazer a terra, as pedras e a grama do terrário, mais bonitas, sem quebrar as plantas prontas.

- **`solo.js`**: gramado de musgo com volume, manchas de sol e tufos de capim; beirada caindo sobre a terra; terra com torrões, pedrinhas e raízes; faixa de areia; pedras do fundo encaixadas sem se encostar; três pedras de enfeite com musgo em cima, longe do caracol e do sapinho.
- A linha do chão (`chao()` em `arranjo.js`) não mudou, então nenhuma planta saiu do lugar. Um teste trava os valores dela.
- A base é igual em todos os jarros, inclusive nos completos, e é montada uma vez só. Redesenhar a aba Dormir foi de 91 para 100 ms num aparelho seis vezes mais lento que o do teste.
- O gramado perde o viço junto com as plantas, como antes.

**NÃO verificado:** fluidez no Moto.

## 01/01/2027 - versão 1.10: jarros favoritos e imagem do jarro
Pedido do Igor: marcar terrários finalizados como favoritos e exportar a imagem deles com fundos legais.

- **Favoritos:** estrela na folha do jarro completo e na prateleira; com ao menos um, aparece o filtro "Só favoritos". Fica guardado na conta (`prefs.favorites`), pelo número do jarro, que não muda. Funciona sem internet, como as outras preferências.
- **Imagem:** "Criar imagem" na mesma folha. Oito fundos desenhados por código (serra, noite, poente, janela, mata, nuvens, estampa, liso) e três formatos: retrato 1080x1350, quadrado 1080x1080 e papel de parede 1080x2400. O número e as datas podem ser desligados. "Guardar" baixa o PNG; "Compartilhar" aparece no celular.
- O vidro segue o fundo (dia ou noite), e não o tema do app.
- **Defeito antigo corrigido:** no computador, "Guardar imagem do terrário" (resumo do mês, desde a 1.4) dizia que tinha guardado, mas não baixava nada. O link era criado dentro de um `<template>`, onde o clique não vale. O teste agora espera o arquivo chegar.
- Montar o papel de parede leva até 0,7 s num aparelho seis vezes mais lento que o do teste.

**NÃO verificado:** guardar e compartilhar no Moto.

## 02/01/2027 - versão 1.11: Dormir, Calendário e Padrões sem rolagem
Pedido do Igor: essas três telas não podem ter rolagem.

- **Dormir:** o jarro ocupa o espaço que sobra, e cresce ou encolhe com a tela e com os avisos.
- **Calendário:** a grade do mês se estica ou aperta, seja mês de 4, 5 ou 6 semanas. A legenda virou uma linha, e "Resumo" e "Diário de sonhos" viraram dois botões lado a lado.
- **Padrões:** com 7 noites ou mais, duas vistas, Achados e Histórico, como em Jarros. O gráfico é desenhado do tamanho do espaço. Se os achados não couberem com o texto, ficam só os títulos, e o toque abre o texto. O aviso de sugestão de ciclo sempre abre em Achados.
- **Medido sem rolar:** 412x871 (o Moto dele, tirado da foto que ele mandou), 412x820, 412x780, 360x700 e 1280x800, inclusive com nove achados mais a sugestão de ciclo em 412x871. Em 360x640, com a tela cheia, ou com o celular deitado, ainda rola: melhor que cortar conteúdo.
- Jarros continua rolando, porque o compêndio tem 40 plantas.

**NÃO verificado:** no Moto dele, e com a letra do Android aumentada.
