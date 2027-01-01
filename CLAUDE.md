# Sleeptarium - regras (leia antes de mexer)

1. **Tudo que for visual segue o `APPLE.md`** (vidro só no que flutua, molas interrompíveis, resposta no toque, letra do sistema, reduzir movimento/transparência). Releia antes de mudar tela, botão, animação ou tema.
2. **Desenho:** terrário e carinhas seguem o mesmo padrão (formas chapadas, sem contorno, três tons, luz de cima), em `jardim.js` e `caras.js`. Plantas (decisão do Igor, 01/01/2027): noite boa planta uma, noite vermelha tira a última; amarela, verde de 1 a 3 ciclos e dia sem registro não mexem. Vaga-lumes = sequência.
3. **Noite registrada não muda** (decisão do Igor): nada de rota ou botão para editar ou apagar. Só se preenche dia que ficou sem registro, até 7 dias atrás.
4. **A cor segue o horário mostrado ao deitar.** Uma margem só, de 30 min: verde = ciclo escolhido, amarelo = ciclo vizinho, vermelho = o resto. A regra existe em `servidor/sono.py` e em `static/js/sono.js`; mudou uma, mude a outra (`testes/test_regras.py` compara).
5. **Saúde:** nunca recomendar deitar mais cedo a quem demora a dormir; orientar a deitar só com sono. Nada de diagnóstico. Padrão só aparece com noites suficientes e diferença clara.
6. **Privacidade:** o ADM cria contas e nunca vê o sono dos outros. Não criar rota que permita isso. O repositório é **público**: nada de senha, chave ou banco.
7. **Funciona sem internet:** deitar e acordar vão para a fila do aparelho (`estado.js`). Arquivo novo em `static/` entra na lista `ARQ` do `sw.js`.
8. Responder ao Igor em português. Na VM: UM bloco colável, testado, com desfazer (skill `bloco-colavel-vm`). Serviço só pelo Tailscale (100.80.17.50).
9. Antes de publicar: `python testes/test_regras.py`, `test_servidor.py`, `test_tela.py` e `python instalacao/tests/test_instalar.py`. Atualize `DIARIO-DE-TRABALHO.md`.
