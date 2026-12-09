// Importa funções de logout e observação de estado de autenticação do Firebase Auth.
import { signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
// Importa a instância de autenticação configurada do projeto.
import { auth } from "./services/firebase.js";
// Importa a função que valida o token e os dados do usuário autenticado.
import { verifyTokenAndUser } from "./services/authService.js";
// Importa funções para obter o perfil do usuário e aplicar permissões visuais na página.
import { getUserRole, applyRoleToPage } from "./services/roleService.js";

// URL da API de equipamentos usada para alimentar o dashboard.
const endPoint = 'https://maintenance-system-repw.onrender.com/equipments';



// Elementos que exibem os totais numéricos dos cartões de indicadores do dashboard.
const activeTotal = document.querySelector("#activesTotal");
const preventiveTotal = document.querySelector("#preventiveTotal");
const corretiveTotal = document.querySelector("#corretiveTotal");
const inactiveTotal = document.querySelector('#inactiveTotal');

// Campo de busca, botão de sair, saudação do usuário e corpo da tabela de equipamentos.
const searchInput = document.getElementById("searchInput");
const logoutButton = document.querySelector("#logoutButton");
const userInfo = document.querySelector("#userInfo");
const equipamentsTable = document.querySelector("#equipmentsTable");

// Armazena todos os equipamentos carregados da API para permitir busca local na tabela.
let allEquipments = [];



// Atualiza os quatro contadores de resumo do dashboard com base na lista de equipamentos.
function dashboardRefresh(data) {
    // Conta equipamentos cujo status não é "Inativo".
    activeTotal.textContent = data.filter(eq => eq.status !== "Inativo").length;
    // Conta equipamentos com status "Inativo".
    inactiveTotal.textContent = data.filter(eq => eq.status === "Inativo").length;
    // Conta equipamentos em manutenção "Preventiva".
    preventiveTotal.textContent = data.filter(eq => eq.status === "Preventiva").length;
    // Conta equipamentos em manutenção "Corretiva".
    corretiveTotal.textContent = data.filter(eq => eq.status === "Corretiva").length;
}

// Renderiza as linhas da tabela de equipamentos (equipamento, local e status).
function equipamentsTableRender(data) {
    // Limpa o conteúdo anterior da tabela.
    equipamentsTable.innerHTML = "";

    // Se a lista estiver vazia, exibe uma linha centralizada de aviso e encerra.
    if (data.length === 0) {
        equipamentsTable.innerHTML = `<tr><td colspan="3" style="text-align: center;">Nenhum equipamento encontrado.</td></tr>`;
        return;
    }

    // Cria uma linha (`<tr>`) para cada equipamento da lista.
    data.forEach(equipment => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${equipment.name}</td>
            <td>${equipment.local?.nameLocation || "Não informado"}</td>
            <td>${equipment.status}</td>
        `;
        equipamentsTable.appendChild(row);
    });
}



// Busca os equipamentos na API, atualiza o estado e preenche os indicadores e a tabela.
async function loadAndInitializeData() {
    try {
        // Obtém o token válido do usuário autenticado.
        const idToken = await verifyTokenAndUser();
        
        // Faz a requisição GET para buscar os equipamentos.
        const response = await fetch(endPoint, {
            headers: {
                Authorization: `Bearer ${idToken}`
            }
        });

        // Redireciona para o login caso a requisição retorne 401 (não autorizado).
        if (response.status === 401) {
            window.location.href = "./login.html";
            return;
        }

        // Lança erro se a resposta HTTP não for bem-sucedida.
        if (!response.ok) {
            throw new Error("Falha ao carregar equipamentos");
        }

        // Salva os dados na lista global e atualiza indicadores e tabela.
        allEquipments = await response.json();

        dashboardRefresh(allEquipments);
        equipamentsTableRender(allEquipments);

    } catch (err) {
        // Registra o erro interno no console.
        console.error("Ocorreu um erro interno: ", err);
    }
}



// Monitora o estado de autenticação ao carregar a página e inicia os dados do dashboard.
onAuthStateChanged(auth, async (user) => {
    // Se não houver usuário logado, redireciona para a tela de login.
    if (!user) {
        window.location.href = '../login.html';
        return;
    }

    // Exibe saudação com o e-mail do usuário e aplica permissões na página.
    userInfo.textContent = `Bem vindo! ${user.email}`;
    applyRoleToPage(await getUserRole(user));
    // Carrega equipamentos e atualiza indicadores/tabela.
    await loadAndInitializeData();
    // Se acabou de fazer login (marcado no localStorage), exibe notificação e limpa a flag.
    if(localStorage.getItem("login")) {
        showNotify("Login realizado com sucesso!", "succsess");
        localStorage.removeItem("login");
    }
});

// Encerra a sessão no Firebase Auth e redireciona para o login ao clicar em sair.
logoutButton.addEventListener('click', async () => {
    try {
        await signOut(auth);
        window.location.href = "../login.html";
    } catch (err) {
        console.error("falha ao sair: ", err);
    }
});

// Filtra a tabela de equipamentos em tempo real conforme o texto digitado na busca.
searchInput.addEventListener("input", () => {
    const term = searchInput.value.toLowerCase();

    const result = allEquipments.filter(equipment => 
        equipment.name.toLowerCase().includes(term)
    );
    
    equipamentsTableRender(result);
});