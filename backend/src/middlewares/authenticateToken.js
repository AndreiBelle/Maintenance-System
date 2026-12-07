// Importa a instância de autenticação do Firebase Admin SDK para validar tokens enviados pelo cliente.
const { firebaseAdminAuth } = require('../firebaseAdmin');

// Lista de perfis de acesso aceitos pelo sistema, do mais permissivo ao mais restrito.
const VALID_ROLES = ["admin", "editor", "viewer"];

// Middleware assíncrono que verifica se a requisição possui um token válido antes de seguir para a rota.
async function authenticateToken(req, res, next) {
    // Lê o cabeçalho Authorization da requisição HTTP, onde o token costuma ser enviado.
    const authorization = req.headers.authorization;

    // Verifica se o cabeçalho existe e começa com "Bearer ", padrão usado para enviar tokens de acesso.
    if(!authorization || !authorization.startsWith("Bearer ")){
        // Se faltar ou estiver fora do padrão, bloqueia a requisição com status 401 (não autorizado).
        return res.status(401).json({
            message: "Autenticação necessária."
        });
    }

    // Remove o prefixo "Bearer " para isolar apenas o valor do token enviado.
    const idToken = authorization.slice("Bearer ".length);

    try{
        // Valida o token no Firebase; o segundo argumento `true` exige checar se a sessão foi revogada.
        const decodeToken = await firebaseAdminAuth.verifyIdToken(idToken, true);

        // Anexa os dados essenciais do usuário em `req.user` para que rotas e controllers possam usá-los.
        req.user = {
            uid: decodeToken.uid,
            email: decodeToken.email,
            // Usa o perfil do token se for válido, ou assume `"viewer"` por segurança caso contrário.
            role: VALID_ROLES.includes(decodeToken.role) ? decodeToken.role : "viewer"
        };

        // Libera a passagem da requisição para o próximo middleware ou controller.
        next();
    } catch (err) {
        // Registra apenas o código do erro no console se a verificação do token falhar.
        console.error("Falha na validação do token: ", err.code);

        // Retorna status 401 informando que o token é inválido, expirou ou foi revogado.
        return res.status(401).json({message: "Sessão inválida ou expirada."})
    }
}

// Exporta o middleware `authenticateToken` para proteger as rotas da aplicação.
module.exports = {
    authenticateToken
}