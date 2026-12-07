import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { auth } from './services/firebase.js';
import { verifyTokenAndUser } from './services/authService.js';
import { getUserRole, applyRoleToPage } from './services/roleService.js';

const endPoint = 'https://maintenance-system-repw.onrender.com/technicians';

const modalElement = document.querySelector('#technicianModal');
const modal = new bootstrap.Modal(modalElement);
const modalTitle = document.querySelector('#technicianModalTitle');

const btnNewTechnician = document.querySelector('#btnNewTechnician');
const btnSaveTechnician = document.querySelector('#btnSaveTechnician');
const btnDeleteTechnician = document.querySelector('#btnDeleteTechnician');

const technicianName = document.querySelector('#technicianName');
const technicianPhone = document.querySelector('#technicianPhone');
const technicianEmail = document.querySelector('#technicianEmail');
const technicianSpecialty = document.querySelector('#technicianSpecialty');
const technicianStatus = document.querySelector('#technicianStatus');

const techniciansTable = document.querySelector('#techniciansTable');
const activeTechniciansTotal = document.querySelector('#activeTechniciansTotal');
const logoutButton = document.querySelector('#logoutButton');
const userInfo = document.querySelector('#userInfo');

const searchInput = document.getElementById('searchInput');
const filterTechnicianStatus = document.getElementById('filterTechnicianStatus');
const btnClearTechnicianFilters = document.getElementById('btnClearTechnicianFilters');
const technicianSearchForm = document.getElementById('technicianSearchForm');

let allTechnicians = [];

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = '../../login.html';
        return;
    }

    userInfo.textContent = `Bem vindo! ${user.email}`;
    applyRoleToPage(await getUserRole(user));
    loadTechnicians();
});

logoutButton.addEventListener('click', async () => {
    try {
        await signOut(auth);
        window.location.href = '../../login.html';
    } catch (err) {
        console.error('Falha ao sair: ', err);
        window.showNotify('Não foi possível encerrar a sessão.', 'danger');
    }
});

async function loadTechnicians() {
    try {
        const idToken = await verifyTokenAndUser();
        const response = await fetch(endPoint, {
            headers: { Authorization: `Bearer ${idToken}` }
        });

        if (response.status === 401) {
            window.location.href = '../../login.html';
            return;
        }

        if (!response.ok) {
            throw new Error('Falha ao carregar técnicos.');
        }

        allTechnicians = await response.json();
        renderTechnicians(allTechnicians);
    } catch (err) {
        console.error('Erro ao carregar técnicos: ', err);
        window.showNotify(err.message || 'Não foi possível carregar os técnicos.', 'danger');
    }
}

function renderTechnicians(technicians) {
    techniciansTable.innerHTML = "";

    if(technicians.length > 0)  {
        technicians.forEach(technician => {
            const row = document.createElement("tr");

            row.innerHTML = `<td>${technician.name}</td>
            <td>${technician.specialty}</td>
            <td>${technician.status}</td>
            <td> <button class="btn btn-info btnEdit" data-role-write data-id="${technician.id}">Editar</button>
            </td>  
            `
            techniciansTable.appendChild(row);
        });
    } else {
        techniciansTable.innerHTML = `<tr><td colspan="4" style="text-align: center;">Nenhum técnico encontrado.</td></tr>`;
    }

    activeTechniciansTotal.textContent = allTechnicians.filter(
        (technician) => technician.status === 'Ativo'
    ).length;

}

function filterTechnicians() {
    const term = searchInput.value.toLowerCase();
    const status = filterTechnicianStatus.value;

    const result = allTechnicians.filter(technician =>
        (!term
            || technician.name.toLowerCase().includes(term)
            || technician.email.toLowerCase().includes(term)
            || technician.specialty.toLowerCase().includes(term))
        && (!status || technician.status === status)
    );

    renderTechnicians(result);
}

async function getTechnicianById(id) {
    const idToken = await verifyTokenAndUser();
    const response = await fetch(`${endPoint}/${id}`, {
        headers: { Authorization: `Bearer ${idToken}` }
    });

    if (!response.ok) {
        throw new Error('Não foi possível buscar os dados do técnico.');
    }

    return response.json();
}

