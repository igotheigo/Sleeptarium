# shellcheck shell=bash
# Sleeptarium - instalacao na VM. Roda dentro do bloco colavel (bash <<'INSTALAR').
REV=ec6567ae7fccc2671642acdda08fdd4d60344684
REPO=igotheigo/Sleeptarium
IP=${SL_IP:-100.80.17.50}
BASE=${SL_BASE:-/root/sleeptarium}
PORTAS=${SL_PORTAS:-"8840 8841 8842 8843"}
NOME=sleeptarium

STAMP=$(date +%Y%m%d-%H%M%S)
echo "== Sleeptarium: instalacao =="
for C in docker curl tailscale tar sha256sum; do
  if command -v "$C" >/dev/null 2>&1; then :; else echo "ERRO: $C nao encontrado nesta maquina. Nada foi alterado."; exit 1; fi
done
if docker compose version >/dev/null 2>&1 < /dev/null; then DC="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then DC="docker-compose"
else echo "ERRO: docker compose nao encontrado. Nada foi alterado."; exit 1; fi
if tailscale serve --help 2>&1 < /dev/null | grep -q -- '--bg'; then :; else
  echo "ERRO: este Tailscale e antigo (sem 'tailscale serve --bg'). Atualize o Tailscale e rode de novo. Nada foi alterado."; exit 1; fi
TS=$(tailscale status --json 2>/dev/null < /dev/null | awk '/"Self"/{s=1} s && /"DNSName"/{print; exit}' | sed -e 's/.*"DNSName": *"//' -e 's/[".,]*$//')
if echo "$TS" | grep -Eq '^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$'; then :; else
  echo "ERRO: nao achei o nome desta maquina no Tailscale (MagicDNS ligado?). Veio: '$TS'. Nada foi alterado."; exit 1; fi
LIVRE=$(df -Pk "$(dirname "$BASE")" 2>/dev/null | awk 'NR==2{print int($4/1048576)}')
if [ "${LIVRE:-0}" -ge 2 ]; then :; else echo "ERRO: so ha ${LIVRE:-0} GB livres no disco (preciso de 2). Nada foi alterado."; exit 1; fi

TMP=$(mktemp -d)
if [ -d "$TMP" ]; then :; else echo "ERRO: nao consegui criar a pasta temporaria. Nada foi alterado."; exit 1; fi
trap 'rm -rf "$TMP"' EXIT
tailscale serve status > "$TMP/antes.txt" 2>&1 < /dev/null
ocupada() { ss -ltnH 2>/dev/null | awk '{print $4}' | grep -Eq "[:.]$1\$"; }
RUNNING=$(docker ps -q -f "name=^$NOME\$" < /dev/null)
PORT=""
if [ -f "$BASE/app/docker-compose.yml" ]; then PORT=$(sed -n "s/^ *- \"$IP:\([0-9]*\):8090\".*/\1/p" "$BASE/app/docker-compose.yml" | head -1); fi
if [ -z "$PORT" ]; then
  for P in $PORTAS; do   # a http so serve se a https dela (2 na frente) tambem estiver livre
    if ocupada "$P" || ocupada "2$P" || grep -q "ts\.net:2$P\b" "$TMP/antes.txt"; then continue; fi
    PORT=$P; break
  done
  if [ -z "$PORT" ]; then echo "ERRO: as portas $PORTAS estao todas em uso. Nada foi alterado."; exit 1; fi
elif [ -z "$RUNNING" ] && ocupada "$PORT"; then
  echo "ERRO: a porta $PORT, do Sleeptarium, esta em uso por outro servico. Nada foi alterado."; exit 1
fi

echo "-- 1/4 baixando o codigo (versao ${REV:0:7}) do GitHub"
if curl -fsSL --max-time 180 -o "$TMP/src.tgz" "https://codeload.github.com/$REPO/tar.gz/$REV" < /dev/null; then :; else
  echo "ERRO: nao consegui baixar do GitHub. Nada foi alterado."; exit 1; fi
