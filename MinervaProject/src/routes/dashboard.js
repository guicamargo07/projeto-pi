var express = require("express");
var router = express.Router();
var dashboardController = require("../controllers/dashboardController");
var autenticacao = require("../middleware/autenticacao");

router.use(autenticacao.mesmaOrigem, autenticacao.exigirSessao, autenticacao.exigirUsuarioNormal);

router.get("/filtros", dashboardController.filtros);
router.get("/geral", dashboardController.geral);
router.get("/retencao", dashboardController.retencao);
router.get("/expansao", dashboardController.expansao);

module.exports = router;
