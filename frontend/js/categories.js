// Importa funções de logout e monitoramento de autenticação do Firebase Auth.
import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
// Importa a instância de autenticação configurada do projeto.
import { auth } from './services/firebase.js';
// Importa a função que valida o token e os dados do usuário autenticado.
import { verifyTokenAndUser } from './services/authService.js';
// Importa funções para obter o perfil do usuário e aplicar permissões visuais na página.
import { getUserRole, applyRoleToPage } from './services/roleService.js';

// URL da API para gerenciar categorias de equipamentos.
const endPoint = 'https://maintenance-system-repw.onrender.com/categories';



// Referência ao elemento HTML do modal de categoria, instância do Bootstrap Modal e título.
const categoryModalElement = document.getElementById("categoryModal");
const categoryModal = new bootstrap.Modal(categoryModalElement);
const categoryModalTitle = document.getElementById("categoryModalTitle");

// Botões de criação, salvamento/edição, exclusão e encerramento de sessão.
const btnNewCategory = document.getElementById("btnNewCategory");
const btnSaveCategory = document.getElementById("btnSaveCategory");
const btnDeleteCategory = document.getElementById("btnDeleteCategory");
const logoutButton = document.getElementById("logoutButton");

// Tabela de categorias, contador total, campo de busca, saudação e controles de filtro.
const categoriesTable = document.getElementById("categoriesTable");
const categoriesTotal = document.getElementById("categoriesTotal");
const searchInput = document.getElementById("searchInput");
const userInfo = document.getElementById("userInfo");
const btnClearCategoryFilters = document.getElementById("btnClearCategoryFilters");
const categorySearchForm = document.getElementById("categorySearchForm");

// Campos do formulário de categoria dentro do modal.
const categoryName = document.getElementById("categoryName");
const categoryDescription = document.getElementById("categoryDescription");
const categoryPeriodicity = document.getElementById("categoryPeriodicity");

// Armazena todas as categorias carregadas da API para permitir filtro local.
let allCategories = [];



// Atualiza o contador total de categorias exibido na tela.
function dashboardRefresh(categoriesList) {
    // Define o texto com a quantidade de categorias recebidas.
    categoriesTotal.textContent = categoriesList.length;
    // Registra no console que o cadastro de categorias foi atualizado.
    console.log("Cadastro de categorias atualizado!");
}

// Renderiza as linhas da tabela de categorias e atualiza o total exibido.
function categoriesTableRender(categoriesList) {
    // Limpa o conteúdo anterior da tabela.
    categoriesTable.innerHTML = "";

    // Se houver categorias na lista, cria uma linha (`<tr>`) para cada item.
    if (categoriesList.length > 0) {
        categoriesList.forEach(category => {
            // Cria o elemento de linha da tabela.
            const row = document.createElement("tr");

            // Preenche nome, descrição, periodicidade em dias e botão Editar.
            row.innerHTML = `<td>${category.name}</td>
                <td>${category.description}</td>
                <td>${category.preventivePeriodicity} dias</td>
                <td><button class="btn btn-info btnEdit" data-role-write data-id="${category.id}">Editar</button></td>`;
            // Adiciona a linha ao corpo da tabela.
            categoriesTable.appendChild(row);
        });
    } else {
        // Exibe mensagem centralizada caso nenhuma categoria seja encontrada.
        categoriesTable.innerHTML = `<tr><td colspan="4" style="text-align: center;">Nenhuma categoria encontrada.</td></tr>`;
    }

    // Atualiza o contador com o total geral de categorias carregadas.
    dashboardRefresh(allCategories);
}

// Filtra as categorias em memória por nome ou descrição conforme o texto digitado.
function filterCategories() {
    // Captura o termo de busca em letras minúsculas.
    const term = searchInput.value.toLowerCase();

    // Filtra `allCategories` verificando correspondência no nome ou na descrição.
    const result = allCategories.filter(category =>
        category.name.toLowerCase().includes(term)
        || category.description.toLowerCase().includes(term)
    );

    // Re-renderiza a tabela apenas com as categorias filtradas.
    categoriesTableRender(result);
}



