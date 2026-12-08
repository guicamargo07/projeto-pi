
import mysql.connector
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Border, Side, Alignment
from openpyxl.utils import get_column_letter
from datetime import datetime
from getpass import getpass

# Dados de conexão com o banco
conexao = mysql.connector.connect(
    host="34.235.37.58",
    user="root",
    password=getpass("Digite a sua senha:"),
    database="MinervaDB",
    port=3306
)

print("Conexão com o banco realizada com sucesso!")


# Criando o cursor para executar comandos SQL
cursor = conexao.cursor()

# Consulta dos registros da tabela logs
sql = """
SELECT
    idLog,
    descricao,
    sts,
    dtRegistro,
    origem,
    detalhe,
    qtdRegistros
FROM logs
ORDER BY idLog ASC;
"""

cursor.execute(sql)

# Armazenando os registros encontrados
registros = cursor.fetchall()

print(f"Quantidade de registros encontrados: {len(registros)}")


# Criando uma nova planilha
planilha = Workbook()

# Selecionando a aba principal
aba = planilha.active
aba.title = "Relatório de Logs"

# Definindo os cabeçalhos
cabecalhos = [
    "idLog",
    "descricao",
    "sts",
    "dtRegistro",
    "origem",
    "detalhe",
    "qtdRegistros"
]

# Adicionando os cabeçalhos na primeira linha
aba.append(cabecalhos)

# Adicionando os registros do banco
for registro in registros:
    aba.append(registro)

# Formatação do cabeçalho
cor_cabecalho = PatternFill(
    fill_type="solid",
    fgColor="1F2937"
)

fonte_cabecalho = Font(
    bold=True,
    color="FFFFFF"
)

for celula in aba[1]:
    celula.fill = cor_cabecalho
    celula.font = fonte_cabecalho
    celula.alignment = Alignment(horizontal="center")

# Formatação dos registros
for linha in range(2, aba.max_row + 1):

    # Formatação do status
    celula_status = aba.cell(row=linha, column=3)

    if celula_status.value == "CONCLUIDO":
        celula_status.fill = PatternFill(
            fill_type="solid",
            fgColor="C6EFCE"
        )
        celula_status.font = Font(
            color="006100",
            bold=True
        )

    elif celula_status.value == "ERRO":
        celula_status.fill = PatternFill(
            fill_type="solid",
            fgColor="FFC7CE"
        )
        celula_status.font = Font(
            color="9C0006",
            bold=True
        )

    # Formatação da data
    aba.cell(row=linha, column=4).number_format = "yyyy-mm-dd hh:mm:ss"

# Ajustando a largura das colunas
larguras = {
    "A": 10,
    "B": 55,
    "C": 15,
    "D": 22,
    "E": 18,
    "F": 65,
    "G": 18
}

for coluna, largura in larguras.items():
    aba.column_dimensions[coluna].width = largura

# Adicionando bordas nas células
borda = Border(
    bottom=Side(style="thin", color="B4C7E7")
)

for linha in aba.iter_rows():
    for celula in linha:
        celula.border = borda
        celula.alignment = Alignment(
            vertical="center"
        )

# Ajustando a altura das linhas
for linha in range(2, aba.max_row + 1):
    aba.row_dimensions[linha].height = 22

# Ativando os filtros
aba.auto_filter.ref = aba.dimensions

# Mantendo o cabeçalho visível ao rolar a planilha
aba.freeze_panes = "A2"

# Ocultando as linhas de grade
aba.sheet_view.showGridLines = False

# Criando o nome do arquivo
nome_arquivo = "Relatorio_Logs_" + datetime.now().strftime("%Y%m%d_%H%M%S") + ".xlsx"

# Salvando o arquivo
planilha.save(nome_arquivo)

print("Relatório Excel gerado com sucesso!")
print(f"Arquivo: {nome_arquivo}")

# Encerrando a conexão
cursor.close()
conexao.close()
