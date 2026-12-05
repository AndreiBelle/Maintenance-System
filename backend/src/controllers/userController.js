const userService = require("../services/userService");

function getMe(req, res) {
    const { uid, email, role } = req.user;
    res.json({ uid, email, role });
}

async function listUsers(req, res) {
    try {
        res.json(await userService.listUsers());
    } catch (error) {
        console.error("Erro ao listar usuários:", error.code || error.message);
        res.status(500).json({ message: "Erro ao listar usuários." });
    }
}

async function createUser(req, res) {
    const { email, password } = req.body || {};
    const role = req.body && req.body.role !== undefined ? req.body.role : "viewer";

    if (typeof email !== "string" || !email.trim()
        || typeof password !== "string" || password.length < 6
        || !userService.VALID_ROLES.includes(role)) {
        return res.status(400).json({
            message: "Informe um e-mail, uma senha com pelo menos 6 caracteres e um perfil válido."
        });
    }

    try {
        const user = await userService.createUser(email.trim(), password, role);
        res.status(201).json(user);
    } catch (error) {
        if (error.code === "auth/email-already-exists") {
            return res.status(409).json({ message: "Já existe uma conta com este e-mail." });
        }
        if (error.code === "auth/invalid-email" || error.code === "auth/invalid-password"
            || error.code === "auth/weak-password") {
            return res.status(400).json({ message: "E-mail ou senha inválidos." });
        }
        console.error("Erro ao criar usuário:", error.code || error.message);
        res.status(500).json({ message: "Erro ao criar usuário." });
    }
}

async function updateUserRole(req, res) {
    const { uid } = req.params;
    const role = req.body && req.body.role;

    if (typeof role !== "string" || !userService.VALID_ROLES.includes(role)) {
        return res.status(400).json({
            message: "Perfil inválido. Use admin, editor ou viewer."
        });
    }
    if (uid === req.user.uid && role !== "admin") {
        return res.status(400).json({
            message: "Você não pode remover seu próprio perfil de administrador."
        });
    }

    try {
        res.json(await userService.setUserRole(uid, role));
    } catch (error) {
        if (error.code === "auth/user-not-found") {
            return res.status(404).json({ message: "Usuário não encontrado." });
        }
        if (error.code === "auth/invalid-uid") {
            return res.status(400).json({ message: "Identificador de usuário inválido." });
        }
        console.error("Erro ao atualizar perfil do usuário:", error.code || error.message);
        res.status(500).json({ message: "Erro ao atualizar perfil do usuário." });
    }
}

async function updateUserStatus(req, res) {
    const { uid } = req.params;
    const { disabled } = req.body || {};

    if (typeof disabled !== "boolean") {
        return res.status(400).json({ message: "O status deve ser ativo ou inativo." });
    }
    if (uid === req.user.uid && disabled) {
        return res.status(400).json({ message: "Você não pode inativar sua própria conta." });
    }

    try {
        if (disabled) {
            const users = await userService.listUsers();
            const targetUser = users.find(user => user.uid === uid);
            const activeAdmins = users.filter(user => user.role === "admin" && !user.disabled);
            if (targetUser && !targetUser.disabled && targetUser.role === "admin"
                && activeAdmins.length <= 1) {
                return res.status(400).json({
                    message: "Não é possível inativar o último administrador ativo."
                });
            }
        }

        res.json(await userService.setUserDisabled(uid, disabled));
    } catch (error) {
        if (error.code === "auth/user-not-found") {
            return res.status(404).json({ message: "Usuário não encontrado." });
        }
        if (error.code === "auth/invalid-uid") {
            return res.status(400).json({ message: "Identificador de usuário inválido." });
        }
        console.error("Erro ao atualizar status do usuário:", error.code || error.message);
        res.status(500).json({ message: "Erro ao atualizar status do usuário." });
    }
}

module.exports = { getMe, listUsers, createUser, updateUserRole, updateUserStatus };
