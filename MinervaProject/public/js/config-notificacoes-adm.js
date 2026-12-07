(() => {
    "use strict";
    const chaveResumo = "minervaResumoNotificacoesAtivo";
    const chaveFiltro = "minervaFiltroNotificacoesResultado";
    const controle = document.getElementById("habilitarResumoDiario");
    const filtro = document.getElementById("filtroResumoDiario");
    const estado = document.getElementById("estadoConfiguracaoResumo");
    let habilitadoAnterior = true;
    let filtroAnterior = "todos";

    function atualizarEstado() {
        const descricoesFiltro = {
            todos: "sucessos e erros",
            sucesso: "somente sucessos",
            erro: "somente erros"
        };
        estado.textContent = `${controle.checked ? "Resumo diário habilitado" : "Resumo diário desabilitado"}; filtro: ${descricoesFiltro[filtro.value]}.`;
    }

    function carregarPreferencia() {
        controle.checked = localStorage.getItem(chaveResumo) !== "false";
        const filtroSalvo = localStorage.getItem(chaveFiltro);
        filtro.value = ["todos", "sucesso", "erro"].includes(filtroSalvo) ? filtroSalvo : "todos";
        habilitadoAnterior = controle.checked;
        filtroAnterior = filtro.value;
        atualizarEstado();
    }

    function salvarPreferencia() {
        try {
            localStorage.setItem(chaveResumo, String(controle.checked));
            localStorage.setItem(chaveFiltro, filtro.value);
            habilitadoAnterior = controle.checked;
            filtroAnterior = filtro.value;
            atualizarEstado();
        } catch {
            controle.checked = habilitadoAnterior;
            filtro.value = filtroAnterior;
            estado.textContent = "Não foi possível salvar a configuração neste navegador.";
        }
    }

    controle.addEventListener("change", salvarPreferencia);
    filtro.addEventListener("change", salvarPreferencia);

    carregarPreferencia();
})();
