const express = require('express');
const router = express.Router();
const { getAllCategories, createCategory, deleteCategory, editCategory, getCategoryById } = require("../controllers/categoryController");
const { authenticateToken } = require("../middlewares/authenticateToken");
const { authorizeRoles } = require("../middlewares/authorizeRoles");

router.use(authenticateToken);

router.get('/', getAllCategories);
router.post('/', authorizeRoles("admin", "editor"), createCategory);
router.delete('/:id', authorizeRoles("admin", "editor"), deleteCategory);
router.put('/:id', authorizeRoles("admin", "editor"), editCategory);
router.get('/:id', getCategoryById);

module.exports = router;
