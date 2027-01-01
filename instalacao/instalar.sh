# shellcheck shell=bash
# Sleeptarium - instalacao na VM. Roda dentro do bloco colavel (bash <<'INSTALAR').
REV=f739c62f83d5d0e8299e32d9323cb3b1801a6776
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
ba7a1ad8d09a66a469a1e2725bc28d5d0a9d9eccc2d0b4eeaf5080430bde0658  Dockerfile
91a2e6cc17ae27e793d3512177da33785d5f872a72b8efdb4a7017ff86a82e11  app.py
ed1ea0dbc618f7bf809e3962d1e4a89fc41960a993aea7c5476d9f3bc560ad65  requirements.txt
5e793903e4ed420c6b36d723f43faa7b492bdf4a0fbdf43f698889c7c2337a35  sono.py
455ed84ae442ddc96f6424c1a1e7442eab7c80a921c873ae677d5fe0549b2f6d  static/css/base.css
738b1cc261edadb81296bd48a00e96dc7711c15cc5dd0513e06f78cc229e41cf  static/css/telas.css
cf237adc28443909f5d438e570504b71a00dbe7b21c8954c337cbd4c941b132b  static/icones/apple-180.png
fe660b113dea84f652ca4a7a941913a58f3376aca6ebc24346a19d6e04e2ccfc  static/icones/icone-192.png
fc54ee68b326439242fdb50d805bfe8eee23212e73f69f1627f0b274fa55c1dc  static/icones/icone-512.png
9974231e552b00b42608c05199490f2fd830acbd4ada34ade6906eb6460bc4ea  static/icones/icone-mascara-512.png
d28851c402584e30c803ae7ad3619a2ce6f2d3ebea6f91bdb1cdc1a31bf0bd8f  static/icones/icone.svg
73ae81eecb3fb85d911e7bc3a58a73c10d1a9b2a80d54cc4fbc54717324b64a3  static/index.html
e221c874324927f2cf4e1059981516308a7b61c8e1adf4b6f287f561f246d86f  static/js/ajustes.js
20bc281e1180a173bf1024a7629048b8c5823498ebdb5a01b0f230c42bc589e5  static/js/app.js
4ace8f11a34f0ff6b979c533e398578598d51f23b843cfe43f059d79105fad7b  static/js/calendario.js
4012cb0fbff273ef7b753df3cc906380396b34a97964e304af13e40dd16fbf80  static/js/caras.js
2af9e5a0a7cecaa44e1b73f2b2e6edffe88c2df9e2a2731a40034973ad2c9935  static/js/dormir.js
22432bbe8fc353aed77bed3c92f015a90d65b668af73dd42c2f8f5bdec8f08be  static/js/estado.js
7272600c815d1bee254038ae6c037bcf432163f85202b0aca9b7cbd49c5d36a9  static/js/jardim.js
cb716737da446a6ec8405684361d35da37a3f48f8fe0904c379fa6063c4810cd  static/js/nucleo.js
a1758aa4b7ae3c2c8c8284230a1ce4bccaa6b7e03d831a264dd5ff4d5392f091  static/js/padroes.js
9f6dc31dfbb1df5920e71e825ec69bba7f35f54a91c13a90e97adcebb9757b5f  static/js/sono.js
e50a6cfc46d3fb8bdb98b9766e09ae43de771f355af3c6f96dd757180f12fb6f  static/manifest.webmanifest
4dd11fe4acb78ea3d49311d4f0c1469edcef1d09ce6dae6b41cd92667bc94694  static/sw.js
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
