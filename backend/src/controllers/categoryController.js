// Importa a camada de serviço que contém as regras de negócio e acesso a dados de categorias.
const categoryService = require('../services/categoryService');

// Controller assíncrono para listar todas as categorias cadastradas.
const getAllCategories = async (req, res) => {
    try {
        // Chama o serviço para obter todas as categorias e aguarda o resultado.
        const categories = await categoryService.getAllCategories();
        // Retorna a lista de categorias em JSON com status 200 (OK).
        return res.json(categories);
    } catch (err) {
        // Registra o erro no console do servidor para facilitar o diagnóstico.
        console.error("Erro ao buscar categorias: ", err);
        // Retorna status 500 (erro interno) com mensagem de erro em JSON.
        return res.status(500).json({ message: "Erro ao buscar categorias." });
    }
};

// Controller assíncrono para cadastrar uma nova categoria.
const createCategory = async (req, res) => {
    try {
        // Passa os dados recebidos no corpo da requisição (req.body) para o serviço criar a categoria.
        await categoryService.createCategory(req.body);
        // Retorna status 201 (criado) confirmando o cadastro com uma mensagem.
        return res.status(201).json({ message: "Categoria cadastrada com sucesso!" });
    } catch (err) {
        // Se o erro tiver um statusCode definido (ex.: 400 ou 409), retorna esse status e sua mensagem.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Para erros inesperados sem statusCode, registra no console e retorna status 500.
        console.error("Erro ao cadastrar categoria: ", err);
        return res.status(500).json({ message: "Erro ao cadastrar categoria." });
    }
};

// Controller assíncrono para atualizar os dados de uma categoria existente pelo ID.
const editCategory = async (req, res) => {
    try {
        // Envia o ID da URL (req.params.id) e os novos dados (req.body) para o serviço atualizar.
        await categoryService.updateCategory(req.params.id, req.body);
        // Retorna status 204 (sem conteúdo) indicando que a edição foi concluída com sucesso.
        return res.status(204).send();
    } catch (err) {
        // Se houver statusCode no erro, responde com ele e com a mensagem do erro.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Caso contrário, registra o erro no console e retorna status 400 (requisição inválida).
        console.error("Erro ao editar categoria: ", err);
        return res.status(400).json({ message: "Erro ao editar categoria." });
    }
};

// Controller assíncrono para excluir uma categoria pelo ID informado na URL.
const deleteCategory = async (req, res) => {
    try {
        // Solicita ao serviço a remoção da categoria correspondente ao ID recebido.
        await categoryService.deleteCategory(req.params.id);
        // Retorna status 204 (sem conteúdo) confirmando que a exclusão ocorreu.
        return res.status(204).send();
    } catch (err) {
        // Registra o erro no console caso a exclusão falhe.
        console.error("Erro ao excluir categoria: ", err);
        // Retorna status 500 informando que não foi possível excluir a categoria.
        return res.status(500).json({ message: "Não foi possível excluir a categoria." });
    }
};

// Controller assíncrono para buscar uma categoria específica pelo ID da URL.
const getCategoryById = async (req, res) => {
    try {
        // Consulta o serviço passando o ID recebido em `req.params.id`.
        const category = await categoryService.getCategoryById(req.params.id);

        // Se nenhuma categoria for encontrada, retorna status 404 (não encontrado).
        if (!category) {
            return res.status(404).json({ message: "Categoria não encontrada." });
        }

        // Retorna os dados da categoria encontrada em formato JSON.
        return res.json(category);
    } catch (err) {
        // Registra falhas inesperadas na busca no console do servidor.
        console.error("Erro ao buscar categoria: ", err);
        // Retorna status 500 informando que houve erro ao buscar a categoria.
        return res.status(500).json({ message: "Erro ao buscar categoria." });
    }
};

// Exporta todas as funções de controller para serem ligadas às rotas de categorias.
module.exports = {
    getAllCategories,
    createCategory,
    editCategory,
    deleteCategory,
    getCategoryById
};