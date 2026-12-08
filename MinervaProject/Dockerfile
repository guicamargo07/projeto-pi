# Imagem base do Node.js
FROM node:22

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-venv \
    && python3 -m venv /opt/minerva-venv \
    && rm -rf /var/lib/apt/lists/*

ENV PYTHON_EXECUTABLE=/opt/minerva-venv/bin/python

# Copia os arquivos de dependências
COPY package*.json ./
COPY requirements.txt ./

# Instala somente as dependências de produção nas versões do lockfile.
RUN npm ci --omit=dev
RUN /opt/minerva-venv/bin/pip install --no-cache-dir -r requirements.txt

# Copia somente o que o servidor precisa para funcionar.
COPY app.js LICENSE ./
COPY src ./src
COPY scripts ./scripts
# O preparo do banco local fica fora da imagem; este script é para manutenção
# dos resumos após uma importação/correção manual na instalação da EC2.
COPY public ./public

# Porta que o Node utilizará
EXPOSE 8080

# Inicia o servidor
CMD ["node", "app.js"]
