function lerUsuarioSessao() {
    try { return JSON.parse(sessionStorage.getItem("usuario")); }
    catch { return null; }
}

function usuarioRestrito(usuario) {
    return Number(usuario?.idPerfil) > 2 || usuario?.restrito === true;
}

async function logout() {
    try {
        const resposta = await fetch("/usuarios/sair", {
            method: "POST", credentials: "same-origin",
            headers: { "Content-Type": "application/json" }, body: "{}"
        });
        if (!resposta.ok) throw new Error("Falha ao encerrar sessao");
        const destino = lerUsuarioSessao()?.perfil === "adm" ? "/pages/usuario/login.html" : "/index.html";
        sessionStorage.removeItem("usuario");
        window.location.replace(destino);
    } catch {
        alert("Nao foi possivel encerrar a sessao. Verifique a conexao e tente novamente.");
    }
}

(() => {
    const paginasPublicas = ["/", "/index.html", "/pages/usuario/login.html", "/pages/usuario/cadastro.html"];
    const caminhoAtual = window.location.pathname.toLowerCase();
    const paginaPublica = paginasPublicas.includes(window.location.pathname);
    const paginaSuporteAdm = caminhoAtual === "/suporteadm.html";
    const paginasAdm = [
        "/suporteadm.html", "/notificacoesadm.html", "/confignotificacoesadm.html",
        "/relatoriologs.html", "/perfisadm.html"
    ];
    const paginaAdm = paginasAdm.includes(caminhoAtual);
    const header = document.getElementById("header");

    function mostrarUsuario(usuario) {
        const foto = /^[a-d]$/.test(usuario.foto) ? usuario.foto : "a";
        const perfil = document.getElementById("fotoPerfilDashboard");
        if (perfil) perfil.src = `/imgs/${foto}.png`;
        if (!header) return;
        header.innerHTML = `
            <div class="logoNav">
                <a href="/index.html" aria-label="Minerva Consulting - inicio"><img src="/imgs/M__2_-removebg-preview.png" alt="Logo Minerva Consulting"></a>
            </div>
            <nav class="indiceNav">
                <a href="/index.html" class="indiceEspec">Home</a>
                <a href="/index.html#sobre-nos" class="indiceEspec">Sobre nos</a>
                <a href="/index.html#nosso-projeto" class="indiceEspec">Nosso Projeto</a>
                <a href="/index.html#contato" class="indiceEspec">Contate-nos</a>
                <a href="/dashGeral.html" class="indiceEspec">Dashboard</a>
            </nav>
            <div class="loginNav"><div class="perfilDropdown">
                <button class="perfilButton" id="perfilButton" type="button" aria-label="Menu do usuario" aria-expanded="false"><img src="/imgs/${foto}.png" alt="Foto de perfil"></button>
                <div class="dropdownMenu" id="dropdownMenu"><a href="/pages/usuario/configUsu.html">Configuracoes</a><a href="#" id="logoutButton">Sair</a></div>
            </div></div>`;
        const botao = document.getElementById("perfilButton");
        const dropdown = header.querySelector(".perfilDropdown");
        botao.addEventListener("click", evento => {
            evento.stopPropagation();
            botao.setAttribute("aria-expanded", String(dropdown.classList.toggle("aberto")));
        });
        document.getElementById("logoutButton").addEventListener("click", evento => { evento.preventDefault(); logout(); });
        document.addEventListener("click", () => {
            dropdown.classList.remove("aberto");
            botao.setAttribute("aria-expanded", "false");
        });
    }

    const usuario = lerUsuarioSessao();
    if (usuario) mostrarUsuario(usuario);
    document.getElementById("logoutDashboard")?.addEventListener("click", evento => { evento.preventDefault(); logout(); });

    document.querySelectorAll("[data-suporte-adm]").forEach(link => { link.hidden = true; });
    document.querySelectorAll("[data-adm-only]").forEach(link => { link.hidden = true; });
    fetch("/usuarios/sessao", { credentials: "same-origin", headers: { Accept: "application/json" }, cache: "no-store" })
        .then(async resposta => {
            if (resposta.status === 401 || resposta.status === 403) {
                sessionStorage.removeItem("usuario");
                if (!paginaPublica) window.location.href = "/pages/usuario/login.html";
                return;
            }
            if (!resposta.ok) return;
            const dados = await resposta.json();
            const atual = {
                idUsuario: dados.id, nome: dados.nome, email: dados.email, telefone: dados.telefone,
                foto: dados.foto, sts: dados.sts, idPerfil: dados.idPerfil, perfil: dados.perfil,
                restrito: dados.restrito
            };
            sessionStorage.setItem("usuario", JSON.stringify(atual));
            if (usuarioRestrito(dados) && !paginaSuporteAdm) {
                window.location.replace("/suporteAdm.html");
                return;
            }
            if (!usuarioRestrito(dados) && dados.perfil !== "adm" && paginaAdm) {
                window.location.replace("/suporte.html");
                return;
            }
            mostrarUsuario(atual);
            document.querySelectorAll("[data-suporte-adm]").forEach(link => { link.hidden = dados.perfil !== "adm"; });
            document.querySelectorAll("[data-adm-only]").forEach(link => { link.hidden = dados.perfil !== "adm"; });
        }).catch(() => { /* O servidor continua sendo a autoridade de acesso. */ });
})();
