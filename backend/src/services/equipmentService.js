// Importa a instância do Prisma Client para realizar consultas e alterações no banco de dados.
const prisma = require('../database/prisma');
// Importa a função que envia a imagem do equipamento para o Supabase Storage e retorna a URL.
const {uploadEquipmentImage} = require("./supabaseStorageService");


// Busca todos os equipamentos trazendo os dados do local vinculado e ordenando do mais recente para o mais antigo.
const getAllEquipments = async () => {
    // Consulta a tabela `equipment` no banco de dados.
    return await prisma.equipment.findMany({
        // Inclui os dados completos do relacionamento `local` de cada equipamento.
        include: { local: true },
        // Ordena os registros de forma decrescente (`desc`) pelo campo `id`.
        orderBy: { id: "desc" }
    });
};

// Busca um único equipamento pelo seu `id`, incluindo os dados do local associado.
const getEquipmentById = async (id) => {
    // Executa a busca de um registro único na tabela `equipment`.
    return await prisma.equipment.findUnique({
        where: {
            // Converte o `id` recebido para número para corresponder ao tipo da chave primária.
            id: Number(id)
        },
        // Carrega junto as informações do `local` relacionado ao equipamento.
        include: { local: true }
    });
};

// Faz o upload da foto (se enviada), padroniza os campos e cria um novo equipamento no banco.
const createEquipment = async (payload, file) => {
    // Envia o arquivo de imagem para o Supabase Storage e obtém a URL gerada.
    const imageUrl = await uploadEquipmentImage(file);

    // Converte `categoryId` e `localId` para número.
    const categoryId = Number(payload.categoryId);
    const localId = Number(payload.localId);
    // Converte a data de aquisição para objeto `Date` no início do dia (`00:00:00`), ou deixa `null` se não informada.
    const acquisitionDate = payload.acquisitionDate? new Date(`${payload.acquisitionDate}T00:00:00`) : null;
    // Converte a data da próxima preventiva para `Date` às `00:00:00`, ou deixa `null` se não informada.
    const nextPreventiveDate = payload.nextPreventiveDate ? new Date(`${payload.nextPreventiveDate}T00:00:00`) : null;

    // Salva e retorna o novo registro de equipamento no banco de dados.
    return await prisma.equipment.create({
        data: {
            // Remove espaços extras nas pontas do nome e do patrimônio, se existirem.
            name: payload.name?.trim(),
            patrimony: payload.patrimony?.trim(),
            // Se a conversão de `localId` der `NaN` (não é um número), salva `null`; caso contrário, salva o número.
            localId: Number.isNaN(localId) ? null : localId,
            // Usa o status enviado ou define `"Ativo"` como padrão.
            status: payload.status || "Ativo",
            // Se `categoryId` virar `NaN`, salva `null`; caso contrário, salva o número.
            categoryId: Number.isNaN(categoryId) ? null : categoryId,
            acquisitionDate,
            nextPreventiveDate,
            imageUrl
        }
    });
};


// Valida os campos, trata datas e imagem, verifica duplicidade de patrimônio e atualiza o equipamento.
const update = async (id, data, file) => {
    // Faz o upload da nova imagem (se houver arquivo enviado) e aguarda o retorno.
    const uploadImage = await uploadEquipmentImage(file);
    
    // Extrai os campos enviados no corpo da requisição (`data`).
    const { name, patrimony, localId, status, acquisitionDate, categoryId, nextPreventiveDate } = data;

    // Busca o equipamento atual pelo `id` convertido para número.
    const equipmentById = await prisma.equipment.findUnique({
        where: {
            id: Number(id)
        }
    });

    // Usa a URL da imagem enviada ou define `"Sem Imagem"` caso não exista.
    const imageUrl = uploadImage ?? "Sem Imagem";

    // Verifica se os campos obrigatórios (`name`, `patrimony`, `localId`, `status` e `categoryId` numérico) foram preenchidos.
    if (!name || !patrimony || !localId || !status || !Number(categoryId)) {
        // Cria um erro com mensagem de obrigatoriedade e status HTTP 400.
        const error = new Error("Dados marcados com * são obrigatórios!");
        error.statusCode = 400;
        // Lança o erro para interromper a atualização.
        throw error;
    }

    // Converte as datas recebidas para objetos `Date` (ou `null` quando vazias).
    const acquisition = acquisitionDate ? new Date(acquisitionDate) : null;
    const nextPreventive = nextPreventiveDate ? new Date(nextPreventiveDate) : null;

    // Valida se alguma data informada gerou uma data inválida (`NaN`).
    if ((acquisitionDate && Number.isNaN(acquisition.getTime())) || (nextPreventiveDate && Number.isNaN(nextPreventive.getTime()))) {
        // Cria um erro informando data inválida e atribui status HTTP 400.
        const error = new Error("Informe datas válidas para o equipamento.");
        error.statusCode = 400;
        // Lança o erro para bloquear a atualização.
        throw error;
    }

    // Monta o objeto final formatado que será enviado ao Prisma para atualização.
    data = {
        name,
        patrimony,
        localId: Number(localId),
        status,
        acquisitionDate: acquisition,
        categoryId: Number(categoryId),
        nextPreventiveDate: nextPreventive,
        imageUrl
    };

    try {
        // Verifica se já existe algum equipamento cadastrado com o mesmo número de patrimônio.
        const searchEquipment = await prisma.equipment.findUnique({
            where: { patrimony: data.patrimony }
        })

        // Se encontrou outro equipamento (ID diferente do atual) com esse patrimônio, lança erro de duplicidade.
        if (searchEquipment && searchEquipment.id !== Number(id)) {
            throw new Error("Esse patrimônio já tem cadastro, verifique no sistema!");
        }

        // Atualiza e retorna o equipamento no banco de dados com base no `id`.
        return await prisma.equipment.update({
            where: { id: Number(id) },
            data
        });
    } catch (err) {
        // Exibe o erro no console para depuração e repassa o erro para o controller.
        console.error("Erro no update:", err.message);
        throw err;
    }

};

// Exclui um equipamento pelo `id`, tratando erro caso ele esteja vinculado a ordens de serviço.
const deleteEquipment = async (id) => {
    try {
        // Tenta remover o registro correspondente ao `id` convertido para número.
        return await prisma.equipment.delete({
            where: {
                id: Number(id)
            }
        });
    } catch (err) {
        // Se o erro for `P2003` (violação de chave estrangeira no Prisma), impede a exclusão com status 409 (conflito).
        if (err.code === 'P2003') {
            const error = new Error('Não é possível excluir um equipamento que possui ordens de serviço.');
            error.statusCode = 409;
            throw error;
        }
        // Para outros erros inesperados, relança o erro original.
        throw err;
    }

};

// Exporta todas as funções do serviço de equipamentos para serem usadas pelo controller.
module.exports = { getAllEquipments, getEquipmentById, createEquipment, update, deleteEquipment }