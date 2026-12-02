var database = require("../database/config");

function abrir(titulo, descricao, categoria, idUsuario) {
    var instrucaoSql = `
        INSERT INTO chamados (titulo, descricao, detalhe, categoria, fkUsuario)
        VALUES (?, ?, ?, ?, ?);
    `;

    // O detalhe do atendimento ainda está vazio quando o usuário abre o chamado.
    return database.executar(instrucaoSql, [titulo, descricao, "", categoria, idUsuario]);
}

function listar(idUsuario) {
    var instrucaoSql = `
        SELECT idChamado, titulo, sts, dtAbertura, dtAtualizacao, dtFechamento
        FROM chamados
        WHERE fkUsuario = ?
        ORDER BY dtAbertura DESC, idChamado DESC
        LIMIT 5;
    `;

    return database.executar(instrucaoSql, [idUsuario]);
}

function listarTodos() {
    return database.executar(`
        SELECT c.idChamado, c.titulo, c.descricao, c.categoria, c.sts,
               c.dtAbertura, c.dtAtualizacao, c.dtFechamento, c.fkUsuario,
               u.nome AS solicitante, u.email AS emailSolicitante
        FROM chamados c JOIN usuario u ON u.idUsuario = c.fkUsuario
        ORDER BY c.dtAbertura DESC, c.idChamado DESC`, []);
}

function obter(idChamado) {
    return database.executar(`SELECT idChamado, sts, dtAbertura, dtAtualizacao, dtFechamento
        FROM chamados WHERE idChamado = ?`, [idChamado]);
}

function atualizarStatus(idChamado, status) {
    // Fechar registra a data uma vez. Reabrir (1/2/3) limpa o fechamento anterior.
    // Repetir o mesmo status não altera datas. A abertura nunca é modificada.
    return database.executar(`
        UPDATE chamados SET
            dtFechamento = CASE WHEN ? = 4 THEN NOW() ELSE NULL END,
            sts = ?, dtAtualizacao = NOW()
        WHERE idChamado = ? AND sts <> ?`, [status, status, idChamado, status]);
}

function excluir(idChamado) {
    return database.executar("DELETE FROM chamados WHERE idChamado = ?", [idChamado]);
}

module.exports = {
    abrir,
    listar,
    listarTodos,
    obter,
    atualizarStatus,
    excluir
};
