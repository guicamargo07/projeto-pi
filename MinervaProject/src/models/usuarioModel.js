var database = require("../database/config");

function autenticar(email, senha) {
    return database.executar(`
        SELECT idUsuario, nome, email, telefone, foto, sts, perfil
        FROM usuario WHERE email = ? AND senha = ?`, [email, senha]);
}

function cadastrar(nome, email, senha) {
    // O cadastro público nunca aceita perfil ou situação enviados pelo cliente.
    return database.executar("INSERT INTO usuario (nome, email, senha, sts, perfil) VALUES (?, ?, ?, 1, 'comum')", [nome, email, senha]);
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

module.exports = { cadastrar, autenticar, updateFoto, updateEmail, updateTelefone, updateNome, updateSenha, deletar };