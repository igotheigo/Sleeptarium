# Sleeptarium

Assistente de sono para servidor próprio. Você escolhe de 1 a 5 ciclos, toca em **Deitei** e, de manhã, em **Acordei agora** com uma carinha de como acordou. Cada noite boa planta uma muda no seu terrário, e cada noite vermelha leva uma embora.

- **Ciclos:** 1:30 cada, mais o tempo para pegar no sono. O app mostra a hora de acordar e o fim de cada ciclo.
- **Que horas deitar:** diga a hora de acordar e veja a de deitar para cada quantidade de ciclos.
- **Acordou no meio da noite?** Um toque reconta os ciclos dali, e a cor segue o horário novo.
- **Lembretes:** hora de deitar e "esqueci de marcar", no app instalado pelo Chrome. Não são despertador. A VM precisa de internet para mandar.
- **Calendário:** verde se acordou no fim do ciclo escolhido (30 min para mais ou para menos), amarelo no fim do ciclo vizinho, vermelho no resto.
- **Sequência:** noites verdes seguidas de 4 ou 5 ciclos.
- **Terrário:** são 40 plantas, 33 brasileiras e 7 inventadas. Cada noite boa sorteia uma, no máximo 3 iguais por jarro. O jarro tem uma paisagem própria; com 28, fica guardado e começa outro. Com 7, 14 e 30 noites seguidas chega uma raridade, que fica para sempre.
- **Jarros:** todos os seus jarros e o compêndio, que se completa conforme as plantas nascem. Jarro completo pode virar favorito e imagem, com oito fundos e em três formatos (retrato, quadrado e papel de parede).
- **Como foi o dia?** Tela, café, comida pesada, álcool, treino e estresse, marcados num painel. Com noites suficientes, o app mostra o que atrapalha o seu sono.
- **Resumo do mês:** média de sono, melhor noite, o que mais atrapalhou e uma imagem do terrário para guardar.
- **Diário de sonhos:** anotação opcional ao acordar, que só a pessoa vê no app.
- **Padrões:** tela antes de deitar, hora de deitar, regularidade, fim de ciclo. Só mostra o que tem noites suficientes e diferença clara. Sugere outro tamanho de ciclo se o seu parecer diferente.
- **Esqueceu de marcar?** Escolha o horário em que acordou, ou preencha um dia sem registro (até 7 dias). O que já foi registrado não muda.
- **Sem internet:** abre, registra e envia quando a conexão volta.
- **Contas:** o administrador cria as contas e não vê o sono de ninguém.

Não é aparelho médico e não diagnostica nada.

## Instalar na VM

Cole `instalacao/sleeptarium-bloco.txt` no terminal. Ele baixa esta versão, confere os arquivos, sobe o container só no IP do Tailscale e liga o https. O primeiro acesso cria a conta de administrador.

Esqueceu a senha: `docker exec sleeptarium python app.py --nova-senha USUARIO`

Backup: o serviço copia o banco todo dia para `/root/sleeptarium/data/copias` e guarda as últimas 30. Isso protege de banco estragado, não de perder o disco da VM; para isso, leve a pasta `data` para outro lugar.

    docker exec sleeptarium python app.py --copias                  # lista
    docker exec sleeptarium python app.py --restaurar 2027-01-31    # volta para aquele dia; o banco de agora fica guardado

## Rodar no computador

    pip install -r servidor/requirements.txt
    SL_DATA=./dados python servidor/app.py     # http://localhost:8090
