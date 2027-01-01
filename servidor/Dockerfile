# Sleeptarium - imagem do servico. Contas e noites ficam fora dela, em /data.
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 SL_DATA=/data SL_TZ=America/Fortaleza SL_TAREFAS=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py sono.py avisos.py copias.py ./
COPY static ./static
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8090/healthz',timeout=4)"
# 1 processo (o limite de tentativas de login e as travas ficam em memoria), varias threads
CMD ["gunicorn", "-w", "1", "--threads", "8", "--timeout", "60", "-b", "0.0.0.0:8090", "app:get_app()"]
