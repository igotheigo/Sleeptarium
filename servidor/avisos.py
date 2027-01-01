"""Lembretes no celular (Web Push). Aqui fica quando avisar e o envio; quem escolhe os horarios e a pessoa, nos ajustes.

O texto sai cifrado para o aparelho (o servico de avisos do navegador so ve que houve um aviso) e nunca leva dados de sono.
"""
import json
import re
from datetime import timedelta
from urllib.parse import urlsplit

import sono

HORA_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
JANELA = 20             # minutos em que um aviso atrasado (servico reiniciando) ainda faz sentido
DEPOIS_DA_META = 60     # quanto esperar depois da hora de acordar antes de perguntar
# so os servicos de aviso dos navegadores: sem isto, qualquer conta faria o servidor chamar enderecos da rede interna
CASAS = ("fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com")
TEXTO = {
    "deitar": {"title": "Sua hora de deitar está perto", "body": "Largue a tela e vá se preparando. Deite quando o sono bater."},
    "acordar": {"title": "Já acordou?", "body": "Marque o horário para a noite não ficar sem registro.", "silent": True},
    "falta": {"title": "A noite de hoje ficou sem registro", "body": "Dá para preencher em menos de um minuto.", "silent": True},
    "teste": {"title": "Os lembretes funcionam", "body": "É assim que eles vão chegar."},
}


def endereco_ok(u):
    try:
        p = urlsplit(u)
        casa = p.hostname or ""
        return p.scheme == "https" and p.port in (None, 443) and not p.username and any(casa == c or casa.endswith("." + c) for c in CASAS)
    except (ValueError, AttributeError, TypeError):
        return False


def devidos(prefs, agora, local, aberto, dias):
    """Lembretes que cabem agora: [(tipo, chave)]. A chave impede de mandar o mesmo duas vezes.
    agora: minutos desde 1970. local: a mesma hora no fuso da pessoa. aberto: sono em andamento. dias: dias que ja tem noite."""
    r = []
    marca = prefs.get("bed_time") or ""
    if prefs.get("bed_reminder") and HORA_RE.match(marca) and aberto is None:
        passou = (local.hour * 60 + local.minute - int(marca[:2]) * 60 - int(marca[3:])) % 1440
        if passou < JANELA:
            r.append(("deitar", "deitar:" + (local - timedelta(minutes=passou)).date().isoformat()))
    if prefs.get("wake_reminder"):
        if aberto is not None:
            espera = agora - sono.fim(aberto, aberto["goal"]) - DEPOIS_DA_META
            if aberto["kind"] == "noite" and 0 <= espera < 6 * 60:
                r.append(("acordar", "acordar:" + aberto["id"]))
        elif dias and local.hour == 12 and local.minute < JANELA and local.date().isoformat() not in dias:
            r.append(("falta", "falta:" + local.date().isoformat()))
    return r


def enviar(destino, tipo, chave_privada):
    """Manda um aviso. Devolve 'ok', 'morto' (o aparelho cancelou) ou 'falhou'."""
    from py_vapid import Vapid
    from pywebpush import WebPushException, webpush
    try:
        r = webpush({"endpoint": destino["endpoint"], "keys": {"p256dh": destino["p256dh"], "auth": destino["auth"]}}, json.dumps(dict(TEXTO[tipo], tag=tipo)),
                    vapid_private_key=Vapid.from_pem(chave_privada.encode()), vapid_claims={"sub": "mailto:igotheigo@users.noreply.github.com"}, timeout=10,
                    ttl=JANELA * 60 if tipo == "deitar" else 3 * 3600, headers={"Urgency": "high" if tipo in ("deitar", "teste") else "normal"})
        return "ok" if r.status_code < 300 else "falhou"
    except WebPushException as e:
        return "morto" if e.response is not None and e.response.status_code in (404, 410) else "falhou"
    except Exception:
        return "falhou"


def chaves(pasta):
    """Par de chaves do servidor, criado uma vez e guardado junto do banco. Devolve (privada em PEM, publica para o navegador)."""
    import base64
    import os

    from cryptography.hazmat.primitives import serialization as s
    from py_vapid import Vapid
    arq = pasta / "avisos.pem"
    if not arq.exists():
        v = Vapid()
        v.generate_keys()
        novo = pasta / "avisos.pem.novo"
        novo.write_bytes(v.private_pem())
        os.chmod(novo, 0o600)
        os.replace(novo, arq)
    pem = arq.read_text()
    pub = Vapid.from_pem(pem.encode()).public_key.public_bytes(s.Encoding.X962, s.PublicFormat.UncompressedPoint)
    return pem, base64.urlsafe_b64encode(pub).decode().rstrip("=")
