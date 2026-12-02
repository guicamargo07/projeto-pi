var express = require("express");
var router = express.Router();

var chamadoController = require("../controllers/chamadoController");
var autenticacao = require("../middleware/autenticacao");

router.use(autenticacao.mesmaOrigem, autenticacao.exigirSessao);

router.get("/adm", autenticacao.exigirAdm, chamadoController.listarTodos);
router.patch("/adm/:idChamado/status", autenticacao.exigirAdm, chamadoController.atualizarStatus);
router.delete("/adm/:idChamado", autenticacao.exigirAdm, chamadoController.excluir);
router.get("/listar", chamadoController.listar);

router.post("/abrir", function (req, res) {
    chamadoController.abrir(req, res);
});

router.get("/listar/:idUsuario", function (req, res) {
    chamadoController.listar(req, res);
});

module.exports = router;