mkdir -p "$TMP/src"
tar -xzf "$TMP/src.tgz" -C "$TMP/src" --strip-components=2 --wildcards '*/servidor/*' 2>/dev/null
cat > "$TMP/manifest" <<'MANIFESTO'
943cc648b9ea8a773bd1308c73bf05ae42b2250431e1fd50b526dbc79b21eb0e  Dockerfile
7ef35f10494d54a0adc26c5b8b4fe3f2fdc7f638981aa9c69719bf27ed348c23  app.py
5621e94eb6cba4a57774d584eac35b8f80c3c30c2ef4368180732a8ac82c0c45  avisos.py
49d4dae2a6233d2ff918876941793c2253d889a89c2d0b66fc8bb8f05c17f35a  requirements.txt
6ea0a73c85dd5392bf22529fbbba4c63a14fe80419dab1cdcf809e58007f5fc1  sono.py
9b8f85e4491c8633cb1d3ceaaed5af6a235e0a6804a8e62db3e72404cb8cce2e  static/css/base.css
d0c45b9541f0947614deea6dd5388dcc71c0ce9c305e455c1a8bbac5c00835b7  static/css/telas.css
cf237adc28443909f5d438e570504b71a00dbe7b21c8954c337cbd4c941b132b  static/icones/apple-180.png
fe660b113dea84f652ca4a7a941913a58f3376aca6ebc24346a19d6e04e2ccfc  static/icones/icone-192.png
fc54ee68b326439242fdb50d805bfe8eee23212e73f69f1627f0b274fa55c1dc  static/icones/icone-512.png
9974231e552b00b42608c05199490f2fd830acbd4ada34ade6906eb6460bc4ea  static/icones/icone-mascara-512.png
d28851c402584e30c803ae7ad3619a2ce6f2d3ebea6f91bdb1cdc1a31bf0bd8f  static/icones/icone.svg
0ad9286d67b1e3be95d3ee5cc16687a53f08b758fffec6953c53921ea71d26bc  static/icones/selo-96.png
969ee9b7effbd35cbd6e0cceeab8331acc9572729c40fcca854dc9f88d85ba24  static/index.html
5fee4c1d3ec14baf0089c9631529b766190892a6a3895e2e2a3587d9302bcd74  static/js/ajustes.js
3c11b4d9f7d4b456b6eba9c255153db4d0eff974313147e8e169db2981310461  static/js/app.js
8fcf611c772dab9b31454f77020ebb85dafdc23f886731d65cfb3b53250406b5  static/js/calendario.js
4012cb0fbff273ef7b753df3cc906380396b34a97964e304af13e40dd16fbf80  static/js/caras.js
ff1875cebf1c3a21e59d1a3f53e85326ddbeb532d1cccd2324fb5feab456a56d  static/js/dormir.js
787956b4a20b0df20e2c1441c411d71a246889ed7f454b483a0e458fe39136aa  static/js/estado.js
723d02696c15b75d7ba98b3750a7d32092d043d0906677fe13ad9212b21a5cb9  static/js/estante.js
127c46d075515ca0cfc0942818f22eb0a71b8233a22f819d5461f20e70aff0c1  static/js/jardim.js
d744204216288b035da1d3e3d333f868be90a822d8467e439111011a7dd62605  static/js/lembretes.js
f6b6d979fe7b90f7dbdd4b1092b35b8877b48c4fc46109b18e18996748682ff6  static/js/nucleo.js
7855f343988238ab984336b6340ed996a48836489e52eb0ee2f1201765f89f97  static/js/padroes.js
3a81e3e3900ec8e4a2f21084698414b59216faa395b4e7a6e8ac5bc5cdbc8a28  static/js/sono.js
e50a6cfc46d3fb8bdb98b9766e09ae43de771f355af3c6f96dd757180f12fb6f  static/manifest.webmanifest
48b708b41f34fd1cb35155ee877eb3c8f28da0d9376e17f9e9d8b91991afec42  static/sw.js
MANIFESTO
if (cd "$TMP/src" && sha256sum --quiet -c "$TMP/manifest" > "$TMP/chk" 2>&1); then :; else
  echo "ERRO: arquivos baixados nao conferem:"; head -5 "$TMP/chk"; echo "Nada foi alterado."; exit 1; fi
