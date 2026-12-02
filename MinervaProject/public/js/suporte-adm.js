(() => {
    "use strict";
    const porId = id => document.getElementById(id);
    const lista = porId("listaChamadosAdm");
    const estado = porId("estadoChamadosAdm");
    const atualizar = porId("atualizarChamadosAdm");
    const dialogo = porId("confirmarExclusao");
    const cancelar = porId("cancelarExclusao");
    const confirmar = porId("excluirChamado");
    const status = { 1: "Aberto", 2: "Em andamento", 3: "Resolvido", 4: "Fechado" };
    let ocupado = false;
    let selecionado = null;
    let origemDialogo = null;

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        elemento.className = classe;
        elemento.textContent = texto;
        return elemento;
    }

    function data(valor) {
        if (!valor) return "—";
        const instante = new Date(valor);
        return Number.isNaN(instante.getTime()) ? "—" : instante.toLocaleString("pt-BR");
    }

    function bloquear(valor) {
        ocupado = valor;
        atualizar.disabled = valor;
        lista.querySelectorAll("button, select").forEach(controle => { controle.disabled = valor; });
        cancelar.disabled = confirmar.disabled = valor;
        lista.setAttribute("aria-busy", String(valor));
    }

    async function solicitar(url, opcoes = {}) {
        const resposta = await fetch(url, { credentials: "same-origin", cache: "no-store", ...opcoes })
            .catch(() => { throw new Error("Não foi possível conectar ao servidor. Verifique a conexão e tente novamente."); });
        const dados = await resposta.json().catch(() => null);
        if (!resposta.ok) {
            if (resposta.status === 401 || resposta.status === 403) lista.replaceChildren();
            throw new Error(dados?.mensagem || "Não foi possível concluir a operação. Tente novamente.");
        }
        return dados;
    }

    function informarVazio() {
        if (!lista.childElementCount) estado.textContent = "Nenhum chamado cadastrado.";
    }

    function renderizar(chamado) {
        const item = criar("article", "chamado chamado--adm", "");
        item.dataset.idChamado = chamado.idChamado;
        const numero = criar("span", "chamado__numero", `#${chamado.idChamado}`);
        const titulo = criar("h2", "chamado__assunto", chamado.titulo);
        const situacao = criar("span", "chamado__status", "");
        const solicitante = criar("p", "chamado__solicitante", `${chamado.solicitante} · ${chamado.emailSolicitante}`);
        const datas = criar("p", "chamado__data", "");
        const detalhes = criar("details", "chamado__descricao", "");
        detalhes.append(criar("summary", "", "Consultar descrição"), criar("p", "", chamado.descricao));
        const acoes = criar("div", "chamado__acoes", "");
        const rotulo = criar("label", "form__grupo", `Status do chamado #${chamado.idChamado}`);
        const select = criar("select", "form__campo form__campo--select", "");
        select.id = `status-${chamado.idChamado}`;
        rotulo.htmlFor = select.id;
        for (const [codigo, nome] of Object.entries(status)) select.add(new Option(nome, codigo));
        rotulo.append(select);
        const salvar = criar("button", "botao botao--primario", "Salvar status");
        const excluir = criar("button", "botao botao--perigo", "Excluir chamado");
        salvar.type = excluir.type = "button";
        salvar.setAttribute("aria-label", `Salvar status do chamado #${chamado.idChamado}`);
        excluir.setAttribute("aria-label", `Excluir chamado #${chamado.idChamado}`);
        const aviso = criar("p", "chamado__aviso", "");
        aviso.setAttribute("role", "status");
        function refletirConfirmado() {
            select.value = String(chamado.sts);
            situacao.textContent = status[chamado.sts] || "Não informado";
            situacao.className = `chamado__status chamado__status--${chamado.sts >= 3 ? "fechado" : "aberto"}`;
            datas.textContent = `Abertura: ${data(chamado.dtAbertura)} · Atualização: ${data(chamado.dtAtualizacao)} · Fechamento: ${data(chamado.dtFechamento)}`;
        }
        refletirConfirmado();
        salvar.addEventListener("click", async () => {
            if (ocupado) return;
            bloquear(true);
            aviso.textContent = "Salvando status…";
            try {
                const confirmado = await solicitar(`/chamados/adm/${chamado.idChamado}/status`, {
                    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sts: Number(select.value) })
                });
                if (confirmado?.idChamado !== chamado.idChamado || !status[confirmado.sts]) throw new Error("Resposta inválida ao salvar. Atualize a lista.");
                Object.assign(chamado, confirmado);
                aviso.textContent = `Status confirmado: ${status[chamado.sts]}.`;
            } catch (erro) { aviso.textContent = erro.message; }
            finally { refletirConfirmado(); bloquear(false); }
        });
        excluir.addEventListener("click", () => {
            if (ocupado) return;
            selecionado = { chamado, item };
            origemDialogo = excluir;
            porId("exclusaoIdentificacao").textContent = `Excluir permanentemente o chamado #${chamado.idChamado} — ${chamado.titulo}, de ${chamado.solicitante}? Esta ação não pode ser desfeita.`;
            porId("exclusaoMensagem").textContent = "";
            dialogo.showModal();
            cancelar.focus();
        });
        acoes.append(rotulo, salvar, excluir);
        item.append(numero, titulo, situacao, solicitante, datas, detalhes, acoes, aviso);
        return item;
    }

    async function carregar() {
        if (ocupado) return;
        bloquear(true);
        estado.textContent = "Carregando todos os chamados…";
        try {
            const chamados = await solicitar("/chamados/adm");
            if (!Array.isArray(chamados)) throw new Error("Resposta inválida ao carregar os chamados.");
            lista.replaceChildren(...chamados.map(renderizar));
            estado.textContent = `${chamados.length} chamado(s) carregado(s).`;
            informarVazio();
        } catch (erro) { estado.textContent = erro.message; }
        finally { bloquear(false); }
    }

    cancelar.addEventListener("click", () => { if (!ocupado) dialogo.close(); });
    dialogo.addEventListener("cancel", evento => { if (ocupado) evento.preventDefault(); });
    dialogo.addEventListener("close", () => {
        selecionado = null;
        if (origemDialogo?.isConnected) origemDialogo.focus();
        else atualizar.focus();
    });
    confirmar.addEventListener("click", async () => {
        if (ocupado || !selecionado) return;
        const alvo = selecionado;
        bloquear(true);
        porId("exclusaoMensagem").textContent = "Excluindo chamado…";
        try {
            const confirmado = await solicitar(`/chamados/adm/${alvo.chamado.idChamado}`, {
                method: "DELETE", headers: { "Content-Type": "application/json" }, body: "{}"
            });
            if (confirmado?.idChamado !== alvo.chamado.idChamado) throw new Error("Resposta inválida ao excluir. Atualize a lista.");
            alvo.item.remove();
            estado.textContent = `Chamado #${alvo.chamado.idChamado} excluído.`;
            informarVazio();
            dialogo.close();
        } catch (erro) { porId("exclusaoMensagem").textContent = erro.message; }
        finally { bloquear(false); }
    });
    atualizar.addEventListener("click", carregar);
    carregar();
})();
