// Importa funções de logout e observação de estado de autenticação do Firebase Auth.
import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
// Importa a instância de autenticação configurada do projeto.
import { auth } from './services/firebase.js';
// Importa a função que valida o token e os dados do usuário autenticado.
import { verifyTokenAndUser } from './services/authService.js';
// Importa funções para obter o perfil do usuário e aplicar permissões visuais na página.
import { getUserRole, applyRoleToPage } from './services/roleService.js';

// URL base da API de ordens de serviço.
const endPoint = 'https://maintenance-system-repw.onrender.com/work-orders';
// URL da API para buscar os equipamentos disponíveis.
const equipmentsEndPoint = 'https://maintenance-system-repw.onrender.com/equipments';
// URL da API para buscar os técnicos disponíveis.
const techniciansEndPoint = 'https://maintenance-system-repw.onrender.com/technicians';



// Referência ao elemento HTML do modal de ordem de serviço.
const workOrderModalElement = document.getElementById("workOrderModal");
// Instancia o modal do Bootstrap para controlar abertura e fechamento via JS.
const workOrderModal = new bootstrap.Modal(workOrderModalElement);
// Título exibido no topo do modal.
const workOrderModalTitle = document.getElementById("workOrderModalTitle");

// Botões principais de ação e saída.
const btnNewWorkOrder = document.getElementById("btnNewWorkOrder");
const btnSaveWorkOrder = document.getElementById("btnSaveWorkOrder");
const logoutButton = document.getElementById("logoutButton");

// Elementos da tabela, contador, informações do usuário e filtros.
const workOrdersTable = document.getElementById("workOrdersTable");
const workOrdersTotal = document.getElementById("workOrdersTotal");
const userInfo = document.getElementById("userInfo");
const searchInput = document.getElementById("searchInput");
const filterPriority = document.getElementById("filterPriority");
const filterEquipment = document.getElementById("filterEquipment");
const filterStatus = document.getElementById("filterStatus");
const filterTechnician = document.getElementById("filterTechnician");
const btnClearWorkOrderFilters = document.getElementById("btnClearWorkOrderFilters");
const searchForm = document.getElementById("searchForm");

// Campos do formulário dentro do modal de ordem de serviço.
const workOrderEquipment = document.getElementById("workOrderEquipment");
const workOrderTechnician = document.getElementById("workOrderTechnician");
const workOrderDescription = document.getElementById("workOrderDescription");
const workOrderPriority = document.getElementById("workOrderPriority");
const workOrderStartDate = document.getElementById("workOrderStartDate");
const workOrderExpectedDate = document.getElementById("workOrderExpectedDate");
const workOrderStatus = document.getElementById("workOrderStatus");

// Armazena todas as ordens de serviço carregadas da API para permitir filtros sem nova requisição.
let allWorkOrders = [];



// Formata uma data em texto (`YYYY-MM-DD...`) para o padrão brasileiro (`DD/MM/YYYY`).
function formatDateBr(value) {
    // Se não houver data, retorna string vazia.
    if (!value) {
        return "";
    }

    // Separa ano, mês e dia dos primeiros 10 caracteres da data.
    const [year, month, day] = value.slice(0, 10).split("-");
    // Retorna no formato brasileiro.
    return `${day}/${month}/${year}`;
}

// Retorna a data atual no formato `YYYY-MM-DD` (útil para preencher inputs `type="date"`).
function formatDateEn() {
    // Obtém a data/hora atual em formato ISO UTC.
    const date = new Date().toISOString();

    // Extrai ano, mês e dia.
    const [year, month, day] = date.slice(0, 10).split("-");
    // Retorna no formato exigido por campos de data HTML.
    return `${year}-${month}-${day}`;
}

// Atualiza o contador total de ordens de serviço exibido na tela.
function dashboardRefresh(workOrdersList) {
    // Define o texto com a quantidade de ordens da lista recebida.
    workOrdersTotal.textContent = workOrdersList.length;
    // Registra no console que o histórico foi atualizado.
    console.log("Histórico de ordens de serviço atualizado!");
}

