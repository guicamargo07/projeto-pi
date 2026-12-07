# use a imagem oficial do MySQL como imagem base
FROM mysql:latest
# As credenciais sao fornecidas por --env-file ao iniciar o container.
# copie os scripts SQL de inicialização para um diretório temporário no container
COPY ./arquivos/001_script.sql /docker-entrypoint-initdb.d/001_script.sql
COPY ./arquivos/ /opt/minerva/migrations/
# exponha a porta padrão do MySQL
EXPOSE 3306
