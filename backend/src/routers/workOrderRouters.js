const express = require('express');
const router = express.Router();
const { getAllWorkOrders, createWorkOrder, editWorkOrder, updateWorkOrderStatus, getWorkOrderById } = require("../controllers/workOrderController");
const { authenticateToken } = require("../middlewares/authenticateToken");
const { authorizeRoles } = require("../middlewares/authorizeRoles");

router.use(authenticateToken);

router.get('/', getAllWorkOrders);
router.post('/', authorizeRoles("admin", "editor", "technicians"), createWorkOrder);
router.put('/:id', authorizeRoles("admin", "editor, technicians"), editWorkOrder);
router.patch('/:id/status', authorizeRoles("admin", "editor, technicians"), updateWorkOrderStatus);
router.get('/:id', getWorkOrderById);

module.exports = router;