// Renderiza as linhas da tabela de ordens de serviço com base na lista informada.
function workOrdersTableRender(workOrdersList) {
    // Limpa o conteúdo anterior da tabela.
    workOrdersTable.innerHTML = "";

    // Se existirem ordens de serviço na lista, cria uma linha `<tr>` para cada uma.
    if (workOrdersList.length > 0) {
        workOrdersList.forEach(workOrder => {
            // Cria o elemento de linha da tabela.
            const row = document.createElement("tr");
            // Obtém o nome do equipamento ou um texto padrão caso não venha vinculado.
            const equipmentName = workOrder.equipment ? workOrder.equipment.name : "Equipamento não encontrado";
            // Obtém o nome do técnico ou um texto padrão caso não venha vinculado.
            const technicianName = workOrder.technician ? workOrder.technician.name : "Técnico não encontrado";

            // Preenche as colunas da linha com os dados e botões de ação (Editar e, se não concluída, Concluir).
            row.innerHTML = `<td>${equipmentName}</td>
                <td>${technicianName}</td>
                <td>${workOrder.description}</td>
                <td>${workOrder.priority}</td>
                <td>${formatDateBr(workOrder.startDate)}</td>
                <td>${formatDateBr(workOrder.expectedDeliveryDate)}</td>
                <td>${workOrder.status}</td>
                <td class="text-nowrap">
                    <button class="btn btn-info btn-sm btnEdit" data-role-write data-id="${workOrder.id}">Editar</button>
                    ${workOrder.status !== "Concluída"
                        ? `<button class="btn btn-success btn-sm btnComplete ms-2" data-role-write data-id="${workOrder.id}">Concluir</button>`
                        : ""}
                </td>`;
            // Adiciona a linha montada ao corpo da tabela.
            workOrdersTable.appendChild(row);
        });
    } else {
        // Exibe uma linha única informando que não há registros quando a lista está vazia.
        workOrdersTable.innerHTML = `<tr><td colspan="8" style="text-align: center;">Nenhuma ordem de serviço encontrada.</td></tr>`;
    }

    // Atualiza o total exibido na tela de acordo com a lista renderizada.
    dashboardRefresh(workOrdersList);
}

// Aplica os filtros de texto, prioridade, equipamento, status e técnico sobre `allWorkOrders`.
function filterWorkOrders() {
    // Captura os valores atuais dos campos de busca e filtros.
    const term = searchInput.value.toLowerCase();
    const priority = filterPriority.value;
    const equipmentId = filterEquipment.value;
    const status = filterStatus.value;
    const technicianId = filterTechnician.value;

    // Filtra o array completo de ordens de serviço conforme os critérios preenchidos.
    const result = allWorkOrders.filter(workOrder => {
        // Verifica se o termo digitado aparece no equipamento, técnico, descrição ou status.
        const matchesText = !term
            || (workOrder.equipment && workOrder.equipment.name.toLowerCase().includes(term))
            || (workOrder.technician && workOrder.technician.name.toLowerCase().includes(term))
            || (workOrder.description && workOrder.description.toLowerCase().includes(term))
            || (workOrder.status && workOrder.status.toLowerCase().includes(term));

        // Retorna `true` apenas se o item atender à busca textual e a todos os filtros selecionados.
        return matchesText
            && (!priority || workOrder.priority === priority)
            && (!equipmentId || String(workOrder.equipmentId) === equipmentId)
            && (!status || workOrder.status === status)
            && (!technicianId || String(workOrder.technicianId) === technicianId);
    });

    // Re-renderiza a tabela apenas com os resultados filtrados.
    workOrdersTableRender(result);
}



