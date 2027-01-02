# Onde fica cada coisa

**servidor/sono.py** - as regras, sem banco nem rede: cor, sequência, tempo para pegar no sono, ajuste do ciclo, padrões.
**servidor/avisos.py** - lembretes: quando mandar (`devidos`), envio cifrado, chaves do servidor em `/data/avisos.pem`.
**servidor/copias.py** - cópia diária do banco em `/data/copias` (30 últimas), `--copias` e `--restaurar`.
**servidor/app.py** - contas, ADM, registros (Flask + SQLite em `/data/sleeptarium.db`), `--nova-senha`. Uma tabela `sleeps` para noites e cochilos; horários em minutos desde 1970. `day` é o dia em que a pessoa acordou, no fuso do aparelho.

**servidor/static/js/**
- `app.js` - liga as telas (rotas `#/dormir`, `#/calendario`, `#/padroes`, `#/jarros`, `#/ajustes`, `#/contas`)
- `nucleo.js` - pedidos ao servidor, preferências, temas, molas, folhas (painéis), vistas dentro de uma aba (`segmento`), avisos, ícones
- `estado.js` - o que foi registrado e a fila sem internet
- `sono.js` - a mesma conta de `sono.py` no aparelho, horas e frases
- `dormir.js` - aba Dormir, tela de quem está deitado, folhas de acordar, noite esquecida e cochilo
- `habitos.js` - "Como foi o dia?": a linha, o painel e a marca guardada no aparelho até deitar
- `lembretes.js` - permissão e inscrição do aparelho nos avisos
- `jarros.js` - aba Jarros: o atual, os completos, e o compêndio (40 plantas e 3 raridades); favoritos
- `imagem.js` - transforma desenho em PNG, guarda ou compartilha; folha "Imagem do jarro" (fundo, formato, texto)
- `fundos.js` - os oito cenários (serra, noite, poente, janela, mata, nuvens, estampa, liso) e os três formatos
- `resumo.js` - resumo do mês, imagem do terrário e diário de sonhos
- `calendario.js` - mês que desliza e a folha de um dia
- `padroes.js` - duas vistas: Achados (vira lista de títulos se não couber) e Histórico (gráficos do tamanho do espaço)
- `plantas.js` - o desenho, o nome e a frase das 40 espécies
- `arranjo.js` - que planta nasce em cada noite boa e onde fica (sorteio repetível com regra)
- `solo.js` - a base do jarro: gramado, pedras, terra, raízes e areia
- `jardim.js` / `caras.js` - terrário, raridades e as cinco carinhas
- `ajustes.js` - entrar, ajustes, contas

**servidor/static/css/** - `base.css` (temas, vidro, botões, folhas), `telas.css`
**servidor/static/sw.js** - abre sem internet; o servidor troca `__VERSAO__` pela marca dos arquivos
**testes/** - `test_regras.py`, `test_servidor.py`, `test_tela.py` (navegador), `apoio.py` (relógio de mentira)
**instalacao/** - `instalar.sh` (roda na VM), `fixar_versao.py` (fixa commit e sha256), `make_block.py` (gera `sleeptarium-bloco.txt`), `tests/`

Publicar versão: commit do código, `python instalacao/fixar_versao.py`, `python instalacao/make_block.py`, testes do instalador, commit e push.
