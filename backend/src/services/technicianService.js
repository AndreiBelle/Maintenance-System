// Importa a instância configurada do Prisma Client para acessar a tabela de técnicos no banco de dados.
const prisma = require('../database/prisma');

// Lista de status permitidos para o cadastro e atualização de técnicos.
const validStatuses = ['Ativo', 'Inativado'];

// Busca todos os técnicos cadastrados, ordenando do ID mais recente para o mais antigo.
const getAllTechnicians = async () => {
    // Executa a busca de múltiplos registros na tabela `technicians` e aguarda o retorno.
    return await prisma.technicians.findMany({
        // Ordena os resultados em ordem decrescente (`desc`) de acordo com o campo `id`.
        orderBy: { id: "desc" }
    });
};

// Busca um único técnico específico a partir do seu `id`.
const getTechnicianById = async (id) => {
    // Consulta na tabela `technicians` um registro único que corresponda ao `id` informado.
    return await prisma.technicians.findUnique({
        // Converte o `id` para número para bater com o tipo da chave primária no banco.
        where: { id: Number(id) }
    });
};

// Valida os campos obrigatórios e o status antes de cadastrar um novo técnico no banco.
const createTechnician = async (data) => {
    // Extrai `name`, `status`, `phone`, `email` e `specialty` do objeto `data` recebido.
    const { name, status, phone, email, specialty } = data;

    // Verifica se algum dos cinco campos obrigatórios não foi preenchido.
    if (!name || !status || !phone || !email || !specialty) {
        // Cria um erro com mensagem explicativa e define o status HTTP 400 (requisição inválida).
        const error = new Error("Nome, telefone, e-mail, especialidade e status são obrigatórios.");
        error.statusCode = 400;
        // Lança o erro para interromper o cadastro e ser tratado pelo controller.
        throw error;
    }

    // Garante que o `status` informado esteja dentro da lista de valores permitidos (`Ativo` ou `Inativado`).
    if (!validStatuses.includes(status)) {
        // Cria um erro informando os status aceitos e atribui status HTTP 400.
        const error = new Error("O status deve ser Ativo ou Inativado.");
        error.statusCode = 400;
        // Lança o erro para impedir o salvamento com status inválido.
        throw error;
    }

    // Cria e retorna o novo registro de técnico na tabela `technicians`.
    return await prisma.technicians.create({ data });
};

// Valida os dados recebidos (incluindo formato de e-mail e status) e atualiza um técnico pelo `id`.
const updateTechnician = async (id, data) => {
    // Extrai `name`, `status`, `phone`, `email` e `specialty` do objeto `data` enviado para atualização.
    const { name, status, phone, email, specialty } = data;

    // Verifica se algum campo obrigatório está ausente ou vazio.
    if (!name || !status || !phone || !email || !specialty) {
        // Cria um erro de validação com mensagem explicativa e status HTTP 400.
        const error = new Error("Nome, telefone, e-mail, especialidade e status são obrigatórios.");
        error.statusCode = 400;
        // Lança o erro para cancelar a atualização.
        throw error;
    }

    // Testa o `email` contra uma expressão regular para checar se segue um formato básico válido (`texto@dominio.extensão`).
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        // Cria um erro informando e-mail inválido e define status HTTP 400.
        const error = new Error("Informe um e-mail válido.");
        error.statusCode = 400;
        // Lança o erro para impedir a atualização com e-mail mal formatado.
        throw error;
    }

    // Confere se o `status` está entre os valores permitidos (`Ativo` ou `Inativado`).
    if (!validStatuses.includes(status)) {
        // Cria um erro explicando os status válidos com status HTTP 400.
        const error = new Error("O status deve ser Ativo ou Inativado.");
        error.statusCode = 400;
        // Lança o erro para bloquear a atualização com status inválido.
        throw error;
    }

    // Atualiza o registro do técnico correspondente ao `id` e retorna o resultado.
    return await prisma.technicians.update({
        // Localiza o técnico convertendo o `id` para número.
        where: { id: Number(id) },
        // Aplica os novos dados enviados no registro encontrado.
        data
    });
};

// Exclui um técnico pelo `id`, tratando conflito caso ele esteja vinculado a ordens de serviço.
const deleteTechnician = async (id) => {
    try {
        // Tenta remover o registro correspondente ao `id` convertido para número.
        return await prisma.technicians.delete({
            where: { id: Number(id) }
        });
    } catch (err) {
        // Se o Prisma retornar `P2003` (violação de chave estrangeira), bloqueia a exclusão com status 409 (conflito).
        if (err.code === 'P2003') {
            const error = new Error('Não é possível excluir um técnico vinculado a ordens de serviço.');
            error.statusCode = 409;
            throw error;
        }
        // Para outros erros inesperados, relança o erro original.
        throw err;
    }
};

// Exporta todas as funções do serviço de técnicos para serem usadas pelo controller.
module.exports = {
    getAllTechnicians,
    getTechnicianById,
    createTechnician,
    updateTechnician,
    deleteTechnician
};