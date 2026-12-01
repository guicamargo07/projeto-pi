# Minerva

Plataforma de análise de dados do ensino superior, com dashboards de visão geral, retenção e expansão, cadastro de usuários e atendimento por chamados. Administradores podem acompanhar os chamados de todos os usuários, alterar status e excluir registros.

O projeto utiliza Node.js/Express, MySQL, HTML/CSS/JavaScript e Chart.js. O importador de planilhas usa Java 21 e Apache POI. Os serviços são executados com Docker Compose na EC2.

## Executar na EC2

Na raiz do repositório, em uma instância Ubuntu/Debian ou Amazon Linux com acesso a sudo:

```bash
bash ./inicializar.sh instalar
```

Mantenha a planilha `apachePoi/MICRODADOS_CURSOS_2019_2024_MINERVA.xlsx` no caminho indicado. O script instala as dependências necessárias, constrói as imagens e inicia os serviços. O site fica disponível em `http://<IP-da-EC2>:8080`; libere essa porta no grupo de segurança da instância.

| Serviço | Função |
| --- | --- |
| db | MySQL com dados persistidos no volume minerva-mysql-data |
| migracoes | Atualiza o schema e cria a conta administrativa inicial |
| node | Servidor web, iniciado após o banco e as migrações |
| java | Importador executado sob demanda ou pelo agendamento |

Para atualizar uma instalação existente, atualize o repositório e execute novamente o mesmo comando. O volume do banco é preservado.

## Primeiro acesso administrativo

| Campo | Valor inicial |
| --- | --- |
| Email | admin@minerva.com |
| Senha | Minerva@2026! |

Ao entrar com uma conta de perfil `adm`, a aplicação abre diretamente o **Suporte ADM**. O administrador tem acesso à consulta dos chamados de todos os usuários, alteração de status, exclusão e ao botão **Sair**. Acessos a outras páginas enquanto estiver conectado como administrador retornam ao Suporte ADM.

A conta é criada uma vez pelo banco; atualizações não restauram a senha inicial nem recriam uma conta alterada ou desativada. O cadastro público cria usuários comuns, que mantêm a navegação habitual.

## Importação dos dados

Para executar a importação imediatamente:

```bash
sudo bash ./inicializar.sh executar-java
```

A instalação também agenda a execução para sexta-feira às 08h, no fuso America/Sao_Paulo. O log fica em `/var/log/minerva-apache-poi.log`. O importador mantém o progresso por arquivo e permite retomar uma carga interrompida.

## Configuração

O instalador gera os arquivos de ambiente em `/etc/minerva`, com acesso restrito ao root:

- `mysql.env`: banco e credenciais do MySQL.
- `node.env`: porta do site, conexão do Node e configuração de sessão.
- `java.env`: conexão JDBC do importador.

Os serviços usam `db:3306` pela rede interna do Compose. As configurações e senhas existentes são preservadas ao repetir a instalação.

O acesso direto em HTTP na porta 8080 usa `TRUST_PROXY=0` e `SESSION_COOKIE_SECURE=false`. Se o site for servido por um proxy HTTPS confiável, ajuste `TRUST_PROXY=1` e `SESSION_COOKIE_SECURE=true` em `node.env` e recrie o serviço Node. A sessão expira após oito horas; `SESSION_DURATION_MINUTES` permite alterar esse prazo.

## Estrutura

- [public/](./public/): páginas, estilos, scripts e imagens.
- [src/](./src/): rotas, controllers, models, autenticação e acesso ao banco.
- [DB/](../DB/): imagem do MySQL, schema, migrações e dados iniciais.
- [apachePoi/](../apachePoi/): importador Java.
- [compose.yaml](../compose.yaml): serviços, rede e volume do deploy.
- [inicializar.sh](../inicializar.sh): instalação, atualização e agendamento na EC2.