N=$(find "$TMP/src" -type f | wc -l); M=$(grep -c . "$TMP/manifest")
if [ "$N" -eq "$M" ]; then :; else echo "ERRO: esperava $M arquivos, vieram $N. Nada foi alterado."; exit 1; fi
echo "   $N arquivos conferidos (sha256)"
cat > "$TMP/src/docker-compose.yml" <<COMPOSE
# Sleeptarium - gerado pelo instalador. Porta so no IP do Tailscale.
services:
  $NOME:
    build: .
    image: $NOME:local
    container_name: $NOME
    restart: unless-stopped
    network_mode: bridge   # usa a rede padrao: a VM nao tem mais faixas livres para redes novas
    ports:
      - "$IP:$PORT:8090"
    volumes:
      - $BASE/data:/data   # contas e noites
COMPOSE
health() { curl -fsS --max-time 4 "http://$IP:$PORT/healthz" 2>/dev/null < /dev/null | grep -q sleeptarium; }

NOVO=0; FRESH=0; BK=""
if [ -n "$RUNNING" ] && diff -rq "$TMP/src" "$BASE/app" > /dev/null 2>&1 && health; then
  echo "-- 2/4 e 3/4: o servico ja esta nesta versao e respondendo"
else
  NOVO=1
  echo "-- 2/4 gravando em $BASE"
  if [ -d "$BASE" ]; then :; else FRESH=1; fi
  desfazer() {
    echo "Desfazendo..."
    if [ -d "$BASE/app" ]; then (cd "$BASE/app" && $DC -p sleeptarium down < /dev/null > /dev/null 2>&1); fi
    rm -rf "$BASE/app"
    if [ -n "$BK" ]; then mv "$BK" "$BASE/app"; fi
    if [ "$FRESH" = 1 ]; then rm -rf "$BASE"; echo "Deixei a VM como estava (nada do Sleeptarium ficou)."
    else
      if [ -n "$BK" ] && [ -n "$RUNNING" ]; then (cd "$BASE/app" && $DC -p sleeptarium up -d --build < /dev/null > /dev/null 2>&1); fi
      echo "Deixei a versao anterior como estava. As contas e as noites nao foram tocadas."
    fi
  }
  if [ -d "$BASE/app" ]; then BK="$BASE/app.bak-$STAMP"; mv "$BASE/app" "$BK"; fi
  mkdir -p "$BASE/data"
  if cp -r "$TMP/src" "$BASE/app" && diff -rq "$TMP/src" "$BASE/app" > /dev/null 2>&1; then :; else
    echo "ERRO: falha ao gravar arquivos."; desfazer; exit 1; fi
  echo "-- 3/4 montando e subindo o container (a primeira vez demora alguns minutos)"
  if (cd "$BASE/app" && $DC -p sleeptarium up -d --build < /dev/null > "$TMP/up.log" 2>&1); then :; else
    echo "ERRO: o docker compose falhou:"; tail -8 "$TMP/up.log"; desfazer; exit 1; fi
  OK=0
  for i in $(seq 1 45); do if health; then OK=1; break; fi; sleep 2; done
  if [ "$OK" = 1 ]; then :; else
    echo "ERRO: o servico nao respondeu em http://$IP:$PORT"; docker logs --tail 8 $NOME < /dev/null 2>&1; desfazer; exit 1; fi
fi

