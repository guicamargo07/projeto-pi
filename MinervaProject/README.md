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

Ao entrar com uma conta de perfil `adm`, a aplicação abre **Notificações**, com as mensagens confirmadas como enviadas ao Slack pelo importador Java. A tela **Suporte ADM** continua disponível no menu para consultar chamados de todos os usuários, alterar status e excluir registros. O menu também oferece o botão **Sair**.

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

Para receber no Slack os avisos de conclusão ou falha da importação, configure `SLACK_WEBHOOK_URL` no `java.env`. Em execução local, adicione a mesma variável ao `.env.dev` ou `.env` usado pelo Java. A tela de notificações registra apenas mensagens cuja entrega ao Slack foi confirmada; mantenha o webhook privado e não o envie junto com o código.

O acesso direto em HTTP na porta 8080 usa `TRUST_PROXY=0` e `SESSION_COOKIE_SECURE=false`. Se o site for servido por um proxy HTTPS confiável, ajuste `TRUST_PROXY=1` e `SESSION_COOKIE_SECURE=true` em `node.env` e recrie o serviço Node. A sessão expira após oito horas; `SESSION_DURATION_MINUTES` permite alterar esse prazo.

## Desempenho dos dashboards

A migração [005_dashboard_desempenho.sql](../DB/arquivos/005_dashboard_desempenho.sql) cria resumos por ano e curso, totais anuais, a view `vw_dashboard_cursos` e índices para as consultas. Os indicadores nacionais leem os totais anuais diretamente; os recortes consultam os resumos por curso. As opções de filtros eliminam cursos repetidos antes de juntar os cadastros. As tabelas dedicadas dos três painéis continuam tendo prioridade quando possuem registros.

O importador atualiza os resumos uma vez após confirmar os lotes, inclusive nas cargas parciais. A troca dos resumos ocorre em uma transação, protegida pelo mesmo lock da importação. Se os resumos estiverem ausentes ou o checkpoint da carga tiver mudado, a aplicação consulta os dados originais. Os totais preservam a diferença entre zero e informação ausente, e as instituições são contadas por identidade, sem somar contagens duplicadas entre cursos.

O Node reutiliza conexões em um pool. Respostas iguais compartilham uma consulta em andamento e ficam em cache por 30 segundos, com limite de 100 recortes. Após alterações, uma resposta já armazenada pode levar até 30 segundos para expirar.

| Variável opcional | Padrão | Função |
| --- | --- | --- |
| `DB_POOL_LIMIT` | `10` | Máximo de conexões por processo Node |
| `DB_POOL_QUEUE_LIMIT` | `100` | Máximo de consultas aguardando conexão |
| `DASHBOARD_CACHE_TTL_MS` | `30000` | Validade das respostas; `0` desativa o armazenamento após a consulta |

A migração é aplicada pelo Compose também em bancos existentes. Ao corrigir dados ou cadastros diretamente por SQL, atualize os resumos explicitamente; alterações fora do importador não os recalculam automaticamente:

```bash
npm run db:refresh-dashboard
```

Esse comando também está disponível dentro do container Node. No cliente MySQL, a operação equivalente é `CALL atualizarResumoDashboard();`. Os registros originais são preservados.

## Relatório de logs

Administradores podem gerar uma planilha Excel em **Relatório Logs**, filtrando por período, status e origem, além de escolher as colunas. O arquivo é gerado pelo Python no servidor e baixado pelo navegador; cada relatório pode conter até 10.000 registros. A imagem Docker instala Python e as dependências do arquivo `requirements.txt`. Para executar localmente, instale os pacotes com `python -m pip install -r requirements.txt` e mantenha Python disponível no `PATH` (ou configure `PYTHON_EXECUTABLE`).

Em termos simples: a view é uma consulta salva que organiza o acesso. As tabelas de resumo guardam contas já feitas, como os totais de matrículas de cada ano. Assim, o dashboard pode buscar o resultado pronto; os índices ajudam a localizar os recortes, e o cache evita repetir consultas iguais em poucos segundos.

## Estrutura

- [public/](./public/): páginas, estilos, scripts e imagens.
- [src/](./src/): rotas, controllers, models, autenticação e acesso ao banco.
- [DB/](../DB/): imagem do MySQL, schema, migrações e dados iniciais.
- [apachePoi/](../apachePoi/): importador Java.
- [compose.yaml](../compose.yaml): serviços, rede e volume do deploy.
- [inicializar.sh](../inicializar.sh): instalação, atualização e agendamento na EC2.
