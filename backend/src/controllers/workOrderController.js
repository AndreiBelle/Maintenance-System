// Importa a camada de serviço que contém as regras de negócio e acesso a dados de ordens de serviço.
const workOrderService = require('../services/workOrderService');

// Controller assíncrono para listar todas as ordens de serviço cadastradas.
const getAllWorkOrders = async (req, res) => {
    try {
        // Chama o serviço para buscar todas as ordens de serviço e aguarda o retorno.
        const workOrders = await workOrderService.getAllWorkOrders();
        // Retorna a lista de ordens de serviço em JSON com status padrão 200 (OK).
        return res.json(workOrders);
    } catch (err) {
        // Registra o erro detalhado no console do servidor para facilitar a depuração.
        console.error("Erro ao buscar ordens de serviço: ", err);
        // Retorna status 500 (erro interno) com mensagem de erro em JSON.
        return res.status(500).json({ message: "Erro ao buscar ordens de serviço." });
    }
};

// Controller assíncrono para abrir (criar) uma nova ordem de serviço.
const createWorkOrder = async (req, res) => {
    try {
        // Envia os dados recebidos no corpo da requisição (req.body) para o serviço abrir a ordem.
        await workOrderService.createWorkOrder(req.body);
        // Retorna status 201 (criado) confirmando que a ordem de serviço foi aberta.
        return res.status(201).json({ message: "Ordem de serviço aberta com sucesso!" });
    } catch (err) {
        // Se o erro tiver um statusCode definido, devolve esse código HTTP e a mensagem do erro.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Para outros erros, registra no console e retorna status 400 (requisição inválida).
        console.error("Erro ao abrir ordem de serviço: ", err);
        return res.status(400).json({ message: "Não foi possível abrir a ordem de serviço." });
    }
};

// Controller assíncrono para editar os dados de uma ordem de serviço existente pelo ID.
const editWorkOrder = async (req, res) => {
    try {
        // Passa o ID da URL (req.params.id) e os novos dados (req.body) para o serviço atualizar.
        await workOrderService.updateWorkOrder(req.params.id, req.body);
        // Retorna status 204 (sem conteúdo) confirmando que a edição foi concluída.
        return res.status(204).send();
    } catch (err) {
        // Se houver statusCode no erro, responde com ele e com a mensagem correspondente.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Caso contrário, registra o erro no console e retorna status 400.
        console.error("Erro ao editar ordem de serviço: ", err);
        return res.status(400).json({ message: "Não foi possível editar a ordem de serviço." });
    }
};

// Controller assíncrono para alterar apenas o status de uma ordem de serviço pelo ID.
const updateWorkOrderStatus = async (req, res) => {
    // Extrai o novo `status` enviado no corpo da requisição.
    const { status } = req.body;

    try {
        // Envia o ID da URL (`req.params.id`) e o `status` para o serviço realizar a alteração.
        await workOrderService.updateWorkOrderStatus(req.params.id, status);
        // Retorna status 204 (sem conteúdo) indicando que o status foi atualizado com sucesso.
        return res.status(204).send();
    } catch (err) {
        // Se o erro tiver um statusCode definido, retorna esse status e a mensagem do erro.
        if (err.statusCode) {
            return res.status(err.statusCode).json({ message: err.message });
        }
        // Para erros sem statusCode, registra no console e retorna status 400.
        console.error("Erro ao alterar status da ordem de serviço: ", err);
        return res.status(400).json({ message: "Não foi possível alterar o status da ordem de serviço." });
    }
};

// Controller assíncrono para buscar uma ordem de serviço específica pelo ID da URL.
const getWorkOrderById = async (req, res) => {
    try {
        // Consulta o serviço passando o ID recebido em `req.params.id`.
        const workOrder = await workOrderService.getWorkOrderById(req.params.id);

        // Se nenhuma ordem de serviço for encontrada, retorna status 404 (não encontrado).
        if (!workOrder) {
            return res.status(404).json({ message: "Ordem de serviço não encontrada." });
        }

        // Retorna os dados da ordem de serviço encontrada em formato JSON.
        return res.json(workOrder);
    } catch (err) {
        // Registra falhas inesperadas durante a busca no console do servidor.
        console.error("Erro ao buscar ordem de serviço: ", err);
        // Retorna status 500 informando que houve erro ao buscar a ordem de serviço.
        return res.status(500).json({ message: "Erro ao buscar ordem de serviço." });
    }
};

// Exporta todas as funções de controller para serem usadas nas rotas de ordens de serviço.
module.exports = {
    getAllWorkOrders,
    createWorkOrder,
    editWorkOrder,
    updateWorkOrderStatus,
    getWorkOrderById
};