// Cache limitado por quantidade e tempo; requisições simultâneas compartilham a consulta.
function criarCache({ ttlMs = 30000, limite = 100, agora = Date.now } = {}) {
    const entradas = new Map();

    function obter(chave, carregar) {
        const atual = entradas.get(chave);
        if (atual && (atual.pendente || atual.expiraEm > agora())) return atual.promessa;
        entradas.delete(chave);
        for (const [id, entrada] of entradas) {
            if (!entrada.pendente && entrada.expiraEm <= agora()) entradas.delete(id);
        }
        while (entradas.size >= limite) entradas.delete(entradas.keys().next().value);

        const entrada = { pendente: true, expiraEm: 0 };
        entrada.promessa = Promise.resolve().then(carregar).then(resultado => {
            entrada.pendente = false;
            entrada.expiraEm = agora() + ttlMs;
            // Cache desativado ainda reúne consultas que estão em andamento.
            if (ttlMs <= 0 && entradas.get(chave) === entrada) entradas.delete(chave);
            return resultado;
        }, erro => {
            if (entradas.get(chave) === entrada) entradas.delete(chave);
            throw erro;
        });
        entradas.set(chave, entrada);
        return entrada.promessa;
    }

    return { obter, limpar: () => entradas.clear() };
}

function chaveConsulta(tipo, filtros = {}) {
    return tipo + ":" + JSON.stringify(Object.entries(filtros)
        .filter(([, valor]) => valor !== undefined).sort(([a], [b]) => a.localeCompare(b)));
}

module.exports = { criarCache, chaveConsulta };
