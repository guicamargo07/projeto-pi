(function () {
    "use strict";

    var nome = document.getElementById("inputNome");
    var email = document.getElementById("inputEmail");
    var senha = document.getElementById("inputSenha");
    var confirmacaoSenha = document.getElementById("inputSenhaConfir");
    var botao = document.getElementById("cadastrarButton");

    async function cadastrar(evento) {
        if (evento) evento.preventDefault();

        var nomeInformado = nome.value.trim();
        var emailInformado = email.value.trim();
        var senhaInformada = senha.value;
        var confirmacaoInformada = confirmacaoSenha.value;

        if (!nomeInformado || !emailInformado || !senhaInformada || !confirmacaoInformada) {
            alert("Preencha todos os campos.");
            return false;
        }
        if (nomeInformado.length <= 1) {
            alert("Informe um nome com pelo menos 2 caracteres.");
            return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInformado)) {
            alert("Informe um email válido.");
            return false;
        }
        if (senhaInformada.length < 9) {
            alert("A senha deve ter pelo menos 9 caracteres.");
            return false;
        }
        if (senhaInformada !== confirmacaoInformada) {
            alert("As senhas não coincidem.");
            return false;
        }

        botao.disabled = true;
        try {
            var resposta = await fetch("/usuarios/cadastrar", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nomeServer: nomeInformado, emailServer: emailInformado, senhaServer: senhaInformada })
            });
            var dados = await resposta.json().catch(function () { return null; });
            if (!resposta.ok) {
                alert((dados && dados.mensagem) || "Não foi possível concluir o cadastro. Tente novamente.");
                return false;
            }
            window.location.assign("./login.html");
            return false;
        } catch {
            alert("Não foi possível conectar ao servidor. Tente novamente.");
            return false;
        } finally {
            botao.disabled = false;
        }
    }

    // Mantém compatibilidade com páginas antigas que ainda chamem a função pelo nome.
    window.cadastrar = cadastrar;
    botao.addEventListener("click", cadastrar);
})();
