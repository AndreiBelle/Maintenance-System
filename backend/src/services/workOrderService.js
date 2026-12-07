// Importa a instância configurada do Prisma Client para acessar a tabela de ordens de serviço no banco.
const prisma = require('../database/prisma');

// Lista de prioridades permitidas para uma ordem de serviço.
const priorities = ['Baixa', 'Média', 'Alta'];
// Lista de status permitidos para o ciclo de vida de uma ordem de serviço.
const statuses = ['Aberta', 'Em andamento', 'Concluída'];

// Busca todas as ordens de serviço trazendo dados resumidos do equipamento e do técnico, do mais recente ao mais antigo.
const getAllWorkOrders = async () => {
    // Executa a consulta na tabela `workOrder` e aguarda o retorno da lista.
    return await prisma.workOrder.findMany({
        // Inclui apenas os campos selecionados dos relacionamentos `equipment` e `technician`.
        include: {
            equipment: {
                // Seleciona apenas `id`, `name` e `patrimony` do equipamento vinculado.
                select: { id: true, name: true, patrimony: true }
            },
            technician: {
                // Seleciona apenas `id`, `name` e `specialty` do técnico responsável.
                select: { id: true, name: true, specialty: true }
            }
        },
        // Ordena os registros de forma decrescente (`desc`) pelo campo `id`.
        orderBy: { id: "desc" }
    });
};

// Busca uma única ordem de serviço pelo `id`, incluindo dados resumidos do equipamento e do técnico.
const getWorkOrderById = async (id) => {
    // Consulta a tabela `workOrder` procurando um registro único correspondente ao `id`.
    return await prisma.workOrder.findUnique({
        where: {
            // Converte o `id` recebido para número para bater com o tipo da chave primária.
            id: Number(id)
        },
        // Carrega junto os campos selecionados do equipamento e do técnico relacionados.
        include: {
            equipment: {
                select: { id: true, name: true, patrimony: true }
            },
            technician: {
                select: { id: true, name: true, specialty: true }
            }
        }
    });
};

// Valida campos, datas e regras de negócio antes de abrir (criar) uma nova ordem de serviço no banco.
const createWorkOrder = async (data) => {
    // Converte `data.startDate` para objeto `Date` se informada, ou mantém `null`.
    const startDate = data.startDate ? new Date(data.startDate) : null;
    
    // Converte `data.expectedDeliveryDate` para objeto `Date` se informada, ou mantém `null`.
    const expectedDeliveryDate = data.expectedDeliveryDate ? new Date(data.expectedDeliveryDate) : null;
    
    // Monta e padroniza o objeto da ordem de serviço com tipos adequados para o banco.
    const workOrder = {
        equipmentId: Number(data.equipmentId),
        technicianId: Number(data.technicianId),
        description: data.description,
        priority: data.priority,
        // Mantém `startDate` apenas se for uma data válida (`getTime()` não é `NaN`).
        startDate: startDate && ! Number.isNaN(startDate.getTime()) ? startDate : null,
        // Mantém `expectedDeliveryDate` apenas se for uma data válida.
        expectedDeliveryDate: expectedDeliveryDate && !Number.isNaN(expectedDeliveryDate.getTime()) ? expectedDeliveryDate : null,
        status: data.status
    };

    // Verifica se todos os campos obrigatórios foram preenchidos e se prioridade, datas e status são válidos.
    if (!workOrder.equipmentId || !workOrder.technicianId || !workOrder.description || !priorities.includes(workOrder.priority) || !workOrder.startDate || !workOrder.expectedDeliveryDate || !statuses.includes(workOrder.status)) {
        // Cria um erro com mensagem explicativa e define o status HTTP 400 (requisição inválida).
        const error = new Error("Preencha os campos obrigatórios da ordem com valores válidos.");
        error.statusCode = 400;
        // Lança o erro para impedir a criação da ordem de serviço.
        throw error;
    }

    // Impede que a data prevista de entrega seja anterior à data de início da ordem de serviço.
    if (workOrder.expectedDeliveryDate < workOrder.startDate) {
        // Cria um erro explicando a regra de datas e atribui status HTTP 400.
        const error = new Error("A previsão de entrega não pode ser anterior ao início.");
        error.statusCode = 400;
        // Lança o erro para bloquear o cadastro.
        throw error;
    }

    // Cria e retorna o novo registro de ordem de serviço na tabela `workOrder`.
    return await prisma.workOrder.create({
        data: workOrder
    });
};

