import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { auth } from './services/firebase.js';
import { verifyTokenAndUser } from './services/authService.js'
import { buscarCep } from './services/viaCep.js';

const endPoint = 'http://localhost:3000/equipments';
const localsEndPoint = 'http://localhost:3000/locals';
const categoriesEndPoint = 'http://localhost:3000/categories';

const modalEquipment = document.getElementById("equipamentModel");
const modal = new bootstrap.Modal(modalEquipment, {focus: false});
const modalTitle = document.querySelector("#modal-title");
const equipmentForm = document.getElementById("equipmentForm");

const equipmentPhoto = document.getElementById('equipmentPhoto');
const textImage = document.getElementById('textImage');
const imageUrl = document.getElementById('imageEquipment');

const modalLocalElement = document.getElementById("localModal");
const modalLocal = new bootstrap.Modal(modalLocalElement);

const btnNewEquipament = document.getElementById("btnNewEquipament");
const btnNewLocal = document.getElementById("btnNewLocal");
const btnSave = document.getElementById("btnSaveEquipament");
const btnSaveLocal = document.getElementById("btnSaveLocal");
const btnDeleteEquipament = document.getElementById("btnDeleteEquipament");
const btnDeleteLocal = document.getElementById("btnDeleteLocal");
const logoutButton = document.querySelector("#logoutButton");

const equipamentsTable = document.querySelector("#equipmentsTable");
const userInfo = document.querySelector("#userInfo");
const activesTotal = document.querySelector("#activesTotal");


const equipamentName = document.getElementById("equipamentName");
const equipmentPatrimony = document.getElementById("equipmentPatrimony");
const equipamentLocal = document.getElementById("equipamentLocal");
const equipamentStatus = document.getElementById("equipamentStatus");
const equipmentAcquisitionDate = document.getElementById("equipmentAcquisitionDate");
const equipmentCategory = document.getElementById("equipmentCategory");
const nextPreventiveDate = document.getElementById("nextPreventiveDate");


const localTable = document.getElementById('localTable');

const localCep = document.getElementById("localCep");
const localCity = document.getElementById("localCity");
const localEstado = document.getElementById("localEstado");
const localCnpj = document.getElementById("localCnpj");
const localNameLocation = document.getElementById("localNameLocation");
const localSector = document.getElementById("localSector");
const localModalTitle = document.getElementById("localModalTitle");

const searchInput = document.getElementById('searchInput');
const searchLocals = document.getElementById('searchLocals');
const filterEquipmentStatus = document.getElementById('filterEquipmentStatus');
const btnFilterEquipments = document.getElementById('btnFilterEquipments');
const btnClearEquipmentFilters = document.getElementById('btnClearEquipmentFilters');
const btnFilterLocals = document.getElementById('btnFilterLocals');
const btnClearLocalFilters = document.getElementById('btnClearLocalFilters');
const equipmentSearchForm = document.getElementById('equipmentSearchForm');
const localSearchForm = document.getElementById('localSearchForm');

let allEquipments = [];
let allCategories = [];
let allLocals = [];

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../../login.html';
        return;
    }

    userInfo.textContent = `Bem vindo! ${user.email}`;
    await loadEquipments();
    await loadLocals();
    await loadCategories();
});

logoutButton.addEventListener('click', async () => {
    try {
        signOut(auth)
        window.location.href = "../login.html"
    } catch (err) {
        console.error("falha ao sair: ", err);
    }
})


async function loadEquipments() {
    try {
        const idToken = await verifyTokenAndUser();
        console.log(idToken);
        const response = await fetch(endPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        if (response.status == 401) {
            window.location.href = "./login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Falha ao carregar equipamentos")
        }

        allEquipments = await response.json();

        equipamentsTableRender(allEquipments);
        localtabelRender(allLocals)
        dashboardRefresh(allEquipments);

    } catch (err) {
        console.error("Erro ao caregar equipamentos: ", err);
    }
}

