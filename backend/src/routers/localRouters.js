const express = require('express');
const router = express.Router();
const { getAllLocals, createLocal, deleteLocal, editLocal, getLocalById } = require("../controllers/localController");
const { authenticateToken } = require("../middlewares/authenticateToken");
const { authorizeRoles } = require("../middlewares/authorizeRoles");

router.use(authenticateToken);

router.get('/', getAllLocals);
router.post('/', authorizeRoles("admin", "editor"), createLocal);
router.delete('/:id', authorizeRoles("admin", "editor"), deleteLocal);
router.put('/:id', authorizeRoles("admin", "editor"), editLocal);
router.get('/:id', getLocalById);

module.exports = router;
