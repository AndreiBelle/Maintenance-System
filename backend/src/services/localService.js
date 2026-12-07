// Importa a instância do Prisma Client para realizar consultas e operações na tabela de locais.
const prisma = require('../database/prisma');

// Busca todos os locais cadastrados, ordenando do mais recente para o mais antigo pelo `id`.
const getAllLocals = async () => {
    // Executa a busca de múltiplos registros na tabela `local` e aguarda o retorno.
    return await prisma.local.findMany({
        // Ordena os resultados em ordem decrescente (`desc`) pelo campo `id`.
        orderBy: { id: "desc" }
    });
};

// Busca um único local específico a partir do seu `id`.
const getLocalById = async (id) => {
    // Consulta na tabela `local` um registro único correspondente ao `id` informado.
    return await prisma.local.findUnique({
        where: {
            // Converte o `id` para número para bater com o tipo da chave primária no banco.
            id: Number(id)
        }
    });
};

// Valida os campos obrigatórios e cadastra um novo local no banco de dados.
const createLocal = async (data) => {
    // Extrai os campos `cep`, `city`, `state`, `nameLocation` e `sector` do objeto `data`.
    const { cep, city, state, nameLocation, sector } = data;

    // Verifica se algum dos campos obrigatórios não foi preenchido.
    if (!cep || !city || !state || !nameLocation || !sector) {
        // Cria um erro com mensagem explicativa e define o status HTTP 400 (requisição inválida).
        const error = new Error("Dados marcados com * são obrigatórios!");
        error.statusCode = 400;
        // Lança o erro para interromper o cadastro e ser tratado pelo controller.
        throw error;
    }

    // Cria e retorna o novo registro de local na tabela `local`.
    return await prisma.local.create({
        // Passa os dados recebidos para serem salvos no banco.
        data
    });
};

// Atualiza os dados de um local existente com base no `id` informado.
const updateLocal = async (id, data) => {
    // Executa a atualização na tabela `local` e retorna o registro alterado.
    return await prisma.local.update({
        // Localiza o local convertendo o `id` para número.
        where: { id: Number(id) },
        // Aplica os novos dados enviados no registro encontrado.
        data
    });
};

// Remove um local do banco de dados a partir do seu `id`.
const deleteLocal = async (id) => {
    // Exclui o registro da tabela `local` correspondente ao `id` convertido para número.
    return await prisma.local.delete({
        where: {
            id: Number(id)
        }
    });
};

// Exporta todas as funções do serviço de locais para serem usadas pelo controller.
module.exports = { getAllLocals, getLocalById, createLocal, updateLocal, deleteLocal };