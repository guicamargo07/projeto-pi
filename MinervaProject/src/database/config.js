var mysql = require("mysql2/promise");

function inteiroPositivo(valor, padrao) {
    const numero = Number(valor);
    return Number.isSafeInteger(numero) && numero > 0 ? numero : padrao;
}

// CONEXÃO DO BANCO MYSQL SERVER
var mySqlConfig = {
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: inteiroPositivo(process.env.DB_POOL_LIMIT, 10),
    queueLimit: inteiroPositivo(process.env.DB_POOL_QUEUE_LIMIT, 100),
    connectTimeout: 10000,
    enableKeepAlive: true
};

// O pool abre conexões sob demanda e as devolve para reuso após cada consulta.
var pool;

async function executar(instrucao, parametros = []) {

    if (process.env.AMBIENTE_PROCESSO !== "producao" && process.env.AMBIENTE_PROCESSO !== "desenvolvimento") {
        console.log("\nO AMBIENTE (produção OU desenvolvimento) NÃO FOI DEFINIDO EM .env OU dev.env OU app.js\n");
        throw new Error("AMBIENTE NÃO CONFIGURADO EM .env");
    }

    if (!pool) pool = mysql.createPool(mySqlConfig);
    const [resultados] = await pool.query(instrucao, parametros);
    return resultados;
}

async function fechar() {
    if (!pool) return;
    const conexoes = pool;
    pool = undefined;
    await conexoes.end();
}

module.exports = {
    executar,
    fechar
};
