(() => {
    "use strict";
    const porId = id => document.getElementById(id);
    const lista = porId("listaPerfis");
    const estado = porId("estadoPerfis");
    const selectUsuario = porId("perfilUsuario");
    let ocupado = false;

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    async function solicitar(url, opcoes = {}) {
        const resposta = await fetch(url, { credentials: "same-origin", cache: "no-store", ...opcoes })
            .catch(() => { throw new Error("Não foi possível conectar ao servidor."); });
        const dados = await resposta.json().catch(() => null);
        if (!resposta.ok) throw new Error(dados?.mensagem || "Não foi possível concluir a operação.");
        return dados;
    }

    function atualizarSelect(perfis) {
        selectUsuario.replaceChildren(new Option("Selecione um perfil", ""));
        perfis.filter(perfil => Number(perfil.idPerfil) > 2).forEach(perfil => {
            selectUsuario.add(new Option(perfil.nome, perfil.idPerfil));
        });
    }

    function renderizar(perfil) {
        const id = Number(perfil.idPerfil);
        const protegido = id <= 2;
        const item = criar("article", "perfil-card", "");
        const cabecalho = criar("div", "perfil-card__cabecalho", "");
        cabecalho.append(criar("h3", "perfil-card__nome", perfil.nome),
            criar("span", protegido ? "perfil-card__tag" : "perfil-card__tag perfil-card__tag--personalizado",
                protegido ? "Protegido" : "Personalizado"));
        const contagem = criar("p", "perfil-card__contagem",
            `${perfil.usuarios || 0} usuário(s), ${perfil.usuariosAtivos || 0} ativo(s)`);
        item.append(cabecalho, contagem);
        if (protegido) return item;

        const renomear = criar("form", "perfil-card__acoes", "");
        const entrada = document.createElement("input");
        entrada.className = "form__campo";
        entrada.value = perfil.nome;
        entrada.maxLength = 50;
        entrada.required = true;
        entrada.setAttribute("aria-label", `Novo nome para ${perfil.nome}`);
        const salvar = criar("button", "botao botao--primario", "Renomear");
        salvar.type = "submit";
        const excluir = criar("button", "botao botao--perigo", "Excluir");
        excluir.type = "button";
        renomear.append(entrada, salvar, excluir);
        renomear.addEventListener("submit", async evento => {
            evento.preventDefault();
            if (ocupado || !entrada.value.trim()) return;
            ocupado = true;
            salvar.disabled = excluir.disabled = true;
            try {
                await solicitar(`/perfis/${id}`, {
                    method: "PATCH", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ nome: entrada.value.trim() })
                });
                estado.textContent = "Perfil renomeado.";
            } catch (erro) { estado.textContent = erro.message; }
            finally { ocupado = false; await carregar(); }
        });
        excluir.addEventListener("click", async () => {
            if (ocupado) return;
            if (!confirm(`Excluir o perfil ${perfil.nome} e todos os usuarios vinculados?`)) return;
            ocupado = true;
            salvar.disabled = excluir.disabled = true;
            try {
                await solicitar(`/perfis/${id}`, {
                    method: "DELETE", headers: { "Content-Type": "application/json" }, body: "{}"
                });
                estado.textContent = "Perfil excluido com sucesso.";
            } catch (erro) { estado.textContent = erro.message; }
            finally { ocupado = false; await carregar(); }
        });
        item.append(renomear);
        return item;
    }

    async function carregar() {
        if (ocupado) return;
        lista.setAttribute("aria-busy", "true");
        estado.textContent = "Carregando perfis...";
        try {
            const perfis = await solicitar("/perfis/");
            if (!Array.isArray(perfis)) throw new Error("Resposta invalida ao carregar os perfis.");
            lista.replaceChildren(...perfis.map(renderizar));
            atualizarSelect(perfis);
            estado.textContent = `${perfis.length} perfil(is) cadastrado(s).`;
        } catch (erro) { estado.textContent = erro.message; }
        finally { lista.setAttribute("aria-busy", "false"); }
    }

    porId("formNovoPerfil").addEventListener("submit", async evento => {
        evento.preventDefault();
        const entrada = porId("nomePerfil");
        try {
            await solicitar("/perfis/", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nome: entrada.value.trim() })
            });
            entrada.value = "";
            porId("mensagemPerfil").textContent = "Perfil criado.";
            await carregar();
        } catch (erro) { porId("mensagemPerfil").textContent = erro.message; }
    });

    porId("formNovoUsuario").addEventListener("submit", async evento => {
        evento.preventDefault();
        const perfil = selectUsuario.value;
        try {
            await solicitar(`/perfis/${perfil}/usuarios`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nome: porId("nomeUsuario").value.trim(),
                    email: porId("emailUsuario").value.trim(),
                    senha: porId("senhaUsuario").value
                })
            });
            evento.target.reset();
            porId("mensagemUsuario").textContent = "Usuário criado. No primeiro login, ele será enviado ao Suporte ADM.";
            await carregar();
        } catch (erro) { porId("mensagemUsuario").textContent = erro.message; }
    });

    porId("atualizarPerfis").addEventListener("click", carregar);
    carregar();
})();
