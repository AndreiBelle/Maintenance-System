// Importa funções de logout e observação de estado de autenticação do Firebase Auth.
import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
// Importa a instância de autenticação configurada do projeto.
import { auth } from "./services/firebase.js";
// Importa funções auxiliares de perfil: obter role, rótulo legível, aplicar na UI e checar se é admin.
import { getUserRole, getRoleLabel, applyRoleToPage, isAdmin } from "./services/roleService.js";

// URL base da API de gerenciamento de usuários.
const endPoint = "https://maintenance-system-repw.onrender.com";



// Botão de encerrar sessão no menu.
const logoutButton = document.getElementById("logoutButton");
// Elemento que exibe as informações do usuário logado.
const userInfo = document.getElementById("userInfo");
// Corpo (`<tbody>`) da tabela onde os usuários são listados.
const usersTable = document.getElementById("usersTable");
// Contêiner principal da área de usuários (exibido apenas para administradores).
const usersContent = document.getElementById("usersContent");
// Lista de perfis válidos do sistema.
const roles = ["admin", "editor", "viewer", "technician"];

// Lista em memória com os usuários carregados da API.
let users = [];
// Armazena o UID do usuário atualmente logado para evitar auto-alterações indevidas.
let currentUid = null;



// Cria e retorna uma célula de tabela (`<td>`) preenchida com o texto informado.
function createCell(text) {
    // Cria o elemento `<td>`.
    const cell = document.createElement("td");
    // Define o texto da célula de forma segura contra injeção HTML.
    cell.textContent = text;
    // Retorna a célula criada.
    return cell;
}

// Cria e retorna um `<select>` com os perfis disponíveis já posicionado no perfil atual do usuário.
function createRoleSelect(user) {
    // Cria o elemento `<select>`.
    const select = document.createElement("select");
    // Aplica classes do Bootstrap para estilização compacta.
    select.className = "form-select form-select-sm";
    // Armazena o UID do usuário no atributo `data-uid`.
    select.dataset.uid = user.uid;
    // Define rótulo de acessibilidade para leitores de tela.
    select.setAttribute("aria-label", `Perfil de ${user.email || user.uid}`);
    // Cria uma `<option>` para cada perfil da lista `roles`.
    roles.forEach(role => {
        const option = document.createElement("option");
        option.value = role;
        option.textContent = getRoleLabel(role);
        select.appendChild(option);
    });
    // Seleciona o perfil atual do usuário.
    select.value = user.role;
    // Retorna o elemento `<select>` montado.
    return select;
}

// Renderiza todas as linhas da tabela de usuários com base no array `users`.
function renderTable() {
    // Se não houver usuários na lista, exibe aviso informativo e encerra.
    if (users.length === 0) {
        showNotify("Nenhum usuário encontrado.", "info");
        return;
    }
    // Remove linhas antigas da tabela antes de redesenhar.
    usersTable.replaceChildren();
    // Percorre cada usuário para montar sua respectiva linha (`<tr>`).
    users.forEach(user => {
        // Cria a linha da tabela.
        const row = document.createElement("tr");
        // Adiciona colunas de e-mail, nome de exibição e perfil atual.
        row.appendChild(createCell(user.email || "-"));
        row.appendChild(createCell(user.displayName || "-"));
        row.appendChild(createCell(getRoleLabel(user.role)));

        // Cria a coluna com o `<select>` para escolher um novo perfil.
        const selectCell = document.createElement("td");
        selectCell.appendChild(createRoleSelect(user));
        row.appendChild(selectCell);

        // Cria a coluna de status exibindo badge "Inativo" ou "Ativo".
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");
        statusBadge.className = `badge ${user.disabled ? "text-bg-secondary" : "text-bg-success"}`;
        statusBadge.textContent = user.disabled ? "Inativo" : "Ativo";
        statusCell.appendChild(statusBadge);
        row.appendChild(statusCell);

        // Cria a coluna de ações com botões para salvar perfil e ativar/inativar conta.
        const actionCell = document.createElement("td");
        const saveRoleButton = document.createElement("button");
        saveRoleButton.type = "button";
        saveRoleButton.className = "btn btn-sm btn-success";
        saveRoleButton.textContent = "Salvar perfil";
        saveRoleButton.dataset.action = "save";
        saveRoleButton.dataset.uid = user.uid;
        actionCell.appendChild(saveRoleButton);

        // Botão para alternar entre Ativar e Inativar o usuário.
        const statusButton = document.createElement("button");
        statusButton.type = "button";
        statusButton.className = `btn btn-sm ${user.disabled ? "btn-outline-success" : "btn-outline-danger"} ms-1`;
        statusButton.textContent = user.disabled ? "Ativar" : "Inativar";
        statusButton.dataset.action = "toggle-status";
        statusButton.dataset.uid = user.uid;
        // Impede que o administrador inative a própria conta.
        statusButton.disabled = user.uid === currentUid;
        if (statusButton.disabled) {
            statusButton.title = "Você não pode inativar sua própria conta.";
        }
        actionCell.appendChild(statusButton);
        // Adiciona a coluna de ações à linha e a linha à tabela.
        row.appendChild(actionCell);
        usersTable.appendChild(row);
    });
}