// Busca todas as categorias na API, salva em `allCategories` e atualiza tabela e contador.
async function loadCategories() {
    try {
        // Obtém o token válido do usuário autenticado.
        const idToken = await verifyTokenAndUser();
        // Faz requisição GET para listar categorias.
        const response = await fetch(endPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        // Redireciona para o login caso a resposta seja 401 (não autorizado).
        if (response.status === 401) {
            window.location.href = '../../login.html';
            return;
        }

        // Lança erro se a requisição não for bem-sucedida.
        if (!response.ok) {
            throw new Error("Falha ao carregar categorias.");
        }

        // Converte o JSON recebido, atualiza o estado e redesenha a interface.
        allCategories = await response.json();
        categoriesTableRender(allCategories);
        dashboardRefresh(allCategories);
    } catch (err) {
        // Registra o erro e exibe notificação na tela.
        console.error("Erro ao carregar categorias: ", err);
        showNotify(err.message || "Não foi possível carregar as categorias.", "danger");
    }
}

// Envia uma nova categoria para cadastro na API via POST.
async function saveCategory(category) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia os dados da categoria em JSON.
    const response = await fetch(endPoint, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(category)
    });
    // Lê a resposta JSON do servidor.
    const result = await response.json();

    // Se falhar, lança exceção com a mensagem do servidor ou padrão.
    if (!response.ok) {
        throw new Error(result.message || "Erro ao cadastrar a categoria.");
    }

    // Retorna o resultado do cadastro.
    return result;
}

// Atualiza uma categoria existente na API via PUT.
async function editCategory(id, category) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia os dados atualizados para o endpoint da categoria.
    const response = await fetch(`${endPoint}/${id}`, {
        method: 'PUT',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(category)
    });

    // Se falhar, lê a mensagem de erro e lança exceção.
    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Erro ao editar a categoria.");
    }
}

// Exclui uma categoria pelo `id` via DELETE e recarrega a lista.
async function deleteCategory(id) {
    // Obtém o token de autenticação.
    const idToken = await verifyTokenAndUser();
    // Envia a requisição DELETE para `${endPoint}/${id}`.
    const response = await fetch(`${endPoint}/${id}`, {
        method: 'DELETE',
        headers: {
            Authorization: `Bearer ${idToken}`
        }
    });

    // Se falhar, lê a mensagem de erro e lança exceção.
    if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Erro ao excluir a categoria.");
    }

    // Recarrega as categorias após a exclusão.
    await loadCategories();
}


