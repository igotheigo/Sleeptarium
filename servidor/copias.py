"""Copia de seguranca do banco: uma por dia, em /data/copias, guardando as ultimas 30. Noite registrada nao se refaz.

A copia fica na mesma maquina: protege de banco estragado ou apagado, nao de perder o disco da VM.
"""
import os
import re
import sqlite3
from pathlib import Path

GUARDA = 30
NOME = re.compile(r"^sleeptarium-(\d{4}-\d{2}-\d{2})(-antes)?\.db$")


def lista(data):
    """As copias do dia, da mais nova para a mais velha: [(dia, caminho)]."""
    p = Path(data) / "copias"
    return sorted(((m[1], a) for a in (p.iterdir() if p.is_dir() else ()) if (m := NOME.match(a.name)) and not m[2]), reverse=True)


def _inteiro(arq):
    c = sqlite3.connect("file:%s?mode=ro" % arq, uri=True)
    try:
        return c.execute("PRAGMA integrity_check").fetchone()[0] == "ok" and c.execute("SELECT COUNT(*) FROM users").fetchone() is not None
    except sqlite3.DatabaseError:
        return False
    finally:
        c.close()


def copiar(data, nome):
    """Copia o banco vivo (pode estar em uso), confere e so entao poe no lugar. Devolve o caminho; da erro se nao conferir."""
    pasta = Path(data) / "copias"
    pasta.mkdir(mode=0o700, exist_ok=True)
    final, novo = pasta / ("sleeptarium-%s.db" % nome), pasta / "fazendo.tmp"
    novo.unlink(missing_ok=True)
    de = sqlite3.connect(str(Path(data) / "sleeptarium.db"), timeout=20)
    para = sqlite3.connect(str(novo))
    try:
        de.backup(para)
        para.execute("PRAGMA journal_mode=DELETE")          # um arquivo so, sem acompanhantes
        para.commit()
    finally:
        para.close()
        de.close()
    os.chmod(novo, 0o600)
    if not _inteiro(novo):
        novo.unlink()
        raise RuntimeError("a copia nao conferiu")
    os.replace(novo, final)
    return final


def do_dia(data, dia):
    """Faz a copia de hoje, se ainda nao houver, e apaga as que passaram de 30. Devolve True se copiou."""
    if any(d == dia for d, _ in lista(data)):
        return False
    copiar(data, dia)
    for _, velha in lista(data)[GUARDA:]:
        velha.unlink(missing_ok=True)
    return True


def restaurar(data, dia, preparar):
    """Troca o banco pelo de uma copia. O de agora fica guardado como '-antes'. `preparar` poe as colunas que a copia nao tinha."""
    arq = dict(lista(data)).get(dia)
    if arq is None:
        return "Nao ha copia de %s." % dia
    if not _inteiro(arq):
        return "A copia de %s esta estragada. Nada foi alterado." % dia
    antes = copiar(data, dia + "-antes")
    de = sqlite3.connect("file:%s?mode=ro" % arq, uri=True)
    para = sqlite3.connect(str(Path(data) / "sleeptarium.db"), timeout=20)
    try:
        de.backup(para)
        preparar(para)
        para.commit()
    finally:
        para.close()
        de.close()
    return "Pronto: o banco voltou para %s. O que havia antes esta em %s." % (dia, antes)
