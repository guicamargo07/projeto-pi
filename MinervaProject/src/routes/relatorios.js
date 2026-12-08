var express = require("express");
var router = express.Router();

var relatorioLogsController = require("../controllers/relatorioLogsController");
var autenticacao = require("../middleware/autenticacao");

router.use(autenticacao.mesmaOrigem, autenticacao.exigirSessao);
router.post("/logs", autenticacao.exigirAdm, relatorioLogsController.gerarLogs);

module.exports = router;
