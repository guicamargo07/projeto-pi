import json
import re
import sys
from datetime import datetime
from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side


def valor_excel(chave, valor):
    if chave == "dtRegistro" and isinstance(valor, str):
        try:
            instante = datetime.strptime(valor, "%Y-%m-%d %H:%M:%S")
            return instante
        except ValueError:
            pass
    if isinstance(valor, str):
        return re.sub(r"[\x00-\x08\x0B-\x0C\x0E-\x1F]", "", valor)
    return valor


def gerar(dados):
    campos = dados.get("campos")
    registros = dados.get("registros")
    if not isinstance(campos, list) or not isinstance(registros, list):
        raise ValueError("Dados do relatório inválidos.")

    planilha = Workbook()
    aba = planilha.active
    aba.title = "Relatório de Logs"
    cabecalhos = [campo["titulo"] for campo in campos]
    aba.append(cabecalhos)

    for registro in registros:
        aba.append([valor_excel(campo["chave"], registro.get(campo["chave"])) for campo in campos])

    preenchimento = PatternFill(fill_type="solid", fgColor="1F2937")
    fonte = Font(bold=True, color="FFFFFF")
    for celula in aba[1]:
        celula.fill = preenchimento
        celula.font = fonte
        celula.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    borda = Border(bottom=Side(style="thin", color="B4C7E7"))
    indice_data = next((indice for indice, campo in enumerate(campos, 1) if campo["chave"] == "dtRegistro"), None)
    for linha in aba.iter_rows():
        for celula in linha:
            celula.border = borda
            if celula.row > 1:
                celula.alignment = Alignment(vertical="center", wrap_text=True)
                if indice_data and isinstance(celula.value, datetime) and celula.column == indice_data:
                    celula.number_format = "yyyy-mm-dd hh:mm:ss"

    indice_status = next((indice for indice, campo in enumerate(campos, 1) if campo["chave"] == "sts"), None)
    for linha in range(2, aba.max_row + 1):
        aba.row_dimensions[linha].height = 22
        if indice_status:
            celula_status = aba.cell(row=linha, column=indice_status)
            if celula_status.value == "CONCLUIDO":
                celula_status.fill = PatternFill(fill_type="solid", fgColor="C6EFCE")
                celula_status.font = Font(color="006100", bold=True)
            elif celula_status.value == "ERRO":
                celula_status.fill = PatternFill(fill_type="solid", fgColor="FFC7CE")
                celula_status.font = Font(color="9C0006", bold=True)

    larguras = {
        "idLog": 10,
        "descricao": 55,
        "sts": 15,
        "dtRegistro": 22,
        "origem": 20,
        "detalhe": 65,
        "qtdRegistros": 22,
    }
    for indice, campo in enumerate(campos, 1):
        aba.column_dimensions[aba.cell(row=1, column=indice).column_letter].width = larguras.get(campo["chave"], 20)
    aba.auto_filter.ref = aba.dimensions
    aba.freeze_panes = "A2"
    aba.sheet_view.showGridLines = False

    arquivo = BytesIO()
    planilha.save(arquivo)
    return arquivo.getvalue()


def main():
    try:
        dados = json.load(sys.stdin)
        sys.stdout.buffer.write(gerar(dados))
    except Exception as erro:
        print(str(erro), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