echo "-- 4/4 endereco https pelo Tailscale (precisa dele para instalar como app)"
ok_https() { curl -fsS --max-time 15 --resolve "$TS:$1:$IP" "https://$TS:$1/healthz" 2>/dev/null < /dev/null | grep -q sleeptarium; }
S=""; HOK=0; LIGOU=0; MOTIVO=""
JA=$(awk -v alvo="http://$IP:$PORT" '/^https:\/\//{u=$1} $NF==alvo{print u; exit}' "$TMP/antes.txt")
if [ -n "$JA" ]; then
  S=$(echo "$JA" | sed -n 's#^https://[^:/]*:\([0-9]*\).*#\1#p'); if [ -z "$S" ]; then S=443; fi
  for i in 1 2 3 4 5 6; do if ok_https "$S"; then HOK=1; break; fi; sleep 5; done
  if [ "$HOK" = 1 ]; then :; else MOTIVO="ja existe https://$TS:$S para este servico, mas ele nao respondeu"; fi
else
  S="2$PORT"   # regra da VM: porta https = 2 na frente da porta http
  if ocupada "$S" || grep -q "ts\.net:$S\b" "$TMP/antes.txt"; then S=""; fi
  if [ -z "$S" ]; then MOTIVO="a porta 2$PORT ja esta em uso"
  else
    cp "$TMP/antes.txt" "$BASE/tailscale-serve.bak-$STAMP.txt"
    if timeout 40 tailscale serve --bg --https="$S" "http://$IP:$PORT" < /dev/null > "$TMP/serve.log" 2>&1; then
      LIGOU=1
      for i in $(seq 1 12); do if ok_https "$S"; then HOK=1; break; fi; sleep 5; done
      if [ "$HOK" = 1 ]; then :; else MOTIVO="https://$TS:$S nao respondeu"; fi
    else MOTIVO="o Tailscale recusou: $(head -4 "$TMP/serve.log" | tr '\n' ' ')"; fi
    if [ "$HOK" = 1 ]; then :; else tailscale serve --https="$S" off < /dev/null > /dev/null 2>&1; LIGOU=0; fi
    tailscale serve status > "$TMP/depois.txt" 2>&1 < /dev/null
    if grep -q '^https://' "$TMP/antes.txt"; then
      FORA=$(diff "$TMP/antes.txt" "$TMP/depois.txt" | grep '^<' | grep -v '^< *$' | head -3)
      if [ -n "$FORA" ]; then echo "ATENCAO: algo que ja existia no 'tailscale serve' mudou:"; echo "$FORA"; fi
    fi
  fi
fi

echo
if [ "$HOK" = 1 ]; then
  if [ "$NOVO" = 0 ] && [ "$LIGOU" = 0 ]; then echo "Nada a fazer: o Sleeptarium ja esta nesta versao em https://$TS:$S"; exit 0; fi
  echo "PRONTO: Sleeptarium no ar em https://$TS:$S"
  echo "Conferido: codigo do GitHub (sha256), servico respondendo e https com o certificado do Tailscale."
  if [ "$FRESH" = 1 ]; then
    echo "Abra esse endereco: o PRIMEIRO acesso cria a sua conta de administrador."
    echo "No celular: abra no Chrome, menu de tres pontos, Instalar app."
  fi
else
  echo "ATENCAO: o servico subiu em http://$IP:$PORT, mas o https nao: $MOTIVO."
  echo "Sem https da para usar pelo navegador, mas nao para instalar como app nem abrir sem internet."
  echo "Confira em login.tailscale.com, em DNS, se 'HTTPS Certificates' esta ligado e cole este bloco de novo."
fi
echo
echo "Para desfazer:"
if [ "$LIGOU" = 1 ]; then echo "  tailscale serve --https=$S off"; fi
if [ "$FRESH" = 1 ]; then
  echo "  cd $BASE/app && $DC -p sleeptarium down --rmi local; cd /root; rm -rf $BASE"
  echo "  (isso apaga tambem as contas e as noites registradas)"
elif [ -n "$BK" ]; then
  echo "  cd $BASE/app && $DC -p sleeptarium down; cd $BASE && rm -rf app && mv $BK app && cd app && $DC -p sleeptarium up -d --build"
fi
