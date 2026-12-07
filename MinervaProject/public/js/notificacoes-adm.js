(() => {
    "use strict";
    const porId = id => document.getElementById(id);
    const lista = porId("listaNotificacoesAdm");
    const estado = porId("estadoNotificacoesAdm");
    const atualizar = porId("atualizarNotificacoesAdm");
    let ocupado = false;

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        elemento.className = classe;
        elemento.textContent = texto;
        return elemento;
    }

    function formatarData(valor) {
        if (!valor) return "Data indisponível";
        const instante = new Date(valor);
        return Number.isNaN(instante.getTime()) ? "Data indisponível" : instante.toLocaleString("pt-BR");
    }

    async function solicitar() {
        const resposta = await fetch("/notificacoes/adm", {
            credentials: "same-origin",
            cache: "no-store",
            headers: { Accept: "application/json" }
        }).catch(() => {
            throw new Error("Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.");
        });
        const dados = await resposta.json().catch(() => null);
        if (!resposta.ok) {
            if (resposta.status === 401 || resposta.status === 403) lista.replaceChildren();
            throw new Error(dados?.mensagem || "Não foi possível carregar as notificações. Tente novamente.");
        }
        return dados;
    }

    function renderizar(notificacao) {
        const item = criar("article", "notificacao", "");
        const mensagem = criar("p", "notificacao__mensagem", notificacao.mensagem);
        const instante = new Date(notificacao.dtRegistro);
        const data = criar("time", "notificacao__data", formatarData(notificacao.dtRegistro));
        if (!Number.isNaN(instante.getTime())) data.dateTime = instante.toISOString();
        item.append(mensagem, data);
        return item;
    }

    async function carregar() {
        if (ocupado) return;
        ocupado = true;
        atualizar.disabled = true;
        lista.setAttribute("aria-busy", "true");
        estado.textContent = "Carregando notificações…";
        try {
            const notificacoes = await solicitar();
            if (!Array.isArray(notificacoes) || notificacoes.some(item =>
                typeof item.mensagem !== "string" || item.dtRegistro === undefined
            )) {
                throw new Error("Resposta inválida ao carregar as notificações.");
            }
            lista.replaceChildren(...notificacoes.map(renderizar));
            estado.textContent = `${notificacoes.length} notificação(ões) recente(s) carregada(s).`;
            if (!notificacoes.length) estado.textContent = "Nenhuma mensagem enviada ao Slack foi registrada.";
        } catch (erro) {
            estado.textContent = erro.message;
        } finally {
            ocupado = false;
            atualizar.disabled = false;
            lista.setAttribute("aria-busy", "false");
        }
    }

    atualizar.addEventListener("click", carregar);
    carregar();
})();
