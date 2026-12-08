function lerUsuarioSessao() {
    try { return JSON.parse(sessionStorage.getItem("usuario")); }
    catch { return null; }
}

async function logout() {
    try {
        const resposta = await fetch("/usuarios/sair", {
            method: "POST", credentials: "same-origin",
            headers: { "Content-Type": "application/json" }, body: "{}"
        });
        if (!resposta.ok) throw new Error("Falha ao encerrar sessão");
        const destino = lerUsuarioSessao()?.perfil === "adm" ? "/pages/usuario/login.html" : "/index.html";
        sessionStorage.removeItem("usuario");
        window.location.replace(destino);
    } catch {
        alert("Não foi possível encerrar a sessão. Verifique a conexão e tente novamente.");
    }
}

(() => {
    const paginasPublicas = ["/", "/index.html", "/pages/usuario/login.html", "/pages/usuario/cadastro.html"];
    const paginaPublica = paginasPublicas.includes(window.location.pathname);
    const paginaAdm = ["/suporteadm.html", "/notificacoesadm.html", "/confignotificacoesadm.html", "/relatoriologs.html"].includes(window.location.pathname.toLowerCase());
    const header = document.getElementById("header");

    function mostrarUsuario(usuario) {
        const foto = /^[a-d]$/.test(usuario.foto) ? usuario.foto : "a";
        const perfil = document.getElementById("fotoPerfilDashboard");
        if (perfil) perfil.src = `/imgs/${foto}.png`;
        if (!header) return;
        header.innerHTML = `
            <div class="logoNav">
                <a href="/index.html" aria-label="Minerva Consulting - início"><img src="/imgs/M__2_-removebg-preview.png" alt="Logo Minerva Consulting"></a>
            </div>
            <nav class="indiceNav">
                <a href="/index.html" class="indiceEspec">Home</a>
                <a href="/index.html#sobre-nos" class="indiceEspec">Sobre nós</a>
                <a href="/index.html#nosso-projeto" class="indiceEspec">Nosso Projeto</a>
                <a href="/index.html#contato" class="indiceEspec">Contate-nos</a>
                <a href="/dashGeral.html" class="indiceEspec">Dashboard</a>
            </nav>
            <div class="loginNav"><div class="perfilDropdown">
                <button class="perfilButton" id="perfilButton" type="button" aria-label="Menu do usuário" aria-expanded="false"><img src="/imgs/${foto}.png" alt="Foto de perfil"></button>
                <div class="dropdownMenu" id="dropdownMenu"><a href="/pages/usuario/configUsu.html">Configurações</a><a href="#" id="logoutButton">Sair</a></div>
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
    if (usuario && usuario.perfil !== "adm") mostrarUsuario(usuario);
    document.getElementById("logoutDashboard")?.addEventListener("click", evento => { evento.preventDefault(); logout(); });

    // O link ADM só é mostrado depois da confirmação do servidor.
    document.querySelectorAll("[data-suporte-adm]").forEach(link => { link.hidden = true; });
    fetch("/usuarios/sessao", { credentials: "same-origin", headers: { Accept: "application/json" }, cache: "no-store" })
        .then(async resposta => {
            if (resposta.status === 401 || resposta.status === 403) {
                sessionStorage.removeItem("usuario");
                if (!paginaPublica) window.location.href = "/pages/usuario/login.html";
                return;
            }
            if (!resposta.ok) return;
            const dados = await resposta.json();
            const atual = { idUsuario: dados.id, nome: dados.nome, email: dados.email, telefone: dados.telefone,
                foto: dados.foto, sts: dados.sts, perfil: dados.perfil };
            sessionStorage.setItem("usuario", JSON.stringify(atual));
            if (dados.perfil === "adm" && !paginaAdm) {
                window.location.replace("/notificacoesAdm.html");
                return;
            }
            if (paginaAdm && dados.perfil !== "adm") {
                window.location.replace("/suporte.html");
                return;
            }
            mostrarUsuario(atual);
            document.querySelectorAll("[data-suporte-adm]").forEach(link => { link.hidden = dados.perfil !== "adm"; });
        }).catch(() => { /* Preserva a interface durante falhas de rede; o servidor mantém a autorização. */ });
})();
