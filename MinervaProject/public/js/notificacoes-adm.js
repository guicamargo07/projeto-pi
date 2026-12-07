(() => {
    "use strict";
    const porId = id => document.getElementById(id);
    const lista = porId("listaNotificacoesAdm");
    const estado = porId("estadoNotificacoesAdm");
    const dataResumo = porId("dataResumoNotificacoes");
    const totalHoje = porId("totalNotificacoesHoje");
    const sucessoHoje = porId("sucessoNotificacoesHoje");
    const erroHoje = porId("erroNotificacoesHoje");
    const estadoEventos = porId("estadoEventosHoje");
    const eventosHoje = porId("listaEventosHoje");
    const resumoDiario = porId("resumoDiarioNotificacoes");
    const resumoDesativado = porId("resumoNotificacoesDesativado");
    const atualizar = porId("atualizarNotificacoesAdm");
    const chaveResumo = "minervaResumoNotificacoesAtivo";
    const chaveFiltro = "minervaFiltroNotificacoesResultado";
    let ocupado = false;
    let dadosCarregados;

    function atualizarVisibilidadeResumo() {
        const habilitado = localStorage.getItem(chaveResumo) !== "false";
        resumoDiario.hidden = !habilitado;
        resumoDesativado.hidden = habilitado;
    }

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

    function formatarDia(valor) {
        if (!valor) return "Hoje";
        const instante = new Date(`${valor}T00:00:00`);
        return Number.isNaN(instante.getTime())
            ? "Hoje"
            : instante.toLocaleDateString("pt-BR", { dateStyle: "long" });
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

    function renderizar(notificacao, status) {
        const item = criar("article", "notificacao", "");
        if (status) item.classList.add("notificacao-evento");
        const mensagem = criar("p", "notificacao__mensagem", notificacao.mensagem);
        const instante = new Date(notificacao.dtRegistro);
        const data = criar("time", "notificacao__data", formatarData(notificacao.dtRegistro));
        if (!Number.isNaN(instante.getTime())) data.dateTime = instante.toISOString();
        if (status) {
            const sucesso = status === "CONCLUIDO";
            const rotulo = criar(
                "span",
                `notificacao-evento__status notificacao-evento__status--${sucesso ? "sucesso" : "erro"}`,
                sucesso ? "Sucesso" : "Erro"
            );
            item.append(rotulo, mensagem, data);
        } else {
            item.append(mensagem, data);
        }
        return item;
    }

    function validarResposta(dados) {
        const resumo = dados?.resumo;
        const contadorValido = valor => Number.isSafeInteger(Number(valor)) && Number(valor) >= 0;
        return resumo && typeof resumo.dia === "string"
            && contadorValido(resumo.total)
            && contadorValido(resumo.sucesso)
            && contadorValido(resumo.erro)
            && Array.isArray(dados.eventosHoje)
            && dados.eventosHoje.every(item =>
                typeof item.mensagem === "string"
                && ["CONCLUIDO", "ERRO"].includes(item.status)
                && item.dtRegistro !== undefined
            )
            && Array.isArray(dados.notificacoes)
            && dados.notificacoes.every(item =>
                typeof item.mensagem === "string" && item.dtRegistro !== undefined
            );
    }

    function renderizarResumo(dados) {
        if (!dados) return;

        const filtro = localStorage.getItem(chaveFiltro);
        const modo = ["sucesso", "erro"].includes(filtro) ? filtro : "todos";
        const sucesso = Number(dados.resumo.sucesso);
        const erro = Number(dados.resumo.erro);
        const eventos = dados.eventosHoje.filter(item =>
            modo === "todos"
            || (modo === "sucesso" && item.status === "CONCLUIDO")
            || (modo === "erro" && item.status === "ERRO")
        );

        dataResumo.textContent = `Resumo de ${formatarDia(dados.resumo.dia)} — ${
            modo === "todos" ? "sucessos e erros" : `somente ${modo === "sucesso" ? "sucessos" : "erros"}`
        }`;
        totalHoje.textContent = modo === "sucesso" ? sucesso : modo === "erro" ? erro : Number(dados.resumo.total);
        sucessoHoje.textContent = modo === "erro" ? 0 : sucesso;
        erroHoje.textContent = modo === "sucesso" ? 0 : erro;
        eventosHoje.replaceChildren(...eventos.map(item => renderizar(item, item.status)));
        estadoEventos.textContent = eventos.length
            ? `${eventos.length} notificação(ões) no filtro selecionado hoje.`
            : "Nenhuma notificação corresponde ao filtro selecionado hoje.";
    }

    async function carregar() {
        if (ocupado) return;
        ocupado = true;
        atualizar.disabled = true;
        lista.setAttribute("aria-busy", "true");
        eventosHoje.setAttribute("aria-busy", "true");
        estado.textContent = "Carregando notificações…";
        estadoEventos.textContent = "Carregando notificações do dia…";
        try {
            const dados = await solicitar();
            if (!validarResposta(dados)) {
                throw new Error("Resposta inválida ao carregar as notificações.");
            }
            dadosCarregados = dados;
            renderizarResumo(dados);
            lista.replaceChildren(...dados.notificacoes.map(item => renderizar(item)));
            estado.textContent = `${dados.notificacoes.length} mensagem(ns) recente(s) carregada(s).`;
            if (!dados.notificacoes.length) estado.textContent = "Nenhuma mensagem enviada ao Slack foi registrada.";
        } catch (erro) {
            estado.textContent = erro.message;
            estadoEventos.textContent = "Não foi possível carregar o resumo diário.";
        } finally {
            ocupado = false;
            atualizar.disabled = false;
            lista.setAttribute("aria-busy", "false");
            eventosHoje.setAttribute("aria-busy", "false");
        }
    }

    atualizar.addEventListener("click", carregar);
    window.addEventListener("storage", evento => {
        if (evento.key === chaveResumo || evento.key === null) atualizarVisibilidadeResumo();
        if (evento.key === chaveFiltro || evento.key === null) renderizarResumo(dadosCarregados);
    });
    atualizarVisibilidadeResumo();
    carregar();
})();
