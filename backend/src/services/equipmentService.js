const prisma = require('../database/prisma');
const {uploadEquipmentImage} = require("./supabaseStorageService");


const getAllEquipments = async () => {
    return await prisma.equipment.findMany({
        include: { local: true },
        orderBy: { id: "desc" }
    });
};

const getEquipmentById = async (id) => {
    return await prisma.equipment.findUnique({
        where: {
            id: Number(id)
        },
        include: { local: true }
    });
};

const createEquipment = async (payload, file) => {
    const imageUrl = await uploadEquipmentImage(file);

    const categoryId = Number(payload.categoryId);
    const localId = Number(payload.localId);
    const acquisitionDate = payload.acquisitionDate? new Date(`${payload.acquisitionDate}T00:00:00`) : null;
    const nextPreventiveDate = payload.nextPreventiveDate ? new Date(`${payload.nextPreventiveDate}T00:00:00`) : null;

    return await prisma.equipment.create({
        data: {
            name: payload.name?.trim(),
            patrimony: payload.patrimony?.trim(),
            localId: Number.isNaN(localId) ? null : localId,
            status: payload.status || "Ativo",
            categoryId: Number.isNaN(categoryId) ? null : categoryId,
            acquisitionDate,
            nextPreventiveDate,
            imageUrl
        }
    });
};


const update = async (id, data, file) => {
    const uploadImage = await uploadEquipmentImage(file);
    
    const { name, patrimony, localId, status, acquisitionDate, categoryId, nextPreventiveDate } = data;

    const equipmentById = await prisma.equipment.findUnique({
        where: {
            id: Number(id)
        }
    });

    const imageUrl = uploadImage ?? "Sem Imagem";

    if (!name || !patrimony || !localId || !status || !Number(categoryId)) {
        const error = new Error("Dados marcados com * são obrigatórios!");
        error.statusCode = 400;
        throw error;
    }

    const acquisition = acquisitionDate ? new Date(acquisitionDate) : null;
    const nextPreventive = nextPreventiveDate ? new Date(nextPreventiveDate) : null;

    if ((acquisitionDate && Number.isNaN(acquisition.getTime())) || (nextPreventiveDate && Number.isNaN(nextPreventive.getTime()))) {
        const error = new Error("Informe datas válidas para o equipamento.");
        error.statusCode = 400;
        throw error;
    }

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
        const searchEquipment = await prisma.equipment.findUnique({
            where: { patrimony: data.patrimony }
        })

        if (searchEquipment && searchEquipment.id !== Number(id)) {
            throw new Error("Esse patrimônio já tem cadastro, verifique no sistema!");
        }

        return await prisma.equipment.update({
            where: { id: Number(id) },
            data
        });
    } catch (err) {
        console.error("Erro no update:", err.message);
        throw err;
    }

};

const deleteEquipment = async (id) => {
    try {
        return await prisma.equipment.delete({
            where: {
                id: Number(id)
            }
        });
    } catch (err) {
        if (err.code === 'P2003') {
            const error = new Error('Não é possível excluir um equipamento que possui ordens de serviço.');
            error.statusCode = 409;
            throw error;
        }
        throw err;
    }

};

module.exports = { getAllEquipments, getEquipmentById, createEquipment, update, deleteEquipment }
