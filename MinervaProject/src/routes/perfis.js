var express = require("express");
var router = express.Router();

var perfilController = require("../controllers/perfilController");
var autenticacao = require("../middleware/autenticacao");

router.use(autenticacao.mesmaOrigem, autenticacao.exigirSessao, autenticacao.exigirAdm);
router.get("/", perfilController.listar);
router.post("/", perfilController.criar);
router.patch("/:idPerfil", perfilController.renomear);
router.delete("/:idPerfil", perfilController.excluir);
router.post("/:idPerfil/usuarios", perfilController.criarUsuario);

module.exports = router;
