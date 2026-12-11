// Importa a instância de autenticação do Firebase Admin SDK para gerenciar contas e permissões de usuários.
const { firebaseAdminAuth } = require("../firebaseAdmin");

// Lista de perfis de acesso válidos no sistema.
const VALID_ROLES = ["admin", "editor", "viewer", "technician"];

// Padroniza um objeto `userRecord` retornado pelo Firebase Auth para o formato esperado pela aplicação.
function toUser(userRecord) {
    // Recupera os `customClaims` (atributos extras/perfis) do usuário, ou um objeto vazio se não existirem.
    const claims = userRecord.customClaims || {};
    // Retorna um objeto limpo com os dados essenciais do usuário e seu perfil normalizado.
    return {
        uid: userRecord.uid,
        email: userRecord.email || null,
        displayName: userRecord.displayName || null,
        // Mantém `claims.role` se for válido; caso contrário, usa `"viewer"` como perfil padrão.
        role: VALID_ROLES.includes(claims.role) ? claims.role : "viewer",
        // Garante que `disabled` seja sempre um booleano (`true` ou `false`).
        disabled: Boolean(userRecord.disabled)
    };
}

// Busca e retorna todos os usuários cadastrados no Firebase Auth, percorrendo todas as páginas se houver muitas contas.
async function listUsers() {
    // Array que vai acumular todos os usuários convertidos.
    const users = [];
    // Token usado para controlar a paginação quando existem mais de 1000 usuários.
    let pageToken;
    // Repete a busca enquanto existir um `pageToken` indicando que há mais páginas de usuários.
    do {
        // Busca um lote de até 1000 usuários no Firebase Auth a partir do `pageToken` atual.
        const result = await firebaseAdminAuth.listUsers(1000, pageToken);
        // Converte cada usuário retornado com `toUser` e adiciona ao array `users`.
        result.users.forEach(userRecord => users.push(toUser(userRecord)));
        // Atualiza o `pageToken` para a próxima página (ou `undefined` se acabou).
        pageToken = result.pageToken;
    } while (pageToken);
    // Retorna a lista completa de usuários.
    return users;
}

// Cria uma nova conta no Firebase Auth, atribui o perfil (`role`) via custom claims e retorna o usuário formatado.
async function createUser(email, password, role) {
    // Cria o usuário no Firebase Auth com o e-mail e a senha informados.
    const userRecord = await firebaseAdminAuth.createUser({ email, password });
    // Salva o `role` dentro dos `customClaims` do usuário, preservando outros claims já existentes.
    await firebaseAdminAuth.setCustomUserClaims(userRecord.uid, {
        ...(userRecord.customClaims || {}),
        role
    });
    // Busca o registro atualizado do usuário no Firebase e retorna no formato padrão da aplicação.
    return toUser(await firebaseAdminAuth.getUser(userRecord.uid));
}

// Atualiza o perfil (`role`) de um usuário existente pelo `uid` e retorna os dados atualizados.
async function setUserRole(uid, role) {
    // Busca o usuário atual no Firebase Auth para ler os `customClaims` existentes.
    const userRecord = await firebaseAdminAuth.getUser(uid);
    // Atualiza os `customClaims` do usuário definindo o novo `role` sem apagar outros claims.
    await firebaseAdminAuth.setCustomUserClaims(uid, {
        ...(userRecord.customClaims || {}),
        role
    });
    // Consulta o usuário novamente após a alteração e retorna o objeto padronizado com `toUser`.
    return toUser(await firebaseAdminAuth.getUser(uid));
}

// Ativa ou desativa (`disabled`) a conta de um usuário no Firebase Auth e retorna o usuário atualizado.
async function setUserDisabled(uid, disabled) {
    // Atualiza a propriedade `disabled` do usuário no Firebase Auth (`true` bloqueia o login, `false` libera).
    await firebaseAdminAuth.updateUser(uid, { disabled });
    // Busca o usuário atualizado e retorna no formato padronizado da aplicação.
    return toUser(await firebaseAdminAuth.getUser(uid));
}

// Exporta as funções e constantes do serviço de usuários para serem utilizadas pelo controller.
module.exports = { VALID_ROLES, listUsers, createUser, setUserRole, setUserDisabled, toUser };