// Busca os equipamentos na API e preenche os `<select>` do modal e do filtro.
async function loadEquipments() {
    try {
        // Obtém o token válido do usuário logado para autenticar a requisição.
        const idToken = await verifyTokenAndUser();
        // Faz a requisição GET para listar equipamentos.
        const response = await fetch(equipmentsEndPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        // Se não estiver autorizado (401), redireciona para a tela de login.
        if (response.status === 401) {
            window.location.href = '../../login.html';
            return;
        }

        // Lança erro caso a resposta HTTP não seja bem-sucedida.
        if (!response.ok) {
            throw new Error("Falha ao carregar equipamentos.");
        }

        // Converte o corpo da resposta de JSON para array/objeto JS.
        const equipments = await response.json();
        // Reseta as opções iniciais dos selects de equipamento.
        workOrderEquipment.innerHTML = '<option selected disabled value="">Selecione o equipamento...</option>';
        filterEquipment.innerHTML = '<option value="">Todos os equipamentos</option>';

        // Cria as opções de cada equipamento para o formulário e para o filtro.
        equipments.forEach(equipment => {
            const option = document.createElement("option");
            option.value = equipment.id;
            option.textContent = `${equipment.name} - ${equipment.patrimony}`;
            workOrderEquipment.appendChild(option);

            const filterOption = document.createElement("option");
            filterOption.value = equipment.id;
            filterOption.textContent = equipment.name;
            filterEquipment.appendChild(filterOption);
        });

        // Registra a data atual no console.
        const date = new Date()
        console.log(date);
    } catch (err) {
        // Exibe erro no console e notifica o usuário na tela.
        console.error("Erro ao carregar equipamentos: ", err);
        showNotify(err.message || "Não foi possível carregar os equipamentos.", "danger");
    }
}

// Busca os técnicos na API e preenche os `<select>` do modal e do filtro.
async function loadTechnicians() {
    try {
        // Obtém o token de autenticação do usuário.
        const idToken = await verifyTokenAndUser();
        // Faz a requisição GET para listar técnicos.
        const response = await fetch(techniciansEndPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        // Redireciona para login caso o token seja inválido/expirado (401).
        if (response.status === 401) {
            window.location.href = '../../login.html';
            return;
        }

        // Lança erro se a requisição falhar.
        if (!response.ok) {
            throw new Error("Falha ao carregar técnicos.");
        }

        // Converte a resposta em lista de técnicos.
        const technicians = await response.json();
        // Reseta as opções iniciais dos selects de técnico.
        workOrderTechnician.innerHTML = '<option selected disabled value="">Selecione o técnico...</option>';
        filterTechnician.innerHTML = '<option value="">Todos os técnicos</option>';

        // Adiciona cada técnico como opção no modal e no filtro.
        technicians.forEach(technician => {
            const option = document.createElement("option");
            option.value = technician.id;
            option.textContent = `${technician.name} - ${technician.specialty}`;
            workOrderTechnician.appendChild(option);

            const filterOption = document.createElement("option");
            filterOption.value = technician.id;
            filterOption.textContent = technician.name;
            filterTechnician.appendChild(filterOption);
        });
    } catch (err) {
        // Exibe erro no console e notifica o usuário.
        console.error("Erro ao carregar técnicos: ", err);
        showNotify(err.message || "Não foi possível carregar os técnicos.", "danger");
    }
}

// Busca todas as ordens de serviço na API, atualiza o estado e renderiza a tabela.
async function loadWorkOrders() {
    try {
        // Obtém o token de autenticação do usuário.
        const idToken = await verifyTokenAndUser();
        // Faz a requisição GET para buscar ordens de serviço.
        const response = await fetch(endPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        // Redireciona para login em caso de 401.
        if (response.status === 401) {
            window.location.href = '../../login.html';
            return;
        }

        // Lança erro caso a resposta não seja OK.
        if (!response.ok) {
            throw new Error("Falha ao carregar o histórico de ordens de serviço.");
        }

        // Salva todas as ordens no array global e atualiza tabela e contador.
        allWorkOrders = await response.json();
        workOrdersTableRender(allWorkOrders);
        dashboardRefresh(allWorkOrders);
    } catch (err) {
        // Exibe erro no console e notifica o usuário.
        console.error("Erro ao carregar ordens de serviço: ", err);
        showNotify(err.message || "Não foi possível carregar o histórico.", "danger");
    }
}

// Envia uma nova ordem de serviço para a API via POST.
async function saveWorkOrder(workOrder) {
    try {
        // Obtém o token de autenticação.
        const idToken = await verifyTokenAndUser();
        // Envia os dados da ordem de serviço em JSON.
        const response = await fetch(endPoint, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${idToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(workOrder)
        });
        // Lê a resposta JSON retornada pelo servidor.
        const result = await response.json();

        // Se o servidor retornou erro, lança exceção com a mensagem recebida ou padrão.
        if (!response.ok) {
            throw new Error(result.message || "Erro ao abrir a ordem de serviço.");
        }

        // Retorna o resultado criado.
        return result;
    } catch (err) {
        // Registra o erro e repassa para quem chamou `saveWorkOrder`.
        console.error("Erro ao abrir ordem de serviço: ", err);
        throw err;
    }
}

// Atualiza uma ordem de serviço existente na API via PUT.
async function editWorkOrder(id, workOrder) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia os dados atualizados para o endpoint do ID informado.
    const response = await fetch(`${endPoint}/${id}`, {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(workOrder)
    });

    // Se falhar, lê a mensagem de erro do servidor e lança exceção.
    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Erro ao editar a ordem de serviço.");
    }
}

// Altera apenas o status de uma ordem de serviço na API via PATCH.
async function updateWorkOrderStatus(id, status) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia o novo status para a rota `/status`.
    const response = await fetch(`${endPoint}/${id}/status`, {
        method: 'PATCH',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
    });

    // Se falhar, lê a mensagem de erro e lança exceção.
    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Erro ao alterar o status da ordem de serviço.");
    }
}