async function saveTechnician(technician) {
    const idToken = await verifyTokenAndUser();
    const response = await fetch(endPoint, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(technician)
    });
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Erro ao cadastrar o técnico.');
    }

    return result;
}

async function editTechnician(id, technician) {
    const idToken = await verifyTokenAndUser();
    const response = await fetch(`${endPoint}/${id}`, {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(technician)
    });

    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Erro ao editar o técnico.');
    }
}

async function deleteTechnician(id) {
    const idToken = await verifyTokenAndUser();
    const response = await fetch(`${endPoint}/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` }
    });

    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Erro ao excluir o técnico.');
    }

    await loadTechnicians();
}

btnNewTechnician.addEventListener('click', () => {
    technicianName.value = '';
    technicianPhone.value = '';
    technicianEmail.value = '';
    technicianSpecialty.value = '';
    technicianStatus.value = 'Ativo';
    btnSaveTechnician.textContent = 'Salvar';
    delete btnSaveTechnician.dataset.id;
    btnDeleteTechnician.classList.add('d-none');
    modalTitle.textContent = 'Novo Técnico';
    modal.show();
});

techniciansTable.addEventListener('click', async (event) => {
    const editButton = event.target.closest('.btnEdit');
    if (!editButton) {
        return;
    }

    try {
        const technician = await getTechnicianById(editButton.dataset.id);
        technicianName.value = technician.name;
        technicianPhone.value = technician.phone;
        technicianEmail.value = technician.email;
        technicianSpecialty.value = technician.specialty;
        technicianStatus.value = technician.status;
        btnSaveTechnician.textContent = 'Editar';
        btnSaveTechnician.dataset.id = technician.id;
        btnDeleteTechnician.classList.remove('d-none');
        modalTitle.textContent = 'Editar Técnico';
        modal.show();
    } catch (err) {
        console.error('Erro ao carregar técnico: ', err);
        window.showNotify(err.message || 'Não foi possível carregar o técnico.', 'danger');
    }
});

btnSaveTechnician.addEventListener('click', async () => {
    const technician = {
        name: technicianName.value.trim(),
        phone: technicianPhone.value.trim(),
        email: technicianEmail.value.trim(),
        specialty: technicianSpecialty.value.trim(),
        status: technicianStatus.value
    };

    if (!technician.name || !technician.phone || !technician.email || !technician.specialty || !technician.status) {
        window.showNotify('Preencha todos os campos obrigatórios.', 'danger');
        return;
    }

    if (!technicianEmail.checkValidity()) {
        window.showNotify('Informe um e-mail válido.', 'danger');
        return;
    }

    try {
        if (btnSaveTechnician.dataset.id) {
            await editTechnician(btnSaveTechnician.dataset.id, technician);
            window.showNotify('Técnico editado com sucesso!', 'success');
        } else {
            const result = await saveTechnician(technician);
            window.showNotify(result.message || 'Técnico cadastrado com sucesso!', 'success');
        }

        modal.hide();
        await loadTechnicians();
    } catch (err) {
        console.error('Erro ao salvar técnico: ', err);
        window.showNotify(err.message || 'Não foi possível salvar o técnico.', 'danger');
    }
});

btnDeleteTechnician.addEventListener('click', () => {
    const id = btnSaveTechnician.dataset.id;
    window.showConfirm(
        'Excluir Técnico',
        'Tem certeza que deseja apagar este técnico permanentemente?',
        "","Sim, Apagar!",
        async () => {
            try {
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

searchInput.addEventListener('input', filterTechnicians);
filterTechnicianStatus.addEventListener('change', filterTechnicians);

btnClearTechnicianFilters.addEventListener('click', () => {
    searchInput.value = '';
    filterTechnicianStatus.value = '';
    filterTechnicians();
});

technicianSearchForm.addEventListener('submit', (event) => {
    event.preventDefault();
});