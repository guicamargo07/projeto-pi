var database = require("../database/config");

function autenticar(email, senha) {
    return database.executar(`
        SELECT u.idUsuario, u.nome, u.email, u.telefone, u.foto, u.sts,
               p.idPerfil, p.nome AS perfil
        FROM usuario u JOIN perfil p ON p.idPerfil = u.fkPerfil
        WHERE u.email = ? AND u.senha = ?`, [email, senha]);
}

function cadastrar(nome, email, senha) {
    // O cadastro publico sempre usa o perfil comum.
    return database.executar("INSERT INTO usuario (nome, email, senha, sts, fkPerfil) VALUES (?, ?, ?, 1, 1)", [nome, email, senha]);
}

function listarPerfis() {
    return database.executar(`
        SELECT p.idPerfil, p.nome,
               COUNT(u.idUsuario) AS usuarios,
               SUM(CASE WHEN u.sts = 1 THEN 1 ELSE 0 END) AS usuariosAtivos
        FROM perfil p LEFT JOIN usuario u ON u.fkPerfil = p.idPerfil
        GROUP BY p.idPerfil, p.nome
        ORDER BY p.idPerfil`, []);
}

function criarPerfil(nome) {
    return database.executar("INSERT INTO perfil (nome) VALUES (?)", [nome]);
}

function atualizarPerfil(idPerfil, nome) {
    return database.executar("UPDATE perfil SET nome = ? WHERE idPerfil = ? AND idPerfil > 2", [nome, idPerfil]);
}

function excluirPerfil(idPerfil) {
    return database.executar("DELETE FROM perfil WHERE idPerfil = ? AND idPerfil > 2", [idPerfil]);
}

function cadastrarComPerfil(nome, email, senha, idPerfil) {
    return database.executar(
        "INSERT INTO usuario (nome, email, senha, sts, fkPerfil) SELECT ?, ?, ?, 1, idPerfil FROM perfil WHERE idPerfil = ? AND idPerfil > 2",
        [nome, email, senha, idPerfil]
    );
}

function updateFoto(id, foto) {
    return database.executar("UPDATE usuario SET foto = ? WHERE idUsuario = ?", [foto, id]);
}
function updateEmail(id, email) {
    return database.executar("UPDATE usuario SET email = ? WHERE idUsuario = ?", [email, id]);
}
function updateTelefone(id, telefone) {
    return database.executar("UPDATE usuario SET telefone = ? WHERE idUsuario = ?", [telefone, id]);
}
function updateNome(id, nome) {
    return database.executar("UPDATE usuario SET nome = ? WHERE idUsuario = ?", [nome, id]);
}
function updateSenha(id, senha) {
    return database.executar("UPDATE usuario SET senha = ? WHERE idUsuario = ?", [senha, id]);
}
function deletar(id) {
    return database.executar("UPDATE usuario SET sts = 0 WHERE idUsuario = ?", [id]);
}

module.exports = {
    cadastrar,
    autenticar,
    listarPerfis,
    criarPerfil,
    atualizarPerfil,
    excluirPerfil,
    cadastrarComPerfil,
    updateFoto,
    updateEmail,
    updateTelefone,
    updateNome,
    updateSenha,
    deletar
};
