// Importa a camada de serviço que contém as regras de negócio e acesso a dados de locais.
const localService = require('../services/localService');

// Controller assíncrono para listar todos os locais cadastrados.
const getAllLocals = async (req, res) => {
    try {
        // Chama o serviço para buscar todos os locais e aguarda o retorno.
        const locals = await localService.getAllLocals();
        // Envia a lista de locais em formato JSON com status padrão 200 (OK).
        res.json(locals);
    } catch (err) {
        // Registra o erro detalhado no console do servidor para depuração.
        console.error("Deu erro ao buscar locais: ", err);
        // Retorna status 500 (erro interno) com mensagem de erro em JSON.
        res.status(500).json({ message: "erro ao buscar locais" });
    }
};

// Controller assíncrono para cadastrar um novo local.
const createLocal = async (req, res) => {
    try {
        // Envia os dados recebidos no corpo da requisição (req.body) para o serviço criar o local.
        await localService.createLocal(req.body);
        // Retorna status 201 (criado) confirmando que o cadastro deu certo.
        return res.status(201).json({ message: "Local cadastrado com sucesso!" });
    } catch (err) {
        // Se o erro tiver um statusCode definido, devolve esse código HTTP e a mensagem do erro.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Para erros sem statusCode, retorna status 500 anexando o detalhe do erro na mensagem.
        return res.status(500).json({ message: "Erro ao processar os dados, por favor tente novamente mais tarde." + err });
    }
};

// Controller assíncrono para excluir um local pelo ID informado na URL.
const deleteLocal = async (req, res) => {
    try {
        // Solicita ao serviço a remoção do local correspondente ao parâmetro `id`.
        await localService.deleteLocal(req.params.id);
        // Retorna status 204 (sem conteúdo) indicando sucesso na exclusão sem corpo de resposta.
        return res.status(204).send();
    } catch (err) {
        // Registra o erro no console caso a exclusão falhe.
        console.error("Erro ao deletar local: ", err);
        // Retorna status 500 informando que ocorreu erro ao deletar o local.
        return res.status(500).json({ message: "Erro ao deletar local" });
    }
};

// Controller assíncrono para atualizar os dados de um local existente pelo ID.
const editLocal = async (req, res) => {
    try {
        // Passa o ID da URL (req.params.id) e os novos dados (req.body) para o serviço atualizar.
        await localService.updateLocal(req.params.id, req.body);
        // Retorna status 204 (sem conteúdo) confirmando que a atualização foi concluída.
        return res.status(204).send();
    } catch (err) {
        // Em caso de falha, retorna status 400 (requisição inválida) convertendo o erro para texto.
        return res.status(400).json({ message: `${err}` });
    }
};

// Controller assíncrono para buscar um local específico pelo ID da URL.
const getLocalById = async (req, res) => {
    try {
        // Consulta o serviço passando o ID recebido em `req.params.id`.
        const local = await localService.getLocalById(req.params.id);

        // Se nenhum local for encontrado, retorna status 404 (não encontrado).
        if (!local) {
            return res.status(404).json({ message: "Local não encontrado" });
        }

        // Retorna os dados do local encontrado em formato JSON.
        return res.json(local);
    } catch (err) {
        // Registra falhas inesperadas durante a busca no console.
        console.error("Erro ao buscar local: ", err);
        // Retorna status 500 informando que houve erro ao buscar o local.
        return res.status(500).json({ message: "Erro ao buscar local" });
    }
};

// Exporta todas as funções de controller para serem usadas nas rotas de locais.
module.exports = {
    getAllLocals,
    createLocal,
    editLocal,
    deleteLocal,
    getLocalById
};