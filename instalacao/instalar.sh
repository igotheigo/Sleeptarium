# shellcheck shell=bash
# Sleeptarium - instalacao na VM. Roda dentro do bloco colavel (bash <<'INSTALAR').
REV=6c57d4129c3354b287bdaa941cfafa2ed014ab28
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
1ca0906843320731f94f2ab1ec5f190d268f2dad0325ddd291e5730cfb2ae3b0  Dockerfile
9a4c3b290fa60d13561c6b09f5592a63811a91907ecbb3e2fe4063c6573add38  app.py
5621e94eb6cba4a57774d584eac35b8f80c3c30c2ef4368180732a8ac82c0c45  avisos.py
35ba2e66eaa8c27f682f5d9d957551ac29eaa175811ca885d371d84b25d9cdc0  copias.py
49d4dae2a6233d2ff918876941793c2253d889a89c2d0b66fc8bb8f05c17f35a  requirements.txt
f25ffdce5d8d5bda95ad875e7caa106a144ad3db0b5e3eba29c3d2d0c2fb6545  sono.py
9b8f85e4491c8633cb1d3ceaaed5af6a235e0a6804a8e62db3e72404cb8cce2e  static/css/base.css
29af411abced0f6653c97c9e04da275d85bb12436ed58ebebe66c7b98bd65e0b  static/css/telas.css
cf237adc28443909f5d438e570504b71a00dbe7b21c8954c337cbd4c941b132b  static/icones/apple-180.png
fe660b113dea84f652ca4a7a941913a58f3376aca6ebc24346a19d6e04e2ccfc  static/icones/icone-192.png
fc54ee68b326439242fdb50d805bfe8eee23212e73f69f1627f0b274fa55c1dc  static/icones/icone-512.png
9974231e552b00b42608c05199490f2fd830acbd4ada34ade6906eb6460bc4ea  static/icones/icone-mascara-512.png
d28851c402584e30c803ae7ad3619a2ce6f2d3ebea6f91bdb1cdc1a31bf0bd8f  static/icones/icone.svg
0ad9286d67b1e3be95d3ee5cc16687a53f08b758fffec6953c53921ea71d26bc  static/icones/selo-96.png
3fe8fb58f1b44bf12f3ab681b45849dc19e8716532afa1f037c92737e06ca021  static/index.html
18abc5e05e3aa3cfb16a7c6ec1e3205ae636816c6f3030210aa299df916f1b00  static/js/ajustes.js
b6d1515ba70ee88cc6351f6d091c9fcb31604d8e696a37dd2bbe8ae48899131f  static/js/app.js
fafca957d58766860cea08db009a59fdcc0ae86e5b36686f5832fa6dcc0152a3  static/js/arranjo.js
6317e6e28145bc68012af8a4874d0731fe82c9641bbec8065d85e5a9c7bfb269  static/js/calendario.js
4012cb0fbff273ef7b753df3cc906380396b34a97964e304af13e40dd16fbf80  static/js/caras.js
df2557b5579ec87ced6d51fb2197694d9d4c9ce623d1d4abf77974847b3150be  static/js/dormir.js
bea9e568b9bffefa5561e58fb2aa49f35703e12da08f147a26b73ebe247b7427  static/js/estado.js
4be95fd3e7338ea56a9c7aaa3bda9e0e154bc08045821ddbadde94c6104a9210  static/js/habitos.js
ee3a3ecb43879485d92e7ac41cffef1faecd46135658d932cefc2aaf7d9e10a2  static/js/jardim.js
363fb99238d4d981ba0b20e3bb0b099e90abe1001db3bbb652317ce10732fa39  static/js/jarros.js
d744204216288b035da1d3e3d333f868be90a822d8467e439111011a7dd62605  static/js/lembretes.js
52a2ad1d8b2d8a36514de7fe671893564c47d584c8d6eb14c0f08826fd04f685  static/js/nucleo.js
dc2376016ab1514f8f125c52a05dec71e303eabd57efed23fdd25363571823df  static/js/padroes.js
0497b5ac44d555867ad4fd0ce0ba3e6830f6c1ee7bf2fc897c0739df972807ae  static/js/plantas.js
53345b6a00a1e967fb28e3777698d5393b7fe5edf72c3f4870dadd939b8f2f68  static/js/resumo.js
91e152ec9b4f1d89d03400d003b1fb65d878a8e4c354926136c9d63ce2cd0f46  static/js/solo.js
3a81e3e3900ec8e4a2f21084698414b59216faa395b4e7a6e8ac5bc5cdbc8a28  static/js/sono.js
e50a6cfc46d3fb8bdb98b9766e09ae43de771f355af3c6f96dd757180f12fb6f  static/manifest.webmanifest
f648e4a2f945d24a42422c8c08314afcbd0daca0c750e00dba42a669f457cc36  static/sw.js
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
