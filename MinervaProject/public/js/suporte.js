(() => {
    "use strict";
    const lista = document.getElementById("listaChamados");
    const formulario = document.getElementById("formChamado");
    const status = { 1: "Aberto", 2: "Em andamento", 3: "Resolvido", 4: "Fechado" };

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        elemento.className = classe;
        elemento.textContent = texto;
        return elemento;
    }

    async function conectar(url, opcoes) {
        try { return await fetch(url, opcoes); }
        catch { throw new Error("Não foi possível conectar ao servidor. Verifique a conexão e tente novamente."); }
    }

    if (lista) {
        const tentar = document.getElementById("tentarChamados");
        async function carregar() {
            tentar.hidden = true;
            lista.setAttribute("aria-busy", "true");
            lista.replaceChildren(criar("p", "chamados__mensagem", "Carregando seus chamados…"));
            try {
                const resposta = await conectar("/chamados/listar", { credentials: "same-origin", cache: "no-store" });
                const dados = await resposta.json().catch(() => null);
                if (!resposta.ok) throw new Error(dados?.mensagem || "Não foi possível carregar seus chamados.");
                if (!Array.isArray(dados)) throw new Error("Não foi possível carregar seus chamados.");
                lista.replaceChildren();
                if (!dados.length) lista.append(criar("p", "chamados__mensagem", "Você ainda não abriu nenhum chamado."));
                for (const chamado of dados) {
                    const item = criar("article", "chamado", "");
                    item.append(criar("span", "chamado__numero", `#${chamado.idChamado}`),
                        criar("span", "chamado__assunto", chamado.titulo),
                        criar("span", `chamado__status chamado__status--${chamado.sts >= 3 ? "fechado" : "aberto"}`, status[chamado.sts] || "Não informado"));
                    const data = new Date(chamado.dtAbertura);
                    item.append(criar("span", "chamado__data", `Abertura: ${Number.isNaN(data.getTime()) ? "—" : data.toLocaleString("pt-BR")}`));
                    lista.append(item);
                }
            } catch (erro) {
                lista.replaceChildren(criar("p", "chamados__mensagem", erro.message || "Não foi possível carregar seus chamados."));
                tentar.hidden = false;
            } finally { lista.setAttribute("aria-busy", "false"); }
        }
        tentar.addEventListener("click", carregar);
        carregar();
    }

    if (formulario) formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        const botao = formulario.querySelector('button[type="submit"]');
        const mensagem = document.getElementById("chamadoMensagem");
        if (botao.disabled) return;
        botao.disabled = true;
        mensagem.textContent = "Enviando chamado…";
        try {
            const resposta = await conectar("/chamados/abrir", {
                method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ assuntoServer: document.getElementById("assunto").value,
                    categoriaServer: document.getElementById("categoria").value, descricaoServer: document.getElementById("descricao").value })
            });
            const dados = await resposta.json().catch(() => null);
            if (!resposta.ok) throw new Error(dados?.mensagem || "Não foi possível enviar o chamado. Tente novamente.");
            window.location.href = "suporte.html";
        } catch (erro) {
            mensagem.textContent = erro.message || "Erro de conexão. Tente novamente.";
        } finally { botao.disabled = false; }
    });
})();