// Monitora o estado de autenticação e carrega as categorias ao iniciar a página.
onAuthStateChanged(auth, async (user) => {
    // Se não houver usuário autenticado, redireciona para a tela de login.
    if (!user) {
        window.location.href = '../../login.html';
        return;
    }

    // Exibe saudação com o e-mail do usuário e aplica permissões conforme o perfil.
    userInfo.textContent = `Bem vindo! ${user.email}`;
    
    applyRoleToPage(await getUserRole(user));
    // Busca as categorias na API.
    await loadCategories();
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

// Limpa os campos e abre o modal para cadastrar uma nova categoria.
btnNewCategory.addEventListener("click", () => {
    // Remove ID de edição anterior, configura botão salvar e oculta botão excluir.
    delete btnSaveCategory.dataset.id;
    btnSaveCategory.textContent = "Salvar";
    btnDeleteCategory.classList.add("d-none");
    categoryModalTitle.textContent = "Nova Categoria";
    // Limpa os campos do formulário.
    categoryName.value = "";
    categoryDescription.value = "";
    categoryPeriodicity.value = "";
    // Exibe o modal.
    categoryModal.show();
});

// Delega cliques na tabela para abrir o modal de edição ao clicar em "Editar".
categoriesTable.addEventListener("click", (event) => {
    if (event.target.classList.contains("btnEdit")) {
        // Localiza a categoria clicada a partir do `id` no array `allCategories`.
        const categoryId = Number(event.target.dataset.id);
        const category = allCategories.find(item => item.id === categoryId);

        // Exibe aviso caso a categoria não seja encontrada na lista em memória.
        if (!category) {
            showNotify("Categoria não encontrada.", "danger");
            return;
        }

        // Preenche os campos do modal com os dados da categoria selecionada.
        categoryName.value = category.name;
        categoryDescription.value = category.description;
        categoryPeriodicity.value = category.preventivePeriodicity;
        btnSaveCategory.textContent = "Editar";
        btnSaveCategory.dataset.id = category.id;
        btnDeleteCategory.classList.remove("d-none");
        categoryModalTitle.textContent = "Editar Categoria";
        categoryModal.show();
    }
});

// Valida os campos e envia a criação ou edição ao clicar em "Salvar" ou "Editar" no modal.
categoryModalElement.addEventListener("click", async (event) => {
    // Identifica o botão clicado dentro do modal.
    const btnTarget = event.target.closest("button");

    // Ignora cliques que não sejam nos botões de "Editar" ou "Salvar".
    if (!btnTarget || (!btnTarget.textContent.includes("Editar") && !btnTarget.textContent.includes("Salvar"))) {
        return;
    }

    // Evita envio padrão/recarregamento da página.
    event.preventDefault();

    // Monta o objeto da categoria removendo espaços extras nas bordas.
    const category = {
        name: categoryName.value.trim(),
        description: categoryDescription.value.trim(),
        preventivePeriodicity: categoryPeriodicity.value.trim()
    };

    // Verifica se todos os campos obrigatórios foram preenchidos.
    if (!category.name || !category.description || !category.preventivePeriodicity) {
        showNotify("Preencha todos os campos obrigatórios.", "danger");
        return;
    }

    // Garante que a periodicidade seja um número inteiro seguro maior que zero.
    if (!Number.isSafeInteger(Number(category.preventivePeriodicity)) || Number(category.preventivePeriodicity) < 1) {
        showNotify("Informe a periodicidade em dias usando um número inteiro maior que zero.", "danger");
        return;
    }

    // Se o botão for "Editar", atualiza a categoria existente.
    if (btnTarget.textContent.includes("Editar")) {
        try {
            await editCategory(btnSaveCategory.dataset.id, category);
            showNotify("Categoria editada com sucesso!", "success");
            categoryModal.hide();
            await loadCategories();
        } catch (err) {
            console.error("Erro ao editar categoria: ", err);
            showNotify(err.message || "Não foi possível editar a categoria.", "danger");
        }
    }

    // Se o botão for "Salvar", cadastra uma nova categoria.
    if (btnTarget.textContent.includes("Salvar")) {
        try {
            const result = await saveCategory(category);
            showNotify(result.message || "Categoria cadastrada com sucesso!", "success");
            categoryModal.hide();
            await loadCategories();
        } catch (err) {
            console.error("Erro ao cadastrar categoria: ", err);
            showNotify(err.message || "Não foi possível cadastrar a categoria.", "danger");
        }
    }
});

// Solicita confirmação e exclui a categoria ao clicar no botão excluir.
btnDeleteCategory.addEventListener("click", () => {
    const categoryId = btnSaveCategory.dataset.id;
    showConfirm(
        "Excluir Categoria",
        "Tem certeza que deseja apagar esta categoria?",
        "","Sim, Apagar!",
        async () => {
            try {
                await deleteCategory(categoryId);
                categoryModal.hide();
                showNotify("Categoria apagada com sucesso!", "success");
            } catch (err) {
                console.error("Erro ao excluir categoria: ", err);
                showNotify(err.message || "Não foi possível excluir a categoria.", "danger");
            }
        }
    );
});

// Dispara o filtro conforme o usuário digita no campo de busca.
searchInput.addEventListener("input", filterCategories);

// Limpa o campo de busca e reexibe a lista filtrada/completa.
btnClearCategoryFilters.addEventListener("click", () => {
    searchInput.value = "";
    filterCategories();
});

// Impede o envio padrão do formulário de pesquisa.
categorySearchForm.addEventListener("submit", (event) => {
    event.preventDefault();
});