// Importa funções de logout e monitoramento de autenticação do Firebase Auth.
import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
// Importa a instância de autenticação configurada do projeto.
import { auth } from './services/firebase.js';
// Importa a função que valida o token e os dados do usuário autenticado.
import { verifyTokenAndUser } from './services/authService.js';
// Importa funções para obter o perfil do usuário e aplicar permissões visuais na página.
import { getUserRole, applyRoleToPage } from './services/roleService.js';

// URL da API para gerenciar técnicos.
const endPoint = 'https://maintenance-system-repw.onrender.com/technicians';



// Referência ao elemento HTML do modal de técnico e instância do Bootstrap Modal.
const modalElement = document.querySelector('#technicianModal');
const modal = new bootstrap.Modal(modalElement);
// Título exibido no topo do modal.
const modalTitle = document.querySelector('#technicianModalTitle');

// Botões de novo cadastro, salvar/editar e excluir técnico.
const btnNewTechnician = document.querySelector('#btnNewTechnician');
const btnSaveTechnician = document.querySelector('#btnSaveTechnician');
const btnDeleteTechnician = document.querySelector('#btnDeleteTechnician');

// Campos do formulário de técnico dentro do modal.
const technicianName = document.querySelector('#technicianName');
const technicianPhone = document.querySelector('#technicianPhone');
const technicianEmail = document.querySelector('#technicianEmail');
const technicianSpecialty = document.querySelector('#technicianSpecialty');
const technicianStatus = document.querySelector('#technicianStatus');

// Tabela, contador de ativos, botão de sair e saudação do usuário.
const techniciansTable = document.querySelector('#techniciansTable');
const activeTechniciansTotal = document.querySelector('#activeTechniciansTotal');
const logoutButton = document.querySelector('#logoutButton');
const userInfo = document.querySelector('#userInfo');

// Campos e botões de busca e filtro de técnicos.
const searchInput = document.getElementById('searchInput');
const filterTechnicianStatus = document.getElementById('filterTechnicianStatus');
const btnClearTechnicianFilters = document.getElementById('btnClearTechnicianFilters');
const technicianSearchForm = document.getElementById('technicianSearchForm');

// Armazena todos os técnicos carregados da API para aplicar filtros localmente.
let allTechnicians = [];



// Renderiza a tabela de técnicos e atualiza o total de técnicos ativos.
function renderTechnicians(technicians) {
    // Limpa o conteúdo atual da tabela.
    techniciansTable.innerHTML = "";

    // Se houver técnicos na lista, cria uma linha (`<tr>`) para cada registro.
    if(technicians.length > 0)  {
        technicians.forEach(technician => {
            // Cria o elemento de linha da tabela.
            const row = document.createElement("tr");

            // Preenche as colunas com nome, especialidade, status e botão Editar.
            row.innerHTML = `<td>${technician.name}</td>
            <td>${technician.specialty}</td>
            <td>${technician.status}</td>
            <td> <button class="btn btn-info btnEdit" data-role-write data-id="${technician.id}">Editar</button>
            </td>  
            `
            // Adiciona a linha ao corpo da tabela.
            techniciansTable.appendChild(row);
        });
    } else {
        // Exibe mensagem centralizada caso nenhum técnico corresponda à listagem.
        techniciansTable.innerHTML = `<tr><td colspan="4" style="text-align: center;">Nenhum técnico encontrado.</td></tr>`;
    }

    // Atualiza o contador com a quantidade total de técnicos com status `'Ativo'`.
    activeTechniciansTotal.textContent = allTechnicians.filter(
        (technician) => technician.status === 'Ativo'
    ).length;

}

// Filtra os técnicos em memória por texto (nome, e-mail ou especialidade) e status.
function filterTechnicians() {
    // Captura o termo de busca em minúsculas e o filtro de status selecionado.
    const term = searchInput.value.toLowerCase();
    const status = filterTechnicianStatus.value;

    // Filtra `allTechnicians` conforme os critérios preenchidos.
    const result = allTechnicians.filter(technician =>
        (!term
            || technician.name.toLowerCase().includes(term)
            || technician.email.toLowerCase().includes(term)
            || technician.specialty.toLowerCase().includes(term))
        && (!status || technician.status === status)
    );

    // Re-renderiza a tabela com os técnicos filtrados.
    renderTechnicians(result);
}



