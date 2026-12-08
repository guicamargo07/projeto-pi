async function logar() {
    var email = inputEmail.value.trim();
    var senha = inputSenha.value;
    if (!email || !senha) {
        alert("Informe email e senha.");
        return false;
    }
    try {
        var resposta = await fetch("/usuarios/autenticar", {
            method: "POST", credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ emailServer: email, senhaServer: senha })
        });
        var dados = await resposta.json().catch(() => null);
        if (!resposta.ok) {
            alert(dados?.mensagem || (resposta.status === 403
                ? "Esta conta está inativa ou o acesso foi bloqueado pela origem da requisição."
                : "Não foi possível entrar. Tente novamente."));
            return false;
        }
        sessionStorage.setItem("usuario", JSON.stringify({
            idUsuario: dados.id, email: dados.email, nome: dados.nome, telefone: dados.telefone,
            foto: dados.foto, sts: dados.sts, idPerfil: dados.idPerfil, perfil: dados.perfil,
            restrito: dados.restrito
        }));
        window.location.href = dados.perfil === "adm"
            ? "/notificacoesAdm.html"
            : dados.restrito ? "/suporteAdm.html" : "/index.html";
    } catch {
        alert("Não foi possível conectar ao servidor. Tente novamente.");
    }
    return false;
}
