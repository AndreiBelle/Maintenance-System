// Importa a camada de serviço que contém as regras de negócio e acesso a dados de equipamentos.
const equipmentService = require('../services/equipmentService');

// Controller assíncrono para listar todos os equipamentos cadastrados.
const getAllEquipments = async (req,res) => {
    try{
        // Chama o serviço para buscar todos os equipamentos e aguarda a resposta.
        const equipments = await equipmentService.getAllEquipments();
        // Retorna a lista de equipamentos em formato JSON com status padrão 200 (OK).
        res.json(equipments);
    } catch (err) {
        // Registra o erro detalhado no console do servidor para depuração.
        console.error("Deu erro ao buscar equipamentos: ",err);
        // Retorna status 500 (erro interno) com uma mensagem amigável em JSON.
        res.status(500).json({message :"erro ao buscar equipamentos"});
    };
};

// Controller assíncrono para cadastrar um novo equipamento.
const createEquipment = async (req,res) => {
   try {
        // Envia os dados do corpo da requisição (req.body) e o arquivo enviado (req.file) para o serviço.
        const equipment = await equipmentService.createEquipment(req.body, req.file);

        // Retorna status 201 (criado) junto com os dados do equipamento cadastrado.
        return res.status(201).json(equipment);
    } catch (err) {
        // Exibe o erro completo no console indicando que ocorreu no createEquipmentController.
        console.error("Erro no createEquipmentController:", err);
        // Retorna status 500 com a mensagem do erro ou um texto padrão caso não exista.
        return res.status(500).json({
            message: err.message || "Erro ao cadastrar equipamento."
        });
    }

}

// Controller assíncrono para excluir um equipamento pelo ID informado na URL.
const deleteEquipment = async (req, res) => { 
    try {
        // Solicita ao serviço a exclusão do equipamento usando o parâmetro `id` da rota.
        await equipmentService.deleteEquipment(req.params.id);
        // Retorna status 204 (sem conteúdo) indicando que a exclusão deu certo sem corpo de resposta.
        return res.status(204).send();
    } catch (err) {
        // Registra o erro de exclusão no console do servidor.
        console.error("Erro ao excluir equipamento: ", err);
        // Usa o statusCode do erro se existir (ex.: 404) ou 500 por padrão, enviando a mensagem em JSON.
        return res.status(err.statusCode || 500).json({ message: err.message || "Erro ao excluir equipamento." });
    }
}

// Controller assíncrono para editar os dados (e opcionalmente a foto) de um equipamento existente.
const editEquipment = async (req, res) => {
    try {
        // Envia o ID da URL, os novos dados do corpo e o novo arquivo (se houver) para o método update do serviço.
        await equipmentService.update(req.params.id, req.body, req.file);
        // Retorna status 204 (sem conteúdo) confirmando que a atualização foi concluída.
        return res.status(204).send();
    } catch (err) {
        // Retorna o statusCode específico do erro ou 400 (requisição inválida) com a mensagem de erro.
        return res.status(err.statusCode || 400).json({ message: err.message });
    }
}

// Controller assíncrono para buscar um único equipamento pelo ID da URL.
const getEquipmentById = async (req, res) => {
    try {
        // Consulta o serviço passando o ID recebido em `req.params.id`.
        const equipment = await equipmentService.getEquipmentById(req.params.id);

        // Se nenhum equipamento for encontrado, retorna status 404 (não encontrado).
        if (!equipment) {
            return res.status(404).json({ message: "Equipamento não encontrado" });
        }

        // Retorna os dados do equipamento encontrado em formato JSON.
        return res.json(equipment);
    } catch (err) {
        // Registra falhas inesperadas durante a consulta no console.
        console.error("Erro ao buscar equipamento: ", err);
        // Retorna status 500 informando que houve erro ao buscar o equipamento.
        return res.status(500).json({ message: "Erro ao buscar equipamento." });
    }
}

// Exporta todas as funções de controller para serem usadas nas rotas de equipamentos.
module.exports = {
    getAllEquipments,
    createEquipment,
    editEquipment,
    deleteEquipment,
    getEquipmentById
}