// Valida campos, datas e regras de negócio antes de atualizar uma ordem de serviço existente pelo `id`.
const updateWorkOrder = async (id, data) => {
    // Converte `data.startDate` para objeto `Date` se informada, ou mantém `null`.
    const startDate = data.startDate ? new Date(data.startDate) : null;
    
    // Converte `data.expectedDeliveryDate` para objeto `Date` se informada, ou mantém `null`.
    const expectedDeliveryDate = data.expectedDeliveryDate ? new Date(data.expectedDeliveryDate) : null;
    
    // Monta o objeto atualizado da ordem de serviço convertendo IDs e validando datas.
    const workOrder = {
        equipmentId: Number(data.equipmentId),
        technicianId: Number(data.technicianId),
        description: data.description,
        priority: data.priority,
        // Guarda `startDate` se for uma data válida; caso contrário, define `null`.
        startDate: startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
        // Guarda `expectedDeliveryDate` se for uma data válida; caso contrário, define `null`.
        expectedDeliveryDate: expectedDeliveryDate && !Number.isNaN(expectedDeliveryDate.getTime()) ? expectedDeliveryDate : null,
        status: data.status
    };

    // Verifica se os campos obrigatórios existem e se prioridade, datas e status estão válidos.
    if (!workOrder.equipmentId || !workOrder.technicianId || !workOrder.description || !priorities.includes(workOrder.priority) || !workOrder.startDate || !workOrder.expectedDeliveryDate || !statuses.includes(workOrder.status)) {
        // Cria um erro de validação com mensagem clara e status HTTP 400.
        const error = new Error("Preencha os campos obrigatórios da ordem com valores válidos.");
        error.statusCode = 400;
        // Lança o erro para cancelar a atualização.
        throw error;
    }

    // Garante que a previsão de entrega não seja anterior à data de início.
    if (workOrder.expectedDeliveryDate < workOrder.startDate) {
        // Cria um erro informando a inconsistência de datas e define status HTTP 400.
        const error = new Error("A previsão de entrega não pode ser anterior ao início.");
        error.statusCode = 400;
        // Lança o erro para impedir a atualização.
        throw error;
    }

    // Atualiza e retorna a ordem de serviço correspondente ao `id` no banco de dados.
    return await prisma.workOrder.update({
        where: { id: Number(id) },
        data: workOrder
    });
};

// Valida e atualiza apenas o `status` de uma ordem de serviço específica pelo `id`.
const updateWorkOrderStatus = async (id, status) => {
    // Verifica se o `status` informado pertence à lista de status permitidos.
    if (!statuses.includes(status)) {
        // Cria um erro informando status inválido e atribui status HTTP 400.
        const error = new Error("Informe um status válido para a ordem de serviço.");
        error.statusCode = 400;
        // Lança o erro para bloquear a alteração de status.
        throw error;
    }

    // Atualiza apenas o campo `status` da ordem de serviço no banco de dados.
    return await prisma.workOrder.update({
        where: { id: Number(id) },
        data: { status }
    });
};

// Exporta todas as funções do serviço de ordens de serviço para serem usadas pelo controller.
module.exports = {
    getAllWorkOrders,
    getWorkOrderById,
    createWorkOrder,
    updateWorkOrder,
    updateWorkOrderStatus
};