// Função genérica para chamadas autenticadas à API usando o token JWT do Firebase.
async function apiRequest(path, options) {
    // Verifica se há usuário autenticado no momento.
    const user = auth.currentUser;
    if (!user) {
        const error = new Error("Sessão inválida. Faça login novamente.");
        error.status = 401;
        throw error;
    }

    // Obtém o ID token atualizado do usuário para enviar no cabeçalho `Authorization`.
    const idToken = await user.getIdToken();

    // Executa a requisição HTTP combinando opções recebidas, cabeçalhos e token Bearer.
    const response = await fetch(`${endPoint}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
            Authorization: `Bearer ${idToken}`
        }
    });

    // Se a resposta indicar erro HTTP, lê a mensagem do JSON (se houver) e lança erro com `status`.
    if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        const error = new Error(result.message || "Não foi possível concluir a solicitação.");
        error.status = response.status;
        throw error;
    }
    // Retorna `null` para respostas 204 (sem conteúdo) ou o JSON parseado nos demais casos.
    return response.status === 204 ? null : response.json();
}

// Busca a lista de usuários na API e renderiza a tabela.
async function loadUsers() {
    // Informa ao usuário que o carregamento está em andamento.
    showNotify("Carregando usuários...", "info");
    try {
        // Busca os usuários no endpoint `/users` e salva em `users`.
        users = await apiRequest("/users", {});
        // Atualiza a tabela na tela.
        renderTable();
    } catch (error) {
        // Se o token/sessão for inválido (401), encerra sessão e redireciona para o login.
        if (error.status === 401) {
            await signOut(auth);
            window.location.href = "../../login.html";
            return;
        }
        // Registra o erro e exibe notificações de falha.
        console.error("Erro ao listar usuários:", error);
        showNotify("Não foi possível carregar os usuários.", "danger");
        showNotify(error.message, "danger");
    }
}

// Alterna o status (`disabled`) de um usuário entre ativo e inativo na API.
async function toggleUserStatus(uid, button) {
    // Localiza o usuário correspondente pelo UID.
    const user = users.find(item => item.uid === uid);
    // Bloqueia se o usuário não existir ou se tentar alterar a própria conta.
    if (!user || uid === currentUid) {
        return;
    }

    // Desabilita o botão temporariamente para evitar cliques duplicados durante a requisição.
    button.disabled = true;
    try {
        // Envia o novo estado `disabled` via PATCH para `/users/:uid/status`.
        const updated = await apiRequest(`/users/${encodeURIComponent(uid)}/status`, {
            method: "PATCH",
            body: JSON.stringify({ disabled: !user.disabled })
        });
        // Atualiza o usuário alterado dentro do array `users`.
        users = users.map(item => item.uid === uid ? updated : item);
        // Re-renderiza a tabela e exibe notificação de sucesso.
        renderTable();
        showNotify(`Usuário ${updated.disabled ? "inativado" : "ativado"} com sucesso.`, "success");
    } catch (error) {
        // Em caso de 401, encerra sessão e redireciona para o login.
        if (error.status === 401) {
            await signOut(auth);
            window.location.href = "../../login.html";
            return;
        }
        // Exibe o erro e reativa o botão.
        showNotify(error.message, "danger");
        button.disabled = false;
    }
}



// Observa mudanças na autenticação do usuário ao carregar/atualizar a página.
onAuthStateChanged(auth, async (user) => {
    // Se não houver usuário logado, redireciona para `login.html`.
    if (!user) {
        window.location.href = "../../login.html";
        return;
    }
    // Exibe saudação com o e-mail e guarda o UID do usuário atual.
    userInfo.textContent = `Bem vindo! ${user.email}`;
    currentUid = user.uid;

    try {
        // Busca o perfil do usuário e aplica permissões gerais da página.
        const role = await getUserRole(user);
        applyRoleToPage(role);
        // Bloqueia o acesso ao painel de usuários se o perfil não for `admin`.
        if (!isAdmin(role)) {
            showNotify("Acesso restrito a administradores.", "warning")
            return;
        }
        // Exibe o conteúdo da tela e carrega os usuários.
        usersContent.classList.remove("d-none");
        await loadUsers();
    } catch (error) {
        // Em caso de erro ao verificar permissões, exibe o conteúdo e notifica o erro.
        console.error("Falha ao carregar permissões de usuários:", error);
        usersContent.classList.remove("d-none");
        showNotify(pageAlert, error.message || "Não foi possível verificar as permissões.", "danger");
    }
});

// Realiza logout do Firebase Auth ao clicar no botão sair.
logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);
        window.location.href = "../../login.html";
    } catch (error) {
        console.error("Falha ao sair:", error.code || error.message);
        showNotify("Não foi possível encerrar a sessão. Tente novamente.", "danger");
    }
});

// Delega cliques na tabela para os botões de alterar status ou salvar novo perfil.
usersTable.addEventListener("click", async (event) => {
    // Verifica se o clique ocorreu em um botão com `data-action`.
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }
    // Recupera o UID do usuário associado ao botão.
    const uid = button.dataset.uid;
    // Se a ação for alterar status, delega para `toggleUserStatus`.
    if (button.dataset.action === "toggle-status") {
        await toggleUserStatus(uid, button);
        return;
    }

    // Localiza a linha e o `<select>` para obter o perfil escolhido.
    const row = button.closest("tr");
    const role = row.querySelector("select").value;
    const user = users.find(item => item.uid === uid);

    // Evita requisição se o perfil escolhido já for o atual.
    if (user && user.role === role) {
        showNotify("O perfil selecionado já é o perfil atual.", "info");
        return;
    }
    // Impede que o administrador remova o próprio perfil `admin`.
    if (uid === currentUid && role !== "admin") {
        showNotify("Você não pode remover seu próprio perfil de administrador.", "warning");
        renderTable();
        return;
    }

    // Desabilita o botão durante a atualização do perfil.
    button.disabled = true;
    try {
        // Envia o novo perfil via PUT para `/users/:uid/role`.
        const updated = await apiRequest(`/users/${encodeURIComponent(uid)}/role`, {
            method: "PUT",
            body: JSON.stringify({ role })
        });
        // Atualiza o usuário na lista local e re-renderiza a tabela.
        users = users.map(item => item.uid === uid ? updated : item);
        renderTable();
        showNotify(`Perfil de ${updated.email || "usuário"} atualizado para ${getRoleLabel(updated.role)}. O usuário deve entrar novamente para aplicar.`, "success");
    } catch (error) {
        // Em caso de 401, encerra sessão e redireciona para o login.
        if (error.status === 401) {
            await signOut(auth);
            window.location.href = "../../login.html";
            return;
        }
        // Exibe mensagem de erro e reabilita o botão.
        showNotify(error.message, "danger");
        button.disabled = false;
    }
});