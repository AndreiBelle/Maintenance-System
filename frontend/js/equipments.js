// Importa funções de logout e observação de estado de autenticação do Firebase Auth.
import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
// Importa a instância de autenticação configurada do projeto.
import { auth } from './services/firebase.js';
// Importa a função que valida o token e os dados do usuário autenticado.
import { verifyTokenAndUser } from './services/authService.js'
// Importa a função de consulta de endereço por CEP via ViaCEP.
import { buscarCep } from './services/viaCep.js';
// Importa funções para obter o perfil do usuário e aplicar permissões visuais na página.
import { getUserRole, applyRoleToPage } from './services/roleService.js';

// URL base da API de equipamentos.
const endPoint = 'https://maintenance-system-repw.onrender.com/equipments';
// URL da API de locais.
const localsEndPoint = 'https://maintenance-system-repw.onrender.com/locals';
// URL da API de categorias.
const categoriesEndPoint = 'https://maintenance-system-repw.onrender.com/categories';


// Elemento do modal de equipamento, instância do Bootstrap Modal, título e formulário.
const modalEquipment = document.getElementById("equipamentModel");
const modal = new bootstrap.Modal(modalEquipment, {focus: false});
const modalTitle = document.querySelector("#modal-title");
const equipmentForm = document.getElementById("equipmentForm");

// Elementos relacionados à imagem/foto do equipamento.
const equipmentPhoto = document.getElementById('equipmentPhoto');
const textImage = document.getElementById('textImage');
const imageUrl = document.getElementById('imageEquipment');

// Elemento do modal de local e sua instância do Bootstrap Modal.
const modalLocalElement = document.getElementById("localModal");
const modalLocal = new bootstrap.Modal(modalLocalElement);

// Botões de criação, salvamento, exclusão e logout.
const btnNewEquipament = document.getElementById("btnNewEquipament");
const btnNewLocal = document.getElementById("btnNewLocal");
const btnSave = document.getElementById("btnSaveEquipament");
const btnSaveLocal = document.getElementById("btnSaveLocal");
const btnDeleteEquipament = document.getElementById("btnDeleteEquipament");
const btnDeleteLocal = document.getElementById("btnDeleteLocal");
const logoutButton = document.querySelector("#logoutButton");

// Tabela de equipamentos, saudação do usuário e contador de equipamentos ativos.
const equipamentsTable = document.querySelector("#equipmentsTable");
const userInfo = document.querySelector("#userInfo");
const activesTotal = document.querySelector("#activesTotal");

// Campos do formulário de equipamento.
const equipamentName = document.getElementById("equipamentName");
const equipmentPatrimony = document.getElementById("equipmentPatrimony");
const equipamentLocal = document.getElementById("equipamentLocal");
const equipamentStatus = document.getElementById("equipamentStatus");
const equipmentAcquisitionDate = document.getElementById("equipmentAcquisitionDate");
const equipmentCategory = document.getElementById("equipmentCategory");
const nextPreventiveDate = document.getElementById("nextPreventiveDate");

// Tabela e título do modal de locais.
const localTable = document.getElementById('localTable');
const localModalTitle = document.getElementById("localModalTitle");

// Campos do formulário de local.
const localCep = document.getElementById("localCep");
const localCity = document.getElementById("localCity");
const localEstado = document.getElementById("localEstado");
const localCnpj = document.getElementById("localCnpj");
const localNameLocation = document.getElementById("localNameLocation");
const localSector = document.getElementById("localSector");

// Campos e botões de busca e filtros de equipamentos e locais.
const searchInput = document.getElementById('searchInput');
const searchLocals = document.getElementById('searchLocals');
const filterEquipmentStatus = document.getElementById('filterEquipmentStatus');
const btnClearEquipmentFilters = document.getElementById('btnClearEquipmentFilters');
const btnClearLocalFilters = document.getElementById('btnClearLocalFilters');
const equipmentSearchForm = document.getElementById('equipmentSearchForm');
const localSearchForm = document.getElementById('localSearchForm');

// Listas em memória para armazenar dados carregados da API e aplicar filtros locais.
let allEquipments = [];
let allCategories = [];
let allLocals = [];



// Preenche o `<select>` de locais no formulário de equipamento mantendo a seleção anterior se ainda existir.
function localSelectRender(locals) {
    // Guarda o local selecionado atualmente antes de recriar as opções.
    const selectedLocal = equipamentLocal.value;
    // Insere a opção padrão desabilitada.
    equipamentLocal.innerHTML = '<option selected disabled value="">Selecione o local...</option>';

    // Cria uma `<option>` para cada local recebido.
    locals.forEach(local => {
        const option = document.createElement("option");
        option.value = local.id;
        option.textContent = `${local.nameLocation} - ${local.sector} (${local.city}/${local.state})`;
        equipamentLocal.appendChild(option);
    });

    // Restaura a seleção anterior caso o ID ainda esteja presente na lista.
    if (locals.some(local => String(local.id) === String(selectedLocal))) {
        equipamentLocal.value = selectedLocal;
    }
}

