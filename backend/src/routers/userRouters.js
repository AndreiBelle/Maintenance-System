const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middlewares/authenticateToken");
const { authorizeRoles } = require("../middlewares/authorizeRoles");
const {
    getMe,
    listUsers,
    createUser,
    updateUserRole,
    updateUserStatus
} = require("../controllers/userController");

router.use(authenticateToken);

router.get("/me", getMe);
router.get("/", authorizeRoles("admin"), listUsers);
router.post("/", authorizeRoles("admin"), createUser);
router.put("/:uid/role", authorizeRoles("admin"), updateUserRole);
router.patch("/:uid/status", authorizeRoles("admin"), updateUserStatus);

module.exports = router;
