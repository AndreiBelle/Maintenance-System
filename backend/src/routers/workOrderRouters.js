const express = require('express');
const router = express.Router();
const { getAllWorkOrders, createWorkOrder, editWorkOrder, updateWorkOrderStatus, getWorkOrderById } = require("../controllers/workOrderController");
const { authenticateToken } = require("../middlewares/authenticateToken");
const { authorizeRoles } = require("../middlewares/authorizeRoles");

router.use(authenticateToken);

router.get('/', getAllWorkOrders);
router.post('/', authorizeRoles("admin", "editor", "technician"), createWorkOrder);
router.put('/:id', authorizeRoles("admin", "editor", "technician"), editWorkOrder);
router.patch('/:id/status', authorizeRoles("admin", "editor", "technician"), updateWorkOrderStatus);
router.get('/:id', getWorkOrderById);

module.exports = router;
