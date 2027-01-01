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
