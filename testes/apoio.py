"""Servidor de teste com relogio de mentira e noites inventadas."""
import random
import sys
import tempfile
import threading
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "servidor"))
import app as A  # noqa: E402

TZ = ZoneInfo("America/Fortaleza")
H = {"X-SL": "1", "X-TZ": "America/Fortaleza"}


def mi(txt):
    """'2027-01-01 23:00' (hora de Fortaleza) em minutos desde 1970."""
    return int(datetime.strptime(txt, "%Y-%m-%d %H:%M").replace(tzinfo=TZ).timestamp() // 60)


class Mundo:
    def __init__(self, agora="2027-01-15 22:40"):
        self.t = mi(agora) * 60.0
        self.dir = Path(tempfile.mkdtemp())
        self.app = A.create_app({"DATA": str(self.dir), "AGORA": lambda: self.t})

    def agora(self, txt):
        self.t = mi(txt) * 60.0

    def cli(self):
        return self.app.test_client()

    def servir(self, porta):
        from werkzeug.serving import make_server
        self.sv = make_server("127.0.0.1", porta, self.app, threaded=True)
        threading.Thread(target=self.sv.serve_forever, daemon=True).start()

    def parar(self):
        self.sv.shutdown()

    def semear(self, uid, dias=40, fim="2027-01-15", sorte=3, boas_no_fim=4):
        """Noites ate `fim`, gravadas direto no banco: com tela acorda pior, e as ultimas `boas_no_fim` sao verdes."""
        r = random.Random(sorte)
        c = A.sqlite3.connect(str(self.dir / "sleeptarium.db"))
        base = mi(fim + " 00:00")
        for k in range(dias, -1, -1):
            if k in (6, 17, 30):
                continue                                    # dias sem registro
            tela = r.random() < 0.45
            meta = r.choice([4, 5, 5, 5, 3])
            bed = base - k * 1440 + r.choice([-70, -45, -20, 5, 30, 65])
            desvio = r.choice([-22, -8, 0, 6, 15, 26, -95, -50, 45])
            if k < boas_no_fim:
                meta, desvio = 5, r.choice([-12, 4, 18])
            wake = bed + 15 + meta * 90 + desvio
            fora = abs(desvio) > 30
            face = max(1, min(5, round(4.3 - 1.3 * tela - 0.9 * fora + r.gauss(0, 0.5))))
            d = datetime.fromtimestamp(wake * 60, TZ).date().isoformat()
            bl = datetime.fromtimestamp(bed * 60, TZ)
            c.execute("INSERT INTO sleeps(id,user_id,kind,open,bed,wake,goal,cycle,lat,screen,face,speed,late,day,bed_local,tz,created_at) VALUES(?,?,'noite',0,?,?,?,90,15,?,?,?,?,?,?,?,0)",
                      ("%020x" % (uid * 1000 + k), uid, bed, wake, meta, int(tela), face, r.choice(["rapido", "rapido", "demorei"]) if tela else "rapido", int(k == 12), d, bl.hour * 60 + bl.minute, "America/Fortaleza"))
        for k in (3, 9):
            a = base - k * 1440 + 14 * 60
            c.execute("INSERT INTO sleeps(id,user_id,kind,open,bed,wake,day,bed_local,tz,created_at) VALUES(?,?,'cochilo',0,?,?,?,840,'America/Fortaleza',0)",
                      ("c%019x" % (uid * 1000 + k), uid, a, a + 42, datetime.fromtimestamp(a * 60, TZ).date().isoformat()))
        c.commit()
        c.close()

    def historia(self, uid, txt, fim):
        """Uma letra por dia, a ultima em `fim`: b noite boa, v vermelha, . sem registro. Deitou 23:00, meta 5."""
        c = A.sqlite3.connect(str(self.dir / "sleeptarium.db"))
        for k, x in enumerate(reversed(txt)):
            if x != ".":
                bem = mi(fim + " 06:45") - k * 1440
                w = bem - 45 * (x == "v")
                c.execute("INSERT INTO sleeps(id,user_id,kind,open,bed,wake,goal,cycle,lat,screen,face,day,bed_local,tz,created_at) VALUES(?,?,'noite',0,?,?,5,90,15,0,4,?,1380,'America/Fortaleza',0)",
                          ("%020x" % (uid * 100000 + k), uid, bem - 465, w, datetime.fromtimestamp(w * 60, TZ).date().isoformat()))
        c.commit()
        c.close()
