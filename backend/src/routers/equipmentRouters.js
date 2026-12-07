// Importa o framework Express para poder criar um agrupamento modular de rotas.
const express = require('express');

// Cria uma instância de roteador do Express para definir os endpoints de equipamentos separadamente.
const router = express.Router();

// Importa a configuração do Multer responsável por receber e salvar a foto de um equipamento.
const { uploadEquipmentPhoto } = require("../middlewares/configMulter.js");

// Importa as funções do controller que executam a lógica de cada operação com equipamentos.
const { getAllEquipments, createEquipment, deleteEquipment, editEquipment, getEquipmentById } = require("../controllers/equipmentController");

// Importa o middleware que verifica se o usuário está autenticado (ex.: token válido) antes de acessar as rotas.
const { authenticateToken } = require("../middlewares/authenticateToken");

// Importa o middleware que confere se o perfil (role) do usuário tem permissão para a ação.
const { authorizeRoles } = require("../middlewares/authorizeRoles");

// Aplica a autenticação de token em todas as rotas definidas neste arquivo a partir daqui.
router.use(authenticateToken);

// Rota GET '/' (na prática '/equipments'): lista todos os equipamentos cadastrados.
router.get('/', getAllEquipments);
// Rota POST '/': permite apenas 'admin' ou 'editor', recebe uma foto no campo 'photo' e cria um equipamento.
router.post('/', authorizeRoles("admin", "editor"), uploadEquipmentPhoto.single("photo"), createEquipment);
// Rota DELETE '/:id': permite apenas 'admin' ou 'editor' e remove o equipamento correspondente ao 'id' informado.
router.delete('/:id', authorizeRoles("admin", "editor"), deleteEquipment);
// Rota PUT '/:id': permite apenas 'admin' ou 'editor', aceita nova foto em 'photo' e atualiza os dados do equipamento 'id'.
router.put('/:id', authorizeRoles("admin", "editor"), uploadEquipmentPhoto.single("photo"), editEquipment);
// Rota GET '/:id': busca e retorna os detalhes de um equipamento específico pelo seu 'id'.
router.get('/:id', getEquipmentById);

// Exporta o roteador configurado para ser acoplado à aplicação principal no app.js.
module.exports = router;