import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { auth } from "./services/firebase.js";
import { getUserRole, getRoleLabel, applyRoleToPage, isAdmin } from "./services/roleService.js";

const endPoint = "https://maintenance-system-repw.onrender.com";
const logoutButton = document.getElementById("logoutButton");
const userInfo = document.getElementById("userInfo");
const usersTable = document.getElementById("usersTable");
const usersContent = document.getElementById("usersContent");
const roles = ["admin", "editor", "viewer"];

let users = [];
let currentUid = null;

async function apiRequest(path, options) {
    const user = auth.currentUser;
    if (!user) {
        const error = new Error("Sessão inválida. Faça login novamente.");
        error.status = 401;
        throw error;
    }

    const idToken = await user.getIdToken();

    const response = await fetch(`${endPoint}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
            Authorization: `Bearer ${idToken}`
        }
    });

    if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        const error = new Error(result.message || "Não foi possível concluir a solicitação.");
        error.status = response.status;
        throw error;
    }
    return response.status === 204 ? null : response.json();
}

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "../../login.html";
        return;
    }
    userInfo.textContent = `Bem vindo! ${user.email}`;
    currentUid = user.uid;

    try {
        const role = await getUserRole(user);
        applyRoleToPage(role);
        if (!isAdmin(role)) {
            showNotify("Acesso restrito a administradores.", "warning")
            return;
        }
        usersContent.classList.remove("d-none");
        await loadUsers();
    } catch (error) {
        console.error("Falha ao carregar permissões de usuários:", error);
        usersContent.classList.remove("d-none");
        showNotify(pageAlert, error.message || "Não foi possível verificar as permissões.", "danger");
    }
});

logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);
        window.location.href = "../../login.html";
    } catch (error) {
        console.error("Falha ao sair:", error.code || error.message);
        showNotify("Não foi possível encerrar a sessão. Tente novamente.", "danger");
    }
});

function createCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
}

function createRoleSelect(user) {
    const select = document.createElement("select");
    select.className = "form-select form-select-sm";
    select.dataset.uid = user.uid;
    select.setAttribute("aria-label", `Perfil de ${user.email || user.uid}`);
    roles.forEach(role => {
        const option = document.createElement("option");
        option.value = role;
        option.textContent = getRoleLabel(role);
        select.appendChild(option);
    });
    select.value = user.role;
    return select;
}

function renderTable() {
    if (users.length === 0) {
        showNotify("Nenhum usuário encontrado.", "info");
        return;
    }
    usersTable.replaceChildren();
    users.forEach(user => {
        const row = document.createElement("tr");
        row.appendChild(createCell(user.email || "-"));
        row.appendChild(createCell(user.displayName || "-"));
        row.appendChild(createCell(getRoleLabel(user.role)));

        const selectCell = document.createElement("td");
        selectCell.appendChild(createRoleSelect(user));
        row.appendChild(selectCell);

        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");
        statusBadge.className = `badge ${user.disabled ? "text-bg-secondary" : "text-bg-success"}`;
        statusBadge.textContent = user.disabled ? "Inativo" : "Ativo";
        statusCell.appendChild(statusBadge);
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const saveRoleButton = document.createElement("button");
        saveRoleButton.type = "button";
        saveRoleButton.className = "btn btn-sm btn-success";
        saveRoleButton.textContent = "Salvar perfil";
        saveRoleButton.dataset.action = "save";
        saveRoleButton.dataset.uid = user.uid;
        actionCell.appendChild(saveRoleButton);

        const statusButton = document.createElement("button");
        statusButton.type = "button";
        statusButton.className = `btn btn-sm ${user.disabled ? "btn-outline-success" : "btn-outline-danger"} ms-1`;
        statusButton.textContent = user.disabled ? "Ativar" : "Inativar";
        statusButton.dataset.action = "toggle-status";
        statusButton.dataset.uid = user.uid;
        statusButton.disabled = user.uid === currentUid;
        if (statusButton.disabled) {
            statusButton.title = "Você não pode inativar sua própria conta.";
        }
        actionCell.appendChild(statusButton);
        row.appendChild(actionCell);
        usersTable.appendChild(row);
    });
}

async function loadUsers() {
    showNotify("Carregando usuários...", "info");
    try {
        users = await apiRequest("/users", {});
        renderTable();
    } catch (error) {
        if (error.status === 401) {
            await signOut(auth);
            window.location.href = "../../login.html";
            return;
        }
        console.error("Erro ao listar usuários:", error);
        showNotify("Não foi possível carregar os usuários.", "danger");
        showNotify(error.message, "danger");
    }
}

usersTable.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }
    const uid = button.dataset.uid;
    if (button.dataset.action === "toggle-status") {
        await toggleUserStatus(uid, button);
        return;
    }

    const row = button.closest("tr");
    const role = row.querySelector("select").value;
    const user = users.find(item => item.uid === uid);

    if (user && user.role === role) {
        showNotify("O perfil selecionado já é o perfil atual.", "info");
        return;
    }
    if (uid === currentUid && role !== "admin") {
        showNotify("Você não pode remover seu próprio perfil de administrador.", "warning");
        renderTable();
        return;
    }

    button.disabled = true;
    try {
        const updated = await apiRequest(`/users/${encodeURIComponent(uid)}/role`, {
            method: "PUT",
            body: JSON.stringify({ role })
        });
        users = users.map(item => item.uid === uid ? updated : item);
        renderTable();
        showNotify(`Perfil de ${updated.email || "usuário"} atualizado para ${getRoleLabel(updated.role)}. O usuário deve entrar novamente para aplicar.`, "success");
    } catch (error) {
        if (error.status === 401) {
            await signOut(auth);
            window.location.href = "../../login.html";
            return;
        }
        showNotify(error.message, "danger");
        button.disabled = false;
    }
});

async function toggleUserStatus(uid, button) {
    const user = users.find(item => item.uid === uid);
    if (!user || uid === currentUid) {
        return;
    }

    button.disabled = true;
    try {
        const updated = await apiRequest(`/users/${encodeURIComponent(uid)}/status`, {
            method: "PATCH",
            body: JSON.stringify({ disabled: !user.disabled })
        });
        users = users.map(item => item.uid === uid ? updated : item);
        renderTable();
        showNotify(`Usuário ${updated.disabled ? "inativado" : "ativado"} com sucesso.`, "success");
    } catch (error) {
        if (error.status === 401) {
            await signOut(auth);
            window.location.href = "../../login.html";
            return;
        }
        showNotify(error.message, "danger");
        button.disabled = false;
    }
}
