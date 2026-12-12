// Função fábrica que recebe os perfis permitidos (ex.: "admin", "editor") e retorna um middleware do Express.
function authorizeRoles(...allowedRoles) {
    // Retorna o middleware que será executado quando uma requisição chegar à rota protegida.
    return (req, res, next) => {
        // Verifica se existe um usuário autenticado (`req.user`) e se o perfil dele está na lista permitida.
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            console.log(req.user)
            // Se não estiver autenticado ou não tiver permissão, bloqueia com status 403 (proibido).
            return res.status(403).json({
                message: "Você não tem permissão para realizar esta ação."
            });
        }
        // Se o perfil for permitido, libera a requisição para o próximo middleware ou controller.
        next();
    };
}

// Exporta a função `authorizeRoles` para controlar permissões nas rotas da aplicação.
module.exports = { authorizeRoles };