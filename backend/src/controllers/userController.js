// Importa a camada de serviço que gerencia usuários e permissões (provavelmente integrada ao Firebase Auth).
const userService = require("../services/userService");

// Retorna os dados básicos do usuário autenticado atualmente (`uid`, `email` e `role`) vindos do token.
function getMe(req, res) {
    // Extrai as informações do usuário que foram anexadas em `req.user` pelo middleware de autenticação.
    const { uid, email, role } = req.user;
    // Envia esses dados de volta ao cliente no formato JSON com status padrão 200 (OK).
    res.json({ uid, email, role });
}

// Função assíncrona que busca e retorna a lista de usuários cadastrados no sistema.
async function listUsers(req, res) {
    try {
        // Chama o serviço para listar os usuários e envia o resultado em JSON.
        res.json(await userService.listUsers());
    } catch (error) {
        // Registra o código ou a mensagem do erro no console para facilitar a depuração.
        console.error("Erro ao listar usuários:", error.code || error.message);
        // Retorna status 500 (erro interno) com mensagem amigável em JSON.
        res.status(500).json({ message: "Erro ao listar usuários." });
    }
}

// Função assíncrona que valida os dados e cria uma nova conta de usuário.
async function createUser(req, res) {
    // Pega `email` e `password` do corpo da requisição (ou de um objeto vazio caso `req.body` não exista).
    const { email, password } = req.body || {};
    // Define o perfil (`role`) enviado ou usa `"viewer"` como padrão caso não seja informado.
    const role = req.body && req.body.role !== undefined ? req.body.role : "viewer";

    // Valida se e-mail não está vazio, senha tem ao menos 6 caracteres e o perfil está na lista permitida.
    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || password.length < 6 || !userService.VALID_ROLES.includes(role)) {
        // Se algum dado for inválido, retorna status 400 (requisição inválida) explicando o requisito.
        return res.status(400).json({
            message: "Informe um e-mail, uma senha com pelo menos 6 caracteres e um perfil válido."
        });
    }

    try {
        // Chama o serviço passando o e-mail sem espaços extras nas pontas, a senha e o perfil escolhido.
        const user = await userService.createUser(email.trim(), password, role);
        // Retorna status 201 (criado) com os dados do novo usuário cadastrado.
        res.status(201).json(user);
    } catch (error) {
        // Se o e-mail já existir no serviço de autenticação, retorna conflito (status 409).
        if (error.code === "auth/email-already-exists") {
            return res.status(409).json({ message: "Já existe uma conta com este e-mail." });
        }
        // Se o provedor de auth rejeitar formato de e-mail ou senha fraca/inválida, retorna status 400.
        if (error.code === "auth/invalid-email" || error.code === "auth/invalid-password"
            || error.code === "auth/weak-password") {
            return res.status(400).json({ message: "E-mail ou senha inválidos." });
        }
        // Para outros erros inesperados, registra no console e responde com status 500.
        console.error("Erro ao criar usuário:", error.code || error.message);
        res.status(500).json({ message: "Erro ao criar usuário." });
    }
}

// Função assíncrona que altera o perfil de acesso (`role`) de um usuário específico pelo `uid`.
async function updateUserRole(req, res) {
    // Captura o identificador do usuário (`uid`) vindo dos parâmetros da URL.
    const { uid } = req.params;
    // Captura o novo perfil (`role`) enviado no corpo da requisição.
    const role = req.body && req.body.role;

    // Verifica se `role` é um texto válido dentro da lista de perfis aceitos pelo sistema.
    if (typeof role !== "string" || !userService.VALID_ROLES.includes(role)) {
        return res.status(400).json({
            message: "Perfil inválido. Use admin, editor ou viewer."
        });
    }
    // Impede que o usuário logado remova o próprio perfil de `"admin"` e perca acesso administrativo.
    if (uid === req.user.uid && role !== "admin") {
        return res.status(400).json({
            message: "Você não pode remover seu próprio perfil de administrador."
        });
    }

    try {
        // Atualiza o perfil do usuário no serviço e retorna o usuário atualizado em JSON.
        res.json(await userService.setUserRole(uid, role));
    } catch (error) {
        // Se o `uid` não corresponder a nenhum usuário, retorna status 404 (não encontrado).
        if (error.code === "auth/user-not-found") {
            return res.status(404).json({ message: "Usuário não encontrado." });
        }
        // Se o formato do identificador de usuário for inválido, retorna status 400.
        if (error.code === "auth/invalid-uid") {
            return res.status(400).json({ message: "Identificador de usuário inválido." });
        }
        // Registra falhas inesperadas e devolve status 500 ao cliente.
        console.error("Erro ao atualizar perfil do usuário:", error.code || error.message);
        res.status(500).json({ message: "Erro ao atualizar perfil do usuário." });
    }
}

// Função assíncrona que ativa ou inativa (`disabled`) a conta de um usuário pelo `uid`.
async function updateUserStatus(req, res) {
    // Pega o `uid` do usuário alvo a partir dos parâmetros da rota.
    const { uid } = req.params;
    // Pega a flag booleana `disabled` (`true` para inativar, `false` para ativar) do corpo da requisição.
    const { disabled } = req.body || {};

    // Garante que `disabled` seja realmente um booleano (`true` ou `false`).
    if (typeof disabled !== "boolean") {
        return res.status(400).json({ message: "O status deve ser ativo ou inativo." });
    }
    // Impede que o usuário logado inative a própria conta enquanto está usando o sistema.
    if (uid === req.user.uid && disabled) {
        return res.status(400).json({ message: "Você não pode inativar sua própria conta." });
    }

    try {
        // Quando o pedido for para inativar (`disabled === true`), verifica se não sobraria nenhum admin ativo.
        if (disabled) {
            // Busca todos os usuários para inspecionar a situação atual das contas.
            const users = await userService.listUsers();
            // Localiza o usuário que terá o status alterado.
            const targetUser = users.find(user => user.uid === uid);
            // Filtra todos os administradores que ainda estão ativos no sistema.
            const activeAdmins = users.filter(user => user.role === "admin" && !user.disabled);
            // Bloqueia a ação se o alvo for o último administrador ativo, evitando deixar o sistema sem admin.
            if (targetUser && !targetUser.disabled && targetUser.role === "admin"
                && activeAdmins.length <= 1) {
                return res.status(400).json({
                    message: "Não é possível inativar o último administrador ativo."
                });
            }
        }

        // Aplica a alteração de status no serviço e retorna os dados atualizados do usuário em JSON.
        res.json(await userService.setUserDisabled(uid, disabled));
    } catch (error) {
        // Retorna status 404 caso o usuário não exista no serviço de autenticação.
        if (error.code === "auth/user-not-found") {
            return res.status(404).json({ message: "Usuário não encontrado." });
        }
        // Retorna status 400 caso o `uid` tenha formato inválido.
        if (error.code === "auth/invalid-uid") {
            return res.status(400).json({ message: "Identificador de usuário inválido." });
        }
        // Registra outros erros no console e retorna status 500.
        console.error("Erro ao atualizar status do usuário:", error.code || error.message);
        res.status(500).json({ message: "Erro ao atualizar status do usuário." });
    }
}

// Exporta todas as funções de controle de usuários para serem usadas nas rotas.
module.exports = { getMe, listUsers, createUser, updateUserRole, updateUserStatus };