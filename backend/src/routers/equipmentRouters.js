const express = require('express');
const router = express.Router();
const { uploadEquipmentPhoto } = require("../middlewares/configMulter.js");
const { getAllEquipments, createEquipment, deleteEquipment, editEquipment, getEquipmentById } = require("../controllers/equipmentController");
const { authenticateToken } = require("../middlewares/authenticateToken");
const { authorizeRoles } = require("../middlewares/authorizeRoles");

router.use(authenticateToken);

router.get('/', getAllEquipments);
router.post('/', authorizeRoles("admin", "editor"), uploadEquipmentPhoto.single("photo"), createEquipment);
router.delete('/:id', authorizeRoles("admin", "editor"), deleteEquipment);
router.put('/:id', authorizeRoles("admin", "editor"), uploadEquipmentPhoto.single("photo"), editEquipment);
router.get('/:id', getEquipmentById);

module.exports = router;