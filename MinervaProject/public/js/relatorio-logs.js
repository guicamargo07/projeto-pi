(() => {
    "use strict";

    const form = document.getElementById("formRelatorioLogs");
    const botao = document.getElementById("gerarRelatorioLogs");
    const estado = document.getElementById("estadoRelatorioLogs");

    function nomeArquivo(resposta) {
        const disposicao = resposta.headers.get("Content-Disposition") || "";
        const nome = disposicao.match(/filename="([^"]+)"/i);
        return nome ? nome[1] : "Relatorio_Logs.xlsx";
    }

    form.addEventListener("submit", async evento => {
        evento.preventDefault();
        estado.textContent = "";
        botao.disabled = true;
        botao.textContent = "Gerando relatório…";

        const dados = new FormData(form);
        const filtros = {
            dataInicio: dados.get("dataInicio"),
            dataFim: dados.get("dataFim"),
            status: dados.get("status"),
            origem: dados.get("origem").trim(),
            campos: dados.getAll("campos")
        };

        try {
            const resposta = await fetch("/relatorios/logs", {
                method: "POST",
                credentials: "same-origin",
                cache: "no-store",
                headers: {
                    "Accept": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(filtros)
            });

            if (!resposta.ok) {
                const erro = await resposta.json().catch(() => null);
                throw new Error(erro?.mensagem || "Não foi possível gerar o relatório. Tente novamente.");
            }

            const arquivo = await resposta.blob();
            const url = URL.createObjectURL(arquivo);
            const link = document.createElement("a");
            link.href = url;
            link.download = nomeArquivo(resposta);
            document.body.append(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            estado.textContent = "Relatório gerado e baixado com sucesso.";
        } catch (erro) {
            estado.textContent = erro.message || "Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.";
        } finally {
            botao.disabled = false;
            botao.textContent = "Gerar e baixar relatório";
        }
    });
})();
