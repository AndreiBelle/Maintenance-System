// Importa a instância do Prisma Client para realizar consultas e operações no banco de dados.
const prisma = require('../database/prisma');

// Busca todas as categorias cadastradas, ordenando da mais nova para a mais antiga pelo `id`.
const getAllCategories = async () => {
    // Executa a busca de múltiplos registros na tabela `category` e aguarda a resposta.
    return await prisma.category.findMany({
        // Ordena os resultados em ordem decrescente (`desc`) de acordo com o campo `id`.
        orderBy: { id: "desc" }
    });
};

// Busca uma única categoria específica a partir do seu `id`.
const getCategoryById = async (id) => {
    // Consulta na tabela `category` um registro único que corresponda ao `id` informado.
    return await prisma.category.findUnique({
        where: {
            // Garante que o `id` seja tratado como número antes da consulta.
            id: Number(id)
        }
    });
};

// Valida os dados de entrada e cria uma nova categoria no banco de dados.
const createCategory = async (data) => {
    // Extrai `name`, `description` e `preventivePeriodicity` do objeto `data` recebido.
    const { name, description, preventivePeriodicity } = data;

    // Bloqueia a criação caso algum dos três campos obrigatórios esteja vazio ou ausente.
    if (!name || !description || !preventivePeriodicity) {
        // Cria um erro com mensagem clara e define o status HTTP 400 (requisição inválida).
        const error = new Error("Nome, descrição e periodicidade são obrigatórios.");
        error.statusCode = 400;
        // Lança o erro para interromper a função e ser tratado pelo controller.
        throw error;
    }

    // Valida se `preventivePeriodicity` é um inteiro seguro e maior que zero, rejeitando nulos, vazios, booleanos ou textos inválidos.
    if (preventivePeriodicity === null || preventivePeriodicity === '' || typeof preventivePeriodicity === 'boolean' || (typeof preventivePeriodicity === 'string' && preventivePeriodicity.trim() === '') || !Number.isSafeInteger(Number(preventivePeriodicity)) || Number(preventivePeriodicity) <= 0) {
        // Cria um erro explicando a regra da periodicidade e atribui status HTTP 400.
        const error = new Error("Informe a periodicidade em dias usando um número inteiro maior que zero.");
        error.statusCode = 400;
        // Lança o erro para impedir que um valor inválido seja salvo.
        throw error;
    }

    // Insere e retorna o novo registro de categoria salvo na tabela `category`.
    return await prisma.category.create({
        // Repassa os dados recebidos para criação do registro no banco.
        data
    });
};

// Valida os dados de entrada e atualiza uma categoria já existente pelo `id`.
const updateCategory = async (id, data) => {
    // Extrai `name`, `description` e `preventivePeriodicity` do objeto `data` enviado para atualização.
    const { name, description, preventivePeriodicity } = data;

    // Verifica se nome, descrição ou periodicidade estão faltando ou vazios.
    if (!name || !description || !preventivePeriodicity) {
        // Cria um erro de validação com mensagem explicativa e status HTTP 400.
        const error = new Error("Nome, descrição e periodicidade são obrigatórios.");
        error.statusCode = 400;
        // Lança o erro para cancelar a atualização.
        throw error;
    }

    // Garante que a periodicidade seja um número inteiro seguro maior que zero, evitando tipos e valores inválidos.
    if (preventivePeriodicity === null || preventivePeriodicity === '' || typeof preventivePeriodicity === 'boolean' || (typeof preventivePeriodicity === 'string' && preventivePeriodicity.trim() === '') || !Number.isSafeInteger(Number(preventivePeriodicity)) || Number(preventivePeriodicity) <= 0) {
        // Cria um erro informando o formato esperado para a periodicidade com status HTTP 400.
        const error = new Error("Informe a periodicidade em dias usando um número inteiro maior que zero.");
        error.statusCode = 400;
        // Lança o erro para bloquear a atualização com valor inválido.
        throw error;
    }

    // Atualiza o registro da categoria correspondente ao `id` e retorna o resultado.
    return await prisma.category.update({
        // Filtra pelo `id` convertido para número para localizar o registro a ser alterado.
        where: { id: Number(id) },
        // Aplica os novos dados informados no registro encontrado.
        data
    });
};

// Exclui uma categoria do banco de dados com base no `id` informado.
const deleteCategory = async (id) => {
    // Remove o registro da tabela `category` que corresponde ao `id` convertido para número.
    return await prisma.category.delete({
        where: {
            id: Number(id)
        }
    });
};

// Exporta todas as funções do serviço de categorias para serem usadas pelo controller.
module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
};