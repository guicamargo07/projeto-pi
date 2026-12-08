var express = require("express");
var router = express.Router();

var chamadoController = require("../controllers/chamadoController");
var autenticacao = require("../middleware/autenticacao");

router.use(autenticacao.mesmaOrigem, autenticacao.exigirSessao);

router.get("/adm", autenticacao.exigirSuporteAdm, chamadoController.listarTodos);
router.patch("/adm/:idChamado/status", autenticacao.exigirSuporteAdm, chamadoController.atualizarStatus);
router.delete("/adm/:idChamado", autenticacao.exigirSuporteAdm, chamadoController.excluir);
router.get("/listar", autenticacao.exigirUsuarioNormal, chamadoController.listar);

router.post("/abrir", autenticacao.exigirUsuarioNormal, function (req, res) {
    chamadoController.abrir(req, res);
});

router.get("/listar/:idUsuario", autenticacao.exigirUsuarioNormal, function (req, res) {
    chamadoController.listar(req, res);
});

module.exports = router;