// Calcula e preenche automaticamente a data da próxima manutenção preventiva com base na categoria e data de aquisição.
function updateNextPreventiveDate() {
    // Busca a categoria selecionada na lista `allCategories`.
    const category = allCategories.find(item => String(item.id) === equipmentCategory.value);
    if (!category) {
        nextPreventiveDate.value = "";
        return;
    }

    // Converte a periodicidade em dias e valida se é um inteiro seguro positivo.
    const days = Number(category.preventivePeriodicity);
    if (!Number.isSafeInteger(days) || days < 1) {
        nextPreventiveDate.value = "";
        return;
    }

    // Usa a data de aquisição informada ou a data atual como ponto de partida.
    const baseDate = equipmentAcquisitionDate.value
        ? new Date(`${equipmentAcquisitionDate.value}T00:00:00`)
        : new Date();
    // Soma a quantidade de dias de periodicidade à data base.
    baseDate.setDate(baseDate.getDate() + days);

    // Garante que a data resultante é válida.
    if (Number.isNaN(baseDate.getTime())) {
        nextPreventiveDate.value = "";
        return;
    }

    // Formata ano, mês e dia com dois dígitos para o padrão `YYYY-MM-DD`.
    const year = baseDate.getFullYear();
    const month = String(baseDate.getMonth() + 1).padStart(2, '0');
    const day = String(baseDate.getDate()).padStart(2, '0');
    nextPreventiveDate.value = `${year}-${month}-${day}`;
}

// Renderiza a tabela de equipamentos e atualiza o indicador de equipamentos ativos.
function equipamentsTableRender(equipmentsList) {
    // Limpa o conteúdo anterior da tabela.
    equipamentsTable.innerHTML = "";

    // Se houver equipamentos na lista, cria uma linha (`<tr>`) para cada item.
    if(equipmentsList.length > 0)  {
        equipmentsList.forEach(equipment => {
            // Formata o texto de status adicionando "Manutenção " quando for Preventiva ou Corretiva.
            const status = (equipment.status == "Preventiva" || equipment.status == "Corretiva") ? `Manutenção ${equipment.status}` : `${equipment.status}`;

            const row = document.createElement("tr");

            // Monta as colunas com nome, patrimônio, local, status e botão Editar.
            row.innerHTML = `<td>${equipment.name}</td>
            <td>${equipment.patrimony}</td>
            <td>${equipment.local?.nameLocation || "Não informado"}</td>
            <td>${status}</td>
            <td> <button class="btn btn-info btnEdit" data-role-write data-id="${equipment.id}">Editar</button>
            </td>  
            `
            equipamentsTable.appendChild(row);
        });
    } else {
        // Exibe mensagem caso nenhum equipamento seja encontrado.
        equipamentsTable.innerHTML = `<tr><td colspan="5" style="text-align: center;">Nenhum equipamento encontrado.</td></tr>`;
    }

    // Atualiza o contador de equipamentos não inativos.
    dashboardRefresh(allEquipments);
}

// Renderiza a tabela de locais cadastrados.
function localtabelRender(localsList) {
    // Limpa as linhas atuais da tabela de locais.
    localTable.innerHTML = "";

    // Se existirem locais, cria uma linha para cada registro.
    if(localsList.length > 0)  {
        localsList.forEach(locals => {
            const row = document.createElement("tr");

            // Preenche nome do local, cidade/estado, setor e botão Editar.
            row.innerHTML = `<td>${locals.nameLocation}</td>
            <td>${locals.city} - ${locals.state}</td>
            <td>${locals.sector}</td>
            <td> <button class="btn btn-info btnEdit" data-role-write data-id="${locals.id}">Editar</button>
            </td>  
            `
            localTable.appendChild(row);
        });
    } else {
        // Exibe mensagem caso não haja locais na lista.
        localTable.innerHTML = `<tr><td colspan="4" style="text-align: center;">Nenhum local encontrado.</td></tr>`;
    }
}

// Atualiza o contador de equipamentos ativos (diferentes de "Inativo") na tela.
function dashboardRefresh(equipmentsList) {
    activesTotal.textContent = equipmentsList.filter(equipment => equipment.status !== "Inativo").length;
    console.log("Dashboard Atualizado!");
}

// Filtra os equipamentos em memória por texto (nome, patrimônio ou local) e status.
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

// Filtra os locais em memória por nome, cidade, estado ou setor.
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

// Consulta o CEP digitado e preenche cidade e estado caso o campo não tenha sido alterado no intervalo.
async function fillLocalCityAndState() {
    const cepConsultado = localCep.value;
    const endereco = await buscarCep(cepConsultado);

    // Se o usuário alterou o CEP enquanto a requisição ocorria, ignora o resultado antigo.
    if (localCep.value !== cepConsultado) {
        return false;
    }

    localCity.value = endereco.city;
    localEstado.value = endereco.state;
    return true;
}



