const express = require('express');
const router = express.Router();
const {
    getAllTechnicians,
    createTechnician,
    deleteTechnician,
    editTechnician,
    getTechnicianById
} = require("../controllers/technicianController");
const { authenticateToken } = require("../middlewares/authenticateToken");
const { authorizeRoles } = require("../middlewares/authorizeRoles");

router.use(authenticateToken);

router.get('/', getAllTechnicians);
router.post('/', authorizeRoles("admin", "editor"), createTechnician);
router.delete('/:id', authorizeRoles("admin", "editor"), deleteTechnician);
router.put('/:id', authorizeRoles("admin", "editor"), editTechnician);
router.get('/:id', getTechnicianById);

module.exports = router;
