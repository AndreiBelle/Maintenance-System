// Importa a instância de autenticação configurada do Firebase.
import { auth } from "./services/firebase.js";
// Importa a função que observa quando o estado de login do usuário muda.
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
// Importa funções para consultar o perfil do usuário e verificar se ele é administrador.
import { getUserRole, isAdmin } from "./services/roleService.js";

// Captura o formulário de cadastro de usuário.
const registerForm = document.getElementById('registerForm');
// Captura o campo de e-mail do novo usuário.
const emailInput = document.getElementById('email');
// Captura o campo de senha do novo usuário.
const passwordInput = document.getElementById('password');
// Captura o campo de seleção de perfil (`role`).
const roleInput = document.getElementById('role');
// Captura o elemento onde mensagens de erro ou aviso são exibidas.
const feedback = document.getElementById('feedback');
// Captura o botão de voltar/navegar para a lista de usuários.
const btnLogin = document.getElementById('btnLogin');
// Guarda o usuário administrador autenticado para usar na requisição de cadastro.
let adminUser = null;



// Verifica a sessão e a permissão de administrador assim que a página carrega ou muda o login.
onAuthStateChanged(auth, async (user) => {
    // Se não houver usuário logado, redireciona para a tela de login.
    if (!user) {
        window.location.href = "../../login.html";
        return;
    }

    try {
        // Busca o perfil (`role`) do usuário autenticado.
        const role = await getUserRole(user);
        // Se não for administrador, redireciona para o dashboard.
        if (!isAdmin(role)) {
            window.location.href = "../dashboard.html";
            return;
        }
        // Salva a referência do administrador logado e exibe o conteúdo da página.
        adminUser = user;
        document.getElementById("registerContent").classList.remove("d-none");
    } catch (error) {
        // Em caso de falha ao checar a permissão, exibe o contêiner, esconde o formulário e mostra aviso.
        console.error("Falha ao verificar o perfil:", error.code || error.message);
        document.getElementById("registerContent").classList.remove("d-none");
        registerForm.classList.add("d-none");
        feedback.textContent = "Não foi possível verificar sua permissão. Tente novamente.";
    }
});


// Envia os dados do novo usuário para a API ao submeter o formulário.
registerForm.addEventListener('submit', async (event) => {
    // Impede o recarregamento padrão da página ao enviar o formulário.
    event.preventDefault();
    // Garante que existe um administrador autenticado antes de prosseguir.
    if (!adminUser) {
        feedback.textContent = "Somente administradores podem cadastrar usuários.";
        return;
    }

    // Lê e padroniza os valores digitados nos campos do formulário.
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const role = roleInput.value;

    // Valida se o e-mail foi informado e se a senha tem ao menos 6 caracteres.
    if (!email || password.length < 6) {
        feedback.textContent = "Informe um e-mail e uma senha com pelo menos 6 caracteres.";
        return;
    }

    // Desabilita o botão de envio e limpa mensagens anteriores enquanto envia a requisição.
    const submitButton = registerForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    feedback.textContent = "";

    try {
        // Obtém o token JWT atualizado do administrador para autenticar na API.
        const idToken = await adminUser.getIdToken();
        // Faz a requisição POST para cadastrar o novo usuário no backend.
        const response = await fetch("https://maintenance-system-repw.onrender.com/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${idToken}`
            },
            body: JSON.stringify({ email, password, role })
        });
        // Converte a resposta JSON do servidor.
        const result = await response.json();

        // Se a API retornar erro, lança uma exceção com a mensagem recebida ou padrão.
        if (!response.ok) {
            throw new Error(result.message || "Não foi possível criar o usuário.");
        }

        // Redireciona de volta para a tela de gerenciamento de usuários após o sucesso.
        window.location.href = "../users/users.html";
    } catch (error) {
        // Exibe o erro no console, mostra na tela e reabilita o botão de envio.
        console.error("Erro ao cadastrar usuário:", error);
        feedback.textContent = error.message || "Não foi possível cadastrar o usuário.";
        submitButton.disabled = false;
    }
});

// Redireciona para a página de usuários ao clicar no botão.
btnLogin.addEventListener('click', () => {
    window.location.href = "../users/users.html";
});