// Busca os equipamentos na API, atualiza o estado e renderiza tabela e contador.
async function loadEquipments() {
    try {
        // Obtém o token de autenticação do usuário logado.
        const idToken = await verifyTokenAndUser();
        console.log(idToken);
        const response = await fetch(endPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        // Redireciona para o login se não estiver autenticado (401).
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

// Envia o formulário completo (incluindo foto via FormData) para cadastrar um novo equipamento.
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

// Envia as alterações de um equipamento existente (incluindo foto via FormData) via PUT.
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

// Exclui um equipamento pelo ID via DELETE e atualiza a lista na tela.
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

// Busca os locais cadastrados na API e atualiza a tabela e o `<select>` de locais.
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

// Cadastra um novo local via POST na API.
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

// Atualiza os dados de um local existente via PUT na API.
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

// Busca os dados completos de um local específico pelo ID.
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

// Exclui um local específico pelo ID via DELETE na API.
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

// Busca as categorias na API e preenche o `<select>` de categoria do equipamento.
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

        // Restaura a categoria selecionada caso ainda exista na lista carregada.
        if (allCategories.some(category => String(category.id) === selectedCategory)) {
            equipmentCategory.value = selectedCategory;
        }
    } catch (err) {
        console.error("Erro ao carregar categorias: ", err);
        showNotify(err.message || "Não foi possível carregar as categorias.", "danger");
    }
}



// Monitora o estado de login e carrega os dados iniciais da tela quando autenticado.
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../../login.html';
        return;
    }

    userInfo.textContent = `Bem vindo! ${user.email}`;
    applyRoleToPage(await getUserRole(user));
    await loadEquipments();
    await loadLocals();
    await loadCategories();
});

// Encerra a sessão no Firebase e redireciona para o login ao clicar em sair.
logoutButton.addEventListener('click', async () => {
    try {
        signOut(auth)
        window.location.href = "../login.html"
    } catch (err) {
        console.error("falha ao sair: ", err);
    }
})

// Limpa os campos do modal de equipamento e abre para novo cadastro.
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
    imageUrl.src = "";
    textImage.textContent = "Adicionar imagem do equipamento"
    

    modal.show();
})

// Limpa os campos do modal de local e abre para novo cadastro.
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

// Limpa cidade e estado sempre que o usuário altera o campo de CEP.
localCep.addEventListener("input", () => {
    localCity.value = "";
    localEstado.value = "";
});

// Consulta o CEP automaticamente ao sair do campo de CEP.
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

// Valida e salva ou edita um local ao clicar no botão de salvar local.
btnSaveLocal.addEventListener("click", async (event) => {
    event.preventDefault();

    // Garante consulta de cidade/estado caso o CEP esteja preenchido mas ainda sem cidade/estado.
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

    // Monta o objeto de local removendo caracteres não numéricos do CEP.
    const local = {
        cep: localCep.value.replace(/\D/g, ""), // (/"\D pega o que NÃO for número"/"g" pega em todo o texto)
        city: localCity.value.trim(),
        state: localEstado.value.trim(),
        cnpj: localCnpj.value.trim() || null,
        nameLocation: localNameLocation.value.trim(),
        sector: localSector.value.trim()
    };

    // Valida os campos obrigatórios do local.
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

// Delega clique no botão "Editar" da tabela de locais para carregar e abrir o modal de edição.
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

// Pede confirmação e exclui o local selecionado ao clicar no botão excluir local.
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

// Delega clique no botão "Editar" da tabela de equipamentos para carregar dados, imagem e abrir modal.
equipamentsTable.addEventListener('click', async (event) => {
    if (event.target.classList.contains('btnEdit')) {
        const equipmentId = Number(event.target.dataset.id);

        showNotify("Carregando dados, aguarde...", "info");

        // Registra a ação de exclusão para o equipamento selecionado.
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

            // Exibe a foto atual se existir ou configura imagem padrão com seleção de arquivo ao clicar.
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

// Trata cliques nos botões internos do modal de equipamento (Editar ou Salvar).
modalEquipment.addEventListener("click", async (event) => {
    const btnTarget = event.target.closest("button");

    if(!btnTarget) {
        return;
    }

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

// Recalcula a data da próxima preventiva ao mudar a categoria ou a data de aquisição.
equipmentCategory.addEventListener('change', updateNextPreventiveDate);
equipmentAcquisitionDate.addEventListener('input', updateNextPreventiveDate);

// Eventos de busca, filtro e limpeza para equipamentos.
searchInput.addEventListener('input', filterEquipments);
filterEquipmentStatus.addEventListener('change', filterEquipments);

btnClearEquipmentFilters.addEventListener('click', () => {
    searchInput.value = '';
    filterEquipmentStatus.value = '';
    filterEquipments();
});

equipmentSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
});

// Eventos de busca e limpeza para locais.
searchLocals.addEventListener('input', filterLocals);

btnClearLocalFilters.addEventListener('click', () => {
    searchLocals.value = '';
    filterLocals();
});

localSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
});