// Busca todos os técnicos na API, salva em `allTechnicians` e renderiza na tela.
async function loadTechnicians() {
    try {
        // Obtém o token válido do usuário autenticado.
        const idToken = await verifyTokenAndUser();
        // Faz requisição GET para listar técnicos.
        const response = await fetch(endPoint, {
            headers: { Authorization: `Bearer ${idToken}` }
        });

        // Redireciona para o login se não estiver autorizado (401).
        if (response.status === 401) {
            window.location.href = '../../login.html';
            return;
        }

        // Lança erro caso a resposta HTTP não seja bem-sucedida.
        if (!response.ok) {
            throw new Error('Falha ao carregar técnicos.');
        }

        // Converte o JSON recebido, guarda na variável global e exibe na tabela.
        allTechnicians = await response.json();
        renderTechnicians(allTechnicians);
    } catch (err) {
        // Registra o erro e exibe notificação visual.
        console.error('Erro ao carregar técnicos: ', err);
        window.showNotify(err.message || 'Não foi possível carregar os técnicos.', 'danger');
    }
}

// Busca os dados completos de um técnico específico pelo `id`.
async function getTechnicianById(id) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Faz requisição GET para `${endPoint}/${id}`.
    const response = await fetch(`${endPoint}/${id}`, {
        headers: { Authorization: `Bearer ${idToken}` }
    });

    // Lança erro se não conseguir buscar o técnico.
    if (!response.ok) {
        throw new Error('Não foi possível buscar os dados do técnico.');
    }

    // Retorna os dados do técnico em JSON.
    return response.json();
}

// Envia um novo técnico para cadastro na API via POST.
async function saveTechnician(technician) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia os dados do técnico em JSON.
    const response = await fetch(endPoint, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(technician)
    });
    // Lê a resposta JSON do servidor.
    const result = await response.json();

    // Se falhar, lança exceção com a mensagem do servidor ou padrão.
    if (!response.ok) {
        throw new Error(result.message || 'Erro ao cadastrar o técnico.');
    }

    // Retorna o resultado do cadastro.
    return result;
}

// Atualiza os dados de um técnico existente na API via PUT.
async function editTechnician(id, technician) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia os dados atualizados para o endpoint do técnico.
    const response = await fetch(`${endPoint}/${id}`, {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(technician)
    });

    // Se falhar, lê a mensagem de erro e lança exceção.
    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Erro ao editar o técnico.');
    }
}

// Exclui um técnico pelo `id` via DELETE e recarrega a lista.
async function deleteTechnician(id) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia a requisição DELETE para `${endPoint}/${id}`.
    const response = await fetch(`${endPoint}/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` }
    });

    // Se falhar, lê a mensagem de erro e lança exceção.
    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Erro ao excluir o técnico.');
    }

    // Recarrega a lista de técnicos após a exclusão.
    await loadTechnicians();
}



// Monitora o estado de autenticação e inicializa a página quando houver usuário logado.
onAuthStateChanged(auth, async (user) => {
    // Se não houver usuário autenticado, redireciona para `login.html`.
    if (!user) {
        window.location.href = '../../login.html';
        return;
    }

    // Exibe saudação com o e-mail do usuário e aplica permissões conforme o perfil.
    userInfo.textContent = `Bem vindo! ${user.email}`;
    applyRoleToPage(await getUserRole(user));
    // Carrega a lista de técnicos.
    loadTechnicians();
});

// Encerra a sessão no Firebase e redireciona para o login ao clicar em sair.
logoutButton.addEventListener('click', async () => {
    try {
        await signOut(auth);
        window.location.href = '../../login.html';
    } catch (err) {
        console.error('Falha ao sair: ', err);
        window.showNotify('Não foi possível encerrar a sessão.', 'danger');
    }
});

// Limpa o formulário e abre o modal para cadastrar um novo técnico.
btnNewTechnician.addEventListener('click', () => {
    // Reseta os campos do formulário e define status padrão `'Ativo'`.
    technicianName.value = '';
    technicianPhone.value = '';
    technicianEmail.value = '';
    technicianSpecialty.value = '';
    technicianStatus.value = 'Ativo';
    // Configura botão salvar, remove ID anterior e esconde o botão excluir.
    btnSaveTechnician.textContent = 'Salvar';
    delete btnSaveTechnician.dataset.id;
    btnDeleteTechnician.classList.add('d-none');
    modalTitle.textContent = 'Novo Técnico';
    // Exibe o modal.
    modal.show();
});