async function saveEquipments() {
    try {
        
        const formData = new FormData(equipmentForm);

        const idToken = await verifyTokenAndUser();

        const data = await fetch(endPoint, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${idToken}`,
            },
            body: formData
        });

        const retorno = await data.json();

        if (!data.ok) {
            showNotify(retorno.message, "danger");
            return;
        }

        await loadEquipments();
        showNotify("Equipamento cadastrado com sucesso", "success");
        modal.hide();

    } catch (err) {
        console.error("Occoreu um erro interno, por favor tente novamente mais tarde: " + err)
        showNotify("Ocorreu um erro interno ao salvar o equipamento.", "danger");
    }
}

async function loadLocals() {
    try {
        const idToken = await verifyTokenAndUser();
        const response = await fetch(localsEndPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        if (response.status === 401) {
            window.location.href = "./login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Falha ao carregar locais.");
        }

        allLocals = await response.json();
        localtabelRender(allLocals);
        localSelectRender(allLocals)
    } catch (err) {
        console.error("Erro ao carregar locais: ", err);

        showNotify(err.message || "Não foi possível carregar os locais.", "danger");
    }
}

async function loadCategories() {
    try {
        const idToken = await verifyTokenAndUser();
        const response = await fetch(categoriesEndPoint, {
            headers: { Authorization: `Bearer ${idToken}` }
        });

        if (!response.ok) {
            throw new Error("Falha ao carregar categorias.");
        }

        allCategories = await response.json();
        const selectedCategory = equipmentCategory.value;
        equipmentCategory.innerHTML = '<option selected disabled value="">Selecione a categoria...</option>';

        allCategories.forEach(category => {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.name;
            equipmentCategory.appendChild(option);
        });

        if (allCategories.some(category => String(category.id) === selectedCategory)) {
            equipmentCategory.value = selectedCategory;
        }
    } catch (err) {
        console.error("Erro ao carregar categorias: ", err);
        showNotify(err.message || "Não foi possível carregar as categorias.", "danger");
    }
}

function updateNextPreventiveDate() {
    const category = allCategories.find(item => String(item.id) === equipmentCategory.value);
    if (!category) {
        nextPreventiveDate.value = "";
        return;
    }

    const days = Number(category.preventivePeriodicity);
    if (!Number.isSafeInteger(days) || days < 1) {
        nextPreventiveDate.value = "";
        return;
    }

    const baseDate = equipmentAcquisitionDate.value
        ? new Date(`${equipmentAcquisitionDate.value}T00:00:00`)
        : new Date();
    baseDate.setDate(baseDate.getDate() + days);

    if (Number.isNaN(baseDate.getTime())) {
        nextPreventiveDate.value = "";
        return;
    }

    const year = baseDate.getFullYear();
    const month = String(baseDate.getMonth() + 1).padStart(2, '0');
    const day = String(baseDate.getDate()).padStart(2, '0');
    nextPreventiveDate.value = `${year}-${month}-${day}`;
}

async function saveLocal(local) {
    if (!local) {
        throw new Error("Local não informado.");
    }

    const idToken = await verifyTokenAndUser();
    const response = await fetch(localsEndPoint, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(local)
    });

    const retorno = await response.json();

    if (!response.ok) {
        throw new Error(retorno.message || "Erro ao salvar o local.");
    }

    return retorno;
}

async function editLocal(id, local) {
    const idToken = await verifyTokenAndUser();
    const response = await fetch(`${localsEndPoint}/${id}`, {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(local)
    });

    if (!response.ok) {
        const retorno = await response.json();
        throw new Error(retorno.message || "Erro ao editar o local.");
    }
}

async function getLocalById(id) {
    const idToken = await verifyTokenAndUser();
    const response = await fetch(`${localsEndPoint}/${id}`, {
        headers: {
            Authorization: `Bearer ${idToken}`
        }
    });

    if (!response.ok) {
        throw new Error("Não foi possível buscar os dados do local.");
    }

    return await response.json();
}

async function deleteLocal(id) {
    const idToken = await verifyTokenAndUser();
    const response = await fetch(`${localsEndPoint}/${id}`, {
        method: 'DELETE',
        headers: {
            Authorization: `Bearer ${idToken}`
        }
    });

    if (!response.ok) {
        const retorno = await response.json();
        throw new Error(retorno.message || "Erro ao excluir o local.");
    }

    showNotify("Local apagado com sucesso!", "success");
}

function localSelectRender(locals) {
    const selectedLocal = equipamentLocal.value;
    equipamentLocal.innerHTML = '<option selected disabled value="">Selecione o local...</option>';

    locals.forEach(local => {
        const option = document.createElement("option");
        option.value = local.id;
        option.textContent = `${local.nameLocation} - ${local.sector} (${local.city}/${local.state})`;
        equipamentLocal.appendChild(option);
    });

    if (locals.some(local => String(local.id) === String(selectedLocal))) {
        equipamentLocal.value = selectedLocal;
    }
}

async function editEquipment(id) {
    const formData = new FormData(equipmentForm)

    const idToken = await verifyTokenAndUser();

    
    try{
        const data = await fetch(`${endPoint}/${id}`,{
            method: 'PUT',
            headers:{
                Authorization: `Bearer ${idToken}`,
            },
            body: formData
        })

        if (!data.ok) {
            const retorno = await data.json()

            showNotify(retorno.message, "danger");
            return;
        }
        showNotify("Equipamento editado com sucesso!", "success")
        modal.hide();

        await loadEquipments();

    } catch (err) {
        showNotify(err.message || "Ops! Não foi possível atualizar seu equipamento agora, tente novamente mais tarde.", "danger");
    }
}

async function equipamentDelete(id) {
    if (!id) {
        showNotify("ID do equipamento não encontrado.", "danger");
        return false;
    }

    try {
        const idToken = await verifyTokenAndUser();
        const data = await fetch(`${endPoint}/${id}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${idToken}`,
            }
        });

        if (!data.ok) {
            const result = await data.json();
            throw new Error(result.message || "Erro ao excluir equipamento.");
        }

        await loadEquipments();
        showNotify("Equipamento apagado com sucesso!", "success");
        return true;
    } catch (err) {
        console.error("Ocorreu um erro ao excluir o equipamento: ", err);
        showNotify(err.message || "Não foi possível excluir o equipamento.", "danger");
        return false;
    }
}

function equipamentsTableRender(equipmentsList) {
    equipamentsTable.innerHTML = "";

    if(equipmentsList.length > 0)  {
        equipmentsList.forEach(equipment => {
            const status = (equipment.status == "Preventiva" || equipment.status == "Corretiva") ? `Manutenção ${equipment.status}` : `${equipment.status}`;

            const row = document.createElement("tr");

            row.innerHTML = `<td>${equipment.name}</td>
            <td>${equipment.patrimony}</td>
            <td>${equipment.local?.nameLocation || "Não informado"}</td>
            <td>${status}</td>
            <td> <button class="btn btn-info btnEdit" data-id="${equipment.id}">Editar</button>
            </td>  
            `
            equipamentsTable.appendChild(row);
        });
    } else {
        equipamentsTable.innerHTML = `<tr><td colspan="5" style="text-align: center;">Nenhum equipamento encontrado.</td></tr>`;
    }

    dashboardRefresh(allEquipments);
}

function localtabelRender(localsList) {
    localTable.innerHTML = "";

    if(localsList.length > 0)  {
        localsList.forEach(locals => {
            const row = document.createElement("tr");

            row.innerHTML = `<td>${locals.nameLocation}</td>
            <td>${locals.city} - ${locals.state}</td>
            <td>${locals.sector}</td>
            <td> <button class="btn btn-info btnEdit" data-id="${locals.id}">Editar</button>
            </td>  
            `
            localTable.appendChild(row);
        });
    } else {
        localTable.innerHTML = `<tr><td colspan="4" style="text-align: center;">Nenhum local encontrado.</td></tr>`;
    }
}

function dashboardRefresh(equipmentsList) {
    activesTotal.textContent = equipmentsList.filter(equipment => equipment.status !== "Inativo").length;
    console.log("Dashboard Atualizado!");
}

function filterEquipments() {
    const term = searchInput.value.toLowerCase();
    const status = filterEquipmentStatus.value;

    const result = allEquipments.filter(equipment =>
        (!term
            || equipment.name.toLowerCase().includes(term)
            || String(equipment.patrimony || "").toLowerCase().includes(term)
            || (equipment.local?.nameLocation || "").toLowerCase().includes(term))
        && (!status || equipment.status === status)
    );

    equipamentsTableRender(result);
}

function filterLocals() {
    const term = searchLocals.value.toLowerCase();

    const result = allLocals.filter(local =>
        !term
        || local.nameLocation.toLowerCase().includes(term)
        || local.city.toLowerCase().includes(term)
        || local.state.toLowerCase().includes(term)
        || local.sector.toLowerCase().includes(term)
    );

    localtabelRender(result);
}

btnNewEquipament.addEventListener("click", async () => {

    btnDeleteEquipament.classList.add('d-none');
    btnSave.textContent = "Salvar";
    delete btnSave.dataset.id;

    equipamentName.value = "";
    equipmentPatrimony.value = "";
    equipamentLocal.value = "";
    equipamentStatus.value = "Ativo";
    equipmentAcquisitionDate.value = "";
    equipmentCategory.value = "";
    nextPreventiveDate.value = "";

    modal.show();
})

btnNewLocal.addEventListener("click", () => {
    localCep.value = "";
    localCity.value = "";
    localEstado.value = "";
    localCnpj.value = "";
    localNameLocation.value = "";
    localSector.value = "";
    delete btnSaveLocal.dataset.id;
    btnDeleteLocal.classList.add('d-none');
    btnSaveLocal.textContent = "Salvar Local";
    localModalTitle.textContent = "Novo Local";
    modalLocal.show();
});

async function fillLocalCityAndState() {
    const cepConsultado = localCep.value;
    const endereco = await buscarCep(cepConsultado);

    if (localCep.value !== cepConsultado) {
        return false;
    }

    localCity.value = endereco.city;
    localEstado.value = endereco.state;
    return true;
}

localCep.addEventListener("input", () => {
    localCity.value = "";
    localEstado.value = "";
});

localCep.addEventListener("blur", async () => {
    if (!localCep.value.trim()) {
        return;
    }

    try {
        await fillLocalCityAndState();
    } catch (err) {
        showNotify(err.message || "Não foi possível consultar o CEP.", "danger");
    }
});

btnSaveLocal.addEventListener("click", async (event) => {
    event.preventDefault();

    if (localCep.value.trim() && (!localCity.value.trim() || !localEstado.value.trim())) {
        try {
            const consulta = await fillLocalCityAndState()

            if (!consulta) {
                return;
            }
        } catch (err) {
            showNotify(err.message || "Não foi possível consultar o CEP.", "danger");
            return;
        }
    }

    const local = {
        cep: localCep.value.replace(/\D/g, ""), // (/"\D pega o que NÃO for número"/"g" pega em todo o texto)
        city: localCity.value.trim(),
        state: localEstado.value.trim(),
        cnpj: localCnpj.value.trim() || null,
        nameLocation: localNameLocation.value.trim(),
        sector: localSector.value.trim()
    };

    if (!local.cep || !local.city || !local.state || !local.nameLocation || !local.sector) {
        showNotify("Preencha os campos obrigatórios do local.", "danger");
        return;
    }

    try {
        if (btnSaveLocal.dataset.id) {
            await editLocal(btnSaveLocal.dataset.id, local);
            showNotify("Local editado com sucesso!", "success");
        } else {
            const retorno = await saveLocal(local);
            showNotify(retorno.message || "Local cadastrado com sucesso!", "success");
        }

        modalLocal.hide();
        await loadLocals();
    } catch (err) {
        showNotify("Erro ao salvar local: " + err.message, "danger");
    }
});

localTable.addEventListener('click', async (event) => {
    const btnTarget = event.target.closest('.btnEdit');
    if (!btnTarget) {
        return;
    }

    try {
        const local = await getLocalById(btnTarget.dataset.id);
        localCep.value = local.cep || "";
        localCity.value = local.city || "";
        localEstado.value = local.state || "";
        localCnpj.value = local.cnpj || "";
        localNameLocation.value = local.nameLocation || "";
        localSector.value = local.sector || "";

        btnSaveLocal.dataset.id = local.id;
        btnSaveLocal.textContent = "Editar Local";
        btnDeleteLocal.classList.remove('d-none');
        localModalTitle.textContent = "Editar Local";
        modalLocal.show();
    } catch (err) {
        showNotify(err.message || "Não foi possível carregar os dados do local.", "danger");
    }
});

btnDeleteLocal.addEventListener('click', (event) => {
    event.preventDefault();

    const localId = btnSaveLocal.dataset.id;
    if (!localId) {
        showNotify("ID do local não encontrado.", "danger");
        return;
    }

    showConfirm(
        'Excluir Local',
        'Tem certeza que deseja apagar este item permanentemente?',
        "","Sim, Apagar!",
        async () => {
            try {
                await deleteLocal(localId);
                modalLocal.hide();
                await loadLocals();
            } catch (err) {
                showNotify(err.message || "Não foi possível excluir o local.", "danger");
            }
        }
    );
});

equipamentsTable.addEventListener('click', async (event) => {
    if (event.target.classList.contains('btnEdit')) {
        const equipmentId = Number(event.target.dataset.id);

        showNotify("Carregando dados, aguarde...", "info");

        btnDeleteEquipament.addEventListener('click', async (event) => {
            event.preventDefault();
            showConfirm(
                'Excluir Equipamento', 
                'Tem certeza que deseja apagar este item permanentemente?', 
                "","Sim, Apagar!",
                async () => {
                    if (await equipamentDelete(equipmentId)) {
                        modal.hide();
                    }
                }
            );
        });

        try {
            await loadLocals();
            const idToken = await verifyTokenAndUser();
            const response = await fetch(`${endPoint}/${equipmentId}`, {
                headers: { Authorization: `Bearer ${idToken}` }
            });

            if (!response.ok) {
                throw new Error("Não foi possível buscar os dados do equipamento.");
            }

            const equipment = await response.json()
            console.log(equipment);
            equipamentName.value = equipment.name;
            equipmentPatrimony.value = equipment.patrimony;
            equipamentLocal.value = equipment.localId || "";
            equipamentStatus.value = equipment.status;
            equipmentAcquisitionDate.value = equipment.acquisitionDate ? equipment.acquisitionDate.slice(0, 10) : "";
            equipmentCategory.value = equipment.categoryId || "";
            nextPreventiveDate.value = equipment.nextPreventiveDate ? equipment.nextPreventiveDate.slice(0, 10) : "";


            if(equipment.id == equipmentId && equipment.imageUrl) {
                imageUrl.src = equipment.imageUrl;
                imageUrl.alt = `Imagem do equipamento ${equipment.name}`
                textImage.textContent = "Editar foto do equipamento"
                
            } else {
                console.log(equipment.id, "===", equipmentId, "|", equipment.imageUrl,);
                textImage.classList.add('d-none');
                equipmentPhoto.classList.add('d-none');

                imageUrl.src = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Item_sem_imagem.svg/500px-Item_sem_imagem.svg.png?utm_source=pt.wikipedia.org&utm_campaign=index&utm_content=thumbnail';
                imageUrl.style = 'cursor: pointer; width: 100%; height: 100%;' 
                imageUrl.addEventListener('click', () => {
                    equipmentPhoto.click();
                })
                equipmentPhoto.addEventListener('change', () => {
                    const image = equipmentPhoto.files[0];
                    imageUrl.src = URL.createObjectURL(image);
                })

            }

            btnSave.textContent = "Editar";
            
            btnSave.dataset.id = equipment.id;
            modalTitle.textContent = "Editar Equipamento";

            btnDeleteEquipament.classList.remove('d-none');
            modal.show();
        } catch (err) {
            showNotify(err.message || "Operação cancelada ou falha ao carregar.", "danger");
        }
    }
});


modalEquipment.addEventListener("click", async (event) => {
    const btnTarget = event.target.closest("button");

    if(!btnTarget) {
        return;
    }

    // const equipment = {
    //     name: equipamentName.value,
    //     patrimony: equipmentPatrimony.value,
    //     local: equipamentLocal.value,
    //     status: equipamentStatus.value,
    //     acquisitionDate: equipmentAcquisitionDate.value
    //         ? new Date(`${equipmentAcquisitionDate.value}T00:00:00`).toISOString()
    //         : null,
    //     categoryId: Number(equipmentCategory.value),
    //     nextPreventiveDate: nextPreventiveDate.value
    //         ? new Date(`${nextPreventiveDate.value}T00:00:00`).toISOString()
    //         : null,
        
    // };

    // if (!equipment.local || !equipment.categoryId) {
    //     showNotify("Selecione um local e uma categoria cadastrados.", "danger");
    //     return;
    // }

    if (event.target.textContent.includes('Editar')) {
        event.preventDefault();
        const equipmentId = event.target.dataset.id;
        try {
            const retorno = await editEquipment(equipmentId);

            if (retorno !== undefined) {
                modal.hide();
                await loadEquipments();
            }
        } catch (err) {
            showNotify("Ocorreu um erro ao editar: " + err.message, "danger");
        }
    }

    if (event.target.textContent.includes('Salvar')) {
        event.preventDefault();
        try {
            await saveEquipments();
            await loadEquipments();
        } catch (err) {
            showNotify(err);
        }
    }
});

equipmentCategory.addEventListener('change', updateNextPreventiveDate);
equipmentAcquisitionDate.addEventListener('input', updateNextPreventiveDate);

searchInput.addEventListener('input', filterEquipments);
filterEquipmentStatus.addEventListener('change', filterEquipments);
btnFilterEquipments.addEventListener('click', filterEquipments);

btnClearEquipmentFilters.addEventListener('click', () => {
    searchInput.value = '';
    filterEquipmentStatus.value = '';
    filterEquipments();
});

equipmentSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
});

searchLocals.addEventListener('input', filterLocals);
btnFilterLocals.addEventListener('click', filterLocals);

btnClearLocalFilters.addEventListener('click', () => {
    searchLocals.value = '';
    filterLocals();
});

localSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
});