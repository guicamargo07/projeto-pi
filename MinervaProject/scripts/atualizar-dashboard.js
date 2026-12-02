const path = require("node:path");
require("dotenv").config({ path: process.env.MINERVA_ENV_FILE || path.join(__dirname, "..", ".env") });
const database = require("../src/database/config");

async function atualizar() {
    try {
        const consultarAtualizacao = () => database.executar(
            "SELECT DATE_FORMAT(atualizadoEm, '%Y-%m-%d %H:%i:%s.%f') AS atualizadoEm FROM dashboardResumoControle WHERE id = 1");
        const [antes] = await consultarAtualizacao();
        await database.executar("CALL atualizarResumoDashboard()");
        const [depois] = await consultarAtualizacao();
        if (!depois?.atualizadoEm || depois.atualizadoEm === antes?.atualizadoEm) {
            throw new Error("Importação ou atualização em andamento. Tente novamente após sua conclusão.");
        }
        console.log("Resumos do dashboard atualizados em", depois.atualizadoEm);
    } finally {
        await database.fechar();
    }
}

atualizar().catch(erro => {
    console.error("Não foi possível atualizar os resumos:", erro.code || erro.message);
    process.exitCode = 1;
});