// Busca os detalhes de uma ordem de serviço específica pelo ID.
async function getWorkOrderById(id) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Faz requisição GET para `${endPoint}/${id}`.
    const response = await fetch(`${endPoint}/${id}`, {
        headers: {
            Authorization: `Bearer ${idToken}`
        }
    });

    // Lança erro se a consulta falhar.
    if (!response.ok) {
        throw new Error("Não foi possível buscar os dados da ordem de serviço.");
    }

    // Retorna os dados da ordem de serviço em JSON.
    return await response.json();
}



// Monitora o estado de login do usuário no Firebase ao carregar/alterar a sessão.
onAuthStateChanged(auth, async (user) => {
    // Se não houver usuário autenticado, redireciona para a tela de login.
    if (!user) {
        window.location.href = '../../login.html';
        return;
    }

    // Exibe mensagem de boas-vindas com o e-mail do usuário logado.
    userInfo.textContent = `Bem vindo! ${user.email}`;
    // Aplica permissões na interface conforme o perfil do usuário.
    applyRoleToPage(await getUserRole(user));
    // Carrega equipamentos, técnicos e ordens de serviço em sequência.
    await loadEquipments();
    await loadTechnicians();
    await loadWorkOrders();
});

// Encerra a sessão no Firebase e redireciona para o login ao clicar em sair.
logoutButton.addEventListener('click', async () => {
    try {
        await signOut(auth);
        window.location.href = '../../login.html';
    } catch (err) {
        console.error("Falha ao sair: ", err);
        showNotify("Não foi possível encerrar a sessão.", "danger");
    }
});

// Prepara e abre o modal para criar uma nova ordem de serviço.
btnNewWorkOrder.addEventListener("click", () => {
    // Remove eventual ID de edição anterior do botão salvar.
    delete btnSaveWorkOrder.dataset.id;
    // Configura textos e valores iniciais dos campos para criação.
    btnSaveWorkOrder.textContent = "Salvar";
    workOrderModalTitle.textContent = "Abrir Ordem de Serviço";
    workOrderEquipment.value = "";
    workOrderTechnician.value = "";
    workOrderDescription.value = "";
    workOrderPriority.value = "Baixa";
    workOrderStartDate.value = formatDateEn();
    workOrderExpectedDate.value = "";
    workOrderStatus.value = "Aberta";

    // Habilita os campos apenas se o status inicial for "Aberta".
    const open = workOrderStatus.value === "Aberta";

    const inputWork = [
        workOrderEquipment,
        workOrderTechnician,
        workOrderDescription,
        workOrderPriority,
        workOrderStartDate,
        workOrderExpectedDate,
    ];

    inputWork.forEach(input => input.disabled = !open);

    // Exibe o modal na tela.
    workOrderModal.show();
});

// Delega cliques dentro da tabela para os botões de Editar e Concluir ordem de serviço.
workOrdersTable.addEventListener("click", async (event) => {
    // Trata clique no botão "Editar".
    if (event.target.classList.contains("btnEdit")) {
        try {
            // Busca os dados completos da ordem clicada.
            const workOrder = await getWorkOrderById(event.target.dataset.id);

            // Preenche o formulário do modal com os dados da ordem.
            workOrderEquipment.value = workOrder.equipmentId;
            workOrderTechnician.value = workOrder.technicianId;
            workOrderDescription.value = workOrder.description;
            workOrderPriority.value = workOrder.priority;
            workOrderStartDate.value = workOrder.startDate ? workOrder.startDate.slice(0, 10) : "";
            workOrderExpectedDate.value = workOrder.startDate ? workOrder.expectedDeliveryDate.slice(0, 10) : "";
            workOrderStatus.value = workOrder.status;
            btnSaveWorkOrder.textContent = "Editar";
            btnSaveWorkOrder.dataset.id = workOrder.id;
            workOrderModalTitle.textContent = "Editar Ordem de Serviço";

            // Bloqueia os campos do formulário se a ordem já estiver concluída.
            const isCompleted = workOrder.status === "Concluída";

            const inputWork = [
                workOrderEquipment,
                workOrderTechnician,
                workOrderDescription,
                workOrderPriority,
                workOrderStartDate,
                workOrderExpectedDate,
            ];

            inputWork.forEach(input => input.disabled = isCompleted);

            // Abre o modal de edição.
            workOrderModal.show();
        } catch (err) {
            console.error("Erro ao carregar ordem de serviço: ", err);
            showNotify(err.message || "Não foi possível carregar a ordem de serviço.", "danger");
        }
    }

    // Trata clique no botão "Concluir".
    if (event.target.classList.contains("btnComplete")) {
        const workOrderId = event.target.dataset.id;
        // Exibe diálogo de confirmação antes de marcar a ordem como concluída.
        showConfirm(
            "Concluir manutenção",
            "Deseja marcar esta ordem de serviço como concluída?",
            "warning",
            "Sim, concluir!",
            async () => {
                try {
                    // Atualiza o status para "Concluída" na API e recarrega a lista.
                    await updateWorkOrderStatus(workOrderId, "Concluída");
                    showNotify("Manutenção concluída com sucesso!", "success");
                    await loadWorkOrders();
                } catch (err) {
                    console.error("Erro ao concluir manutenção: ", err);
                    showNotify(err.message || "Não foi possível concluir a manutenção.", "danger");
                }
            }
        );
    }
});

