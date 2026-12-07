// Importa a camada de serviço que contém as regras de negócio e acesso a dados de técnicos.
const technicianService = require('../services/technicianService');

// Controller assíncrono para listar todos os técnicos cadastrados.
const getAllTechnicians = async (req, res) => {
    try {
        // Chama o serviço para buscar todos os técnicos e aguarda o retorno.
        const technicians = await technicianService.getAllTechnicians();
        // Retorna a lista de técnicos em formato JSON com status padrão 200 (OK).
        return res.json(technicians);
    } catch (err) {
        // Registra o erro detalhado no console do servidor para depuração.
        console.error("Erro ao buscar técnicos: ", err);
        // Retorna status 500 (erro interno) com mensagem de erro em JSON.
        return res.status(500).json({ message: "Erro ao buscar técnicos." });
    }
};

// Controller assíncrono para cadastrar um novo técnico.
const createTechnician = async (req, res) => {
    try {
        // Envia os dados recebidos no corpo da requisição (req.body) para o serviço criar o técnico.
        await technicianService.createTechnician(req.body);
        // Retorna status 201 (criado) confirmando que o cadastro deu certo.
        return res.status(201).json({ message: "Técnico cadastrado com sucesso!" });
    } catch (err) {
        // Se o erro tiver um statusCode definido, devolve esse código HTTP e a mensagem do erro.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Para erros inesperados sem statusCode, registra no console e retorna status 500.
        console.error("Erro ao cadastrar técnico: ", err);
        return res.status(500).json({ message: "Erro ao processar os dados do técnico." });
    }
};

// Controller assíncrono para excluir um técnico pelo ID informado na URL.
const deleteTechnician = async (req, res) => {
    try {
        // Solicita ao serviço a remoção do técnico correspondente ao parâmetro `id`.
        await technicianService.deleteTechnician(req.params.id);
        // Retorna status 204 (sem conteúdo) indicando sucesso na exclusão sem corpo de resposta.
        return res.status(204).send();
    } catch (err) {
        // Registra o erro no console caso a exclusão falhe.
        console.error("Erro ao excluir técnico: ", err);
        // Usa o statusCode do erro se existir ou 500 por padrão, retornando a mensagem em JSON.
        return res.status(err.statusCode || 500).json({ message: err.message || "Erro ao excluir técnico." });
    }
};

// Controller assíncrono para atualizar os dados de um técnico existente pelo ID.
const editTechnician = async (req, res) => {
    try {
        // Passa o ID da URL (req.params.id) e os novos dados (req.body) para o serviço atualizar.
        await technicianService.updateTechnician(req.params.id, req.body);
        // Retorna status 204 (sem conteúdo) confirmando que a atualização foi concluída.
        return res.status(204).send();
    } catch (err) {
        // Se o erro tiver um statusCode definido, responde com ele e com a mensagem do erro.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Caso contrário, registra o erro no console e retorna status 400 (requisição inválida).
        console.error("Erro ao editar técnico: ", err);
        return res.status(400).json({ message: "Erro ao editar técnico." });
    }
};

// Controller assíncrono para buscar um técnico específico pelo ID da URL.
const getTechnicianById = async (req, res) => {
    try {
        // Consulta o serviço passando o ID recebido em `req.params.id`.
        const technician = await technicianService.getTechnicianById(req.params.id);

        // Se nenhum técnico for encontrado, retorna status 404 (não encontrado).
        if (!technician) {
            return res.status(404).json({ message: "Técnico não encontrado." });
        }

        // Retorna os dados do técnico encontrado em formato JSON.
        return res.json(technician);
    } catch (err) {
        // Registra falhas inesperadas durante a busca no console.
        console.error("Erro ao buscar técnico: ", err);
        // Retorna status 500 informando que houve erro ao buscar o técnico.
        return res.status(500).json({ message: "Erro ao buscar técnico." });
    }
};

// Exporta todas as funções de controller para serem usadas nas rotas de técnicos.
module.exports = {
    getAllTechnicians,
    createTechnician,
    editTechnician,
    deleteTechnician,
    getTechnicianById
};