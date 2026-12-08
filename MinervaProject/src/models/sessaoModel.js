var database = require("../database/config");

async function criar(tokenHash, idUsuario, minutos) {
    await database.executar("DELETE FROM sessaoUsuario WHERE dtExpiracao <= NOW()", []);
    return database.executar(
        "INSERT INTO sessaoUsuario (tokenHash, fkUsuario, dtExpiracao) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))",
        [tokenHash, idUsuario, minutos]
    );
}

function obter(tokenHash) {
    // Perfil e situação são sempre os atuais no MySQL, nunca os enviados pelo navegador.
    return database.executar(`
        SELECT u.idUsuario, u.nome, u.email, u.telefone, u.foto, u.sts,
               p.idPerfil, p.nome AS perfil
        FROM sessaoUsuario s JOIN usuario u ON u.idUsuario = s.fkUsuario
        JOIN perfil p ON p.idPerfil = u.fkPerfil
        WHERE s.tokenHash = ? AND s.dtExpiracao > NOW()`, [tokenHash]);
}

function encerrar(tokenHash) {
    return database.executar("DELETE FROM sessaoUsuario WHERE tokenHash = ?", [tokenHash]);
}

function encerrarDoUsuario(idUsuario, manterHash = "") {
    return database.executar("DELETE FROM sessaoUsuario WHERE fkUsuario = ? AND tokenHash <> ?", [idUsuario, manterHash]);
}

module.exports = { criar, obter, encerrar, encerrarDoUsuario };
