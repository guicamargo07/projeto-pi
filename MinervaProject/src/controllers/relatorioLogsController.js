var path = require("node:path");
var { spawn } = require("node:child_process");
var database = require("../database/config");

var LIMITE_REGISTROS = 10000;
var LIMITE_ARQUIVO = 50 * 1024 * 1024;
var TEMPO_LIMITE_MS = 60000;
var CAMPOS = {
    idLog: { coluna: "idLog", titulo: "ID" },
    descricao: { coluna: "descricao", titulo: "Descrição" },
    sts: { coluna: "sts", titulo: "Status" },
    dtRegistro: { coluna: "DATE_FORMAT(dtRegistro, '%Y-%m-%d %H:%i:%s')", titulo: "Data do registro" },
    origem: { coluna: "origem", titulo: "Origem" },
    detalhe: { coluna: "detalhe", titulo: "Detalhe" },
    qtdRegistros: { coluna: "qtdRegistros", titulo: "Quantidade de registros" }
};

function dataValida(valor) {
    if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
    var data = new Date(`${valor}T00:00:00.000Z`);
    return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

function validarFiltros(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) return "Filtros inválidos.";

    var { dataInicio, dataFim, status, origem, campos } = body;
    if (dataInicio !== "" && dataInicio !== undefined && !dataValida(dataInicio)) {
        return "Informe uma data inicial válida.";
    }
    if (dataFim !== "" && dataFim !== undefined && !dataValida(dataFim)) {
        return "Informe uma data final válida.";
    }
    if (dataInicio && dataFim && dataInicio > dataFim) {
        return "A data inicial não pode ser posterior à data final.";
    }
    if (status !== undefined && !["", "ERRO", "CONCLUIDO"].includes(status)) {
        return "Selecione um status válido.";
    }
    if (origem !== undefined && (typeof origem !== "string" || origem.length > 50 || origem.includes("\0"))) {
        return "A origem deve ter no máximo 50 caracteres.";
    }
    if (!Array.isArray(campos) || campos.length === 0 || campos.length > Object.keys(CAMPOS).length ||
        campos.some(campo => typeof campo !== "string" || !Object.prototype.hasOwnProperty.call(CAMPOS, campo)) ||
        new Set(campos).size !== campos.length) {
        return "Selecione ao menos um campo válido para o relatório.";
    }
    return null;
}

function gerarPlanilha(dados) {
    return new Promise(function (resolve, reject) {
        var executavel = process.env.PYTHON_EXECUTABLE || (process.platform === "win32" ? "python" : "python3");
        var script = path.join(__dirname, "..", "..", "scripts", "gerar-relatorio-logs.py");
        var processo = spawn(executavel, [script], { stdio: ["pipe", "pipe", "pipe"] });
        var partes = [];
        var erros = [];
        var tamanho = 0;
        var tamanhoErro = 0;
        var erroFinal;
        var finalizado = false;
        var temporizador = setTimeout(function () {
            erroFinal = new Error("Tempo limite ao gerar a planilha.");
            processo.kill();
        }, TEMPO_LIMITE_MS);

        function encerrar(erro, arquivo) {
            if (finalizado) return;
            finalizado = true;
            clearTimeout(temporizador);
            if (erro) reject(erro);
            else resolve(arquivo);
        }

        processo.on("error", function (erro) {
            encerrar(erro);
        });
        processo.stdout.on("data", function (parte) {
            tamanho += parte.length;
            if (tamanho > LIMITE_ARQUIVO) {
                erroFinal = new Error("A planilha excedeu o tamanho permitido.");
                processo.kill();
                return;
            }
            partes.push(parte);
        });
        processo.stderr.on("data", function (parte) {
            if (tamanhoErro < 8192) {
                var restante = 8192 - tamanhoErro;
                erros.push(parte.subarray(0, restante));
                tamanhoErro += Math.min(parte.length, restante);
            }
        });
        processo.stdin.on("error", function (erro) {
            if (!erroFinal) erroFinal = erro;
        });
        processo.on("close", function (codigo) {
            if (erroFinal) return encerrar(erroFinal);
            if (codigo !== 0) {
                var detalhe = Buffer.concat(erros).toString("utf8").trim();
                return encerrar(new Error(detalhe || `Gerador Python encerrou com código ${codigo}.`));
            }
            encerrar(null, Buffer.concat(partes));
        });
        processo.stdin.end(JSON.stringify(dados));
    });
}

async function gerarLogs(req, res) {
    var erroValidacao = validarFiltros(req.body);
    if (erroValidacao) return res.status(400).json({ mensagem: erroValidacao });

    var filtros = req.body;
    var selecionados = filtros.campos.map(function (campo) {
        return `${CAMPOS[campo].coluna} AS \`${campo}\``;
    });
    var condicoes = [];
    var parametros = [];

    if (filtros.dataInicio) {
        condicoes.push("dtRegistro >= ?");
        parametros.push(`${filtros.dataInicio} 00:00:00`);
    }
    if (filtros.dataFim) {
        condicoes.push("dtRegistro < DATE_ADD(?, INTERVAL 1 DAY)");
        parametros.push(`${filtros.dataFim} 00:00:00`);
    }
    if (filtros.status) {
        condicoes.push("sts = ?");
        parametros.push(filtros.status);
    }
    if (filtros.origem && filtros.origem.trim()) {
        condicoes.push("origem = ?");
        parametros.push(filtros.origem.trim());
    }

    var consulta = `SELECT ${selecionados.join(", ")} FROM logs${condicoes.length ? ` WHERE ${condicoes.join(" AND ")}` : ""} ORDER BY dtRegistro ASC, idLog ASC LIMIT ${LIMITE_REGISTROS + 1}`;

    try {
        var registros = await database.executar(consulta, parametros);
        if (registros.length > LIMITE_REGISTROS) {
            return res.status(413).json({
                mensagem: `O filtro encontrou mais de ${LIMITE_REGISTROS} registros. Refine o período ou os filtros para gerar o relatório.`
            });
        }

        var arquivo = await gerarPlanilha({
            campos: filtros.campos.map(campo => ({ chave: campo, titulo: CAMPOS[campo].titulo })),
            registros
        });
        var dataArquivo = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
        res.set({
            "Cache-Control": "no-store",
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `attachment; filename="Relatorio_Logs_${dataArquivo}.xlsx"`
        });
        return res.send(arquivo);
    } catch (erro) {
        console.error("Erro ao gerar relatório de logs:", erro.code || erro.message || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível gerar o relatório. Tente novamente." });
    }
}

module.exports = { gerarLogs };