// Trata cliques nos botões "Salvar" ou "Editar" dentro do modal de ordem de serviço.
workOrderModalElement.addEventListener("click", async (event) => {
    // Verifica se o clique foi em algum botão interno do modal.
    const btnTarget = event.target.closest("button");

    // Ignora cliques que não sejam nos botões de "Editar" ou "Salvar".
    if (!btnTarget || (!btnTarget.textContent.includes("Editar") && !btnTarget.textContent.includes("Salvar"))) {
        return;
    }

    // Evita comportamento padrão de envio de formulário/recarregamento da página.
    event.preventDefault();

    // Monta o objeto da ordem de serviço com os valores atuais dos campos.
    const workOrder = {
        equipmentId: Number(workOrderEquipment.value),
        technicianId: Number(workOrderTechnician.value),
        description: workOrderDescription.value.trim(),
        priority: workOrderPriority.value,
        startDate: workOrderStartDate.value ? workOrderStartDate.value : "",
        expectedDeliveryDate: workOrderExpectedDate.value ? workOrderExpectedDate.value : "",
        status: workOrderStatus.value
    };

    // Valida se todos os campos obrigatórios foram preenchidos.
    if (!workOrder.equipmentId || !workOrder.technicianId || !workOrder.description
        || !workOrder.startDate || !workOrder.expectedDeliveryDate) {
        showNotify("Preencha todos os campos obrigatórios.", "danger");
        return;
    }

    // Se o botão for "Editar", atualiza a ordem existente.
    if (btnTarget.textContent.includes("Editar")) {
        try {
            await editWorkOrder(btnSaveWorkOrder.dataset.id, workOrder);
            showNotify("Ordem de serviço editada com sucesso!", "success");
            workOrderModal.hide();
            await loadWorkOrders();
        } catch (err) {
            console.error("Erro ao editar ordem de serviço: ", err);
            showNotify(err.message || "Não foi possível editar a ordem de serviço.", "danger");
        }
    }

    // Se o botão for "Salvar", cria uma nova ordem de serviço.
    if (btnTarget.textContent.includes("Salvar")) {
        try {
            const result = await saveWorkOrder(workOrder);
            showNotify(result.message || "Ordem de serviço aberta com sucesso!", "success");
            workOrderModal.hide();
            await loadWorkOrders();
        } catch (err) {
            showNotify(err.message || "Não foi possível abrir a ordem de serviço.", "danger");
        }
    }
});

// Dispara a filtragem sempre que o usuário digita na busca ou muda algum filtro.
searchInput.addEventListener("input", filterWorkOrders);
filterPriority.addEventListener("change", filterWorkOrders);
filterEquipment.addEventListener("change", filterWorkOrders);
filterStatus.addEventListener("change", filterWorkOrders);
filterTechnician.addEventListener("change", filterWorkOrders);

// Limpa todos os campos de filtro e reexibe todas as ordens de serviço.
btnClearWorkOrderFilters.addEventListener("click", () => {
    searchInput.value = "";
    filterPriority.value = "";
    filterEquipment.value = "";
    filterStatus.value = "";
    filterTechnician.value = "";
    workOrdersTableRender(allWorkOrders);
});

// Impede o envio tradicional (reload) do formulário de pesquisa ao pressionar Enter.
searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
});