// Delega cliques na tabela para abrir o modal de edição ao clicar em "Editar".
techniciansTable.addEventListener('click', async (event) => {
    // Verifica se o clique ocorreu em um botão `.btnEdit`.
    const editButton = event.target.closest('.btnEdit');
    if (!editButton) {
        return;
    }

    try {
        // Busca os dados do técnico pelo ID e preenche os campos do modal.
        const technician = await getTechnicianById(editButton.dataset.id);
        technicianName.value = technician.name;
        technicianPhone.value = technician.phone;
        technicianEmail.value = technician.email;
        technicianSpecialty.value = technician.specialty;
        technicianStatus.value = technician.status;
        // Configura o botão para modo edição, guarda o ID e exibe o botão excluir.
        btnSaveTechnician.textContent = 'Editar';
        btnSaveTechnician.dataset.id = technician.id;
        btnDeleteTechnician.classList.remove('d-none');
        modalTitle.textContent = 'Editar Técnico';
        // Abre o modal preenchido.
        modal.show();
    } catch (err) {
        console.error('Erro ao carregar técnico: ', err);
        window.showNotify(err.message || 'Não foi possível carregar o técnico.', 'danger');
    }
});

// Valida e salva (cria ou edita) o técnico ao clicar no botão principal do modal.
btnSaveTechnician.addEventListener('click', async () => {
    // Monta o objeto com os valores dos campos removendo espaços extras.
    const technician = {
        name: technicianName.value.trim(),
        phone: technicianPhone.value.trim(),
        email: technicianEmail.value.trim(),
        specialty: technicianSpecialty.value.trim(),
        status: technicianStatus.value
    };

    // Verifica se todos os campos obrigatórios foram preenchidos.
    if (!technician.name || !technician.phone || !technician.email || !technician.specialty || !technician.status) {
        window.showNotify('Preencha todos os campos obrigatórios.', 'danger');
        return;
    }

    // Valida o formato do e-mail usando a validação nativa do input HTML.
    if (!technicianEmail.checkValidity()) {
        window.showNotify('Informe um e-mail válido.', 'danger');
        return;
    }

    try {
        // Se existir `dataset.id`, edita o técnico existente; caso contrário, cria um novo.
        if (btnSaveTechnician.dataset.id) {
            await editTechnician(btnSaveTechnician.dataset.id, technician);
            window.showNotify('Técnico editado com sucesso!', 'success');
        } else {
            const result = await saveTechnician(technician);
            window.showNotify(result.message || 'Técnico cadastrado com sucesso!', 'success');
        }

        // Fecha o modal e atualiza a listagem na tela.
        modal.hide();
        await loadTechnicians();
    } catch (err) {
        console.error('Erro ao salvar técnico: ', err);
        window.showNotify(err.message || 'Não foi possível salvar o técnico.', 'danger');
    }
});

// Pede confirmação e exclui o técnico selecionado ao clicar em excluir.
btnDeleteTechnician.addEventListener('click', () => {
    // Recupera o ID do técnico que está sendo editado no modal.
    const id = btnSaveTechnician.dataset.id;
    // Exibe caixa de confirmação antes de apagar permanentemente.
    window.showConfirm(
        'Excluir Técnico',
        'Tem certeza que deseja apagar este técnico permanentemente?',
        "","Sim, Apagar!",
        async () => {
            try {
                // Exclui o técnico, fecha o modal e exibe notificação de sucesso.
                await deleteTechnician(id);
                modal.hide();
                window.showNotify('Técnico apagado com sucesso!', 'success');
            } catch (err) {
                console.error('Erro ao excluir técnico: ', err);
                window.showNotify(err.message || 'Não foi possível excluir o técnico.', 'danger');
            }
        }
    );
});

// Dispara o filtro ao digitar na busca ou alterar o filtro de status.
searchInput.addEventListener('input', filterTechnicians);
filterTechnicianStatus.addEventListener('change', filterTechnicians);

// Limpa os filtros de busca e status e reexibe a lista filtrada/completa.
btnClearTechnicianFilters.addEventListener('click', () => {
    searchInput.value = '';
    filterTechnicianStatus.value = '';
    filterTechnicians();
});

// Impede o recarregamento padrão da página ao submeter o formulário de busca.
technicianSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
});