// Importa a instância de autenticação configurada do Firebase.
import { auth } from "./services/firebase.js";
// Importa a função do Firebase Auth para autenticar usuário com e-mail e senha.
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";

// Captura o formulário de login da página.
const loginForm = document.querySelector("#loginForm");
// Captura o campo de entrada de e-mail.
const emailInput = document.querySelector("#email");
// Captura o campo de entrada de senha.
const passwordInput = document.querySelector("#password");


// Envia as credenciais para o Firebase Auth quando o formulário de login é submetido.
loginForm.addEventListener("submit", async (event) => {
  // Impede o recarregamento padrão da página ao enviar o formulário.
  event.preventDefault();

  // Lê o e-mail removendo espaços nas pontas e captura a senha digitada.
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  // Verifica se e-mail ou senha estão vazios e exibe aviso caso faltem.
  if (!email || !password) {
    showNotify("Preencha e-mail e senha.", "warning");
    return;
  }

  try {
    // Autentica o usuário no Firebase com e-mail e senha.
    await signInWithEmailAndPassword(auth, email, password);
    // Marca no `localStorage` que o login foi realizado.
    localStorage.setItem('login', "1")
    // Redireciona o usuário para a tela principal do dashboard.
    window.location.href = "./pages/dashboard.html";
  } catch (err) {
    // Extrai o código de erro retornado pelo Firebase Auth.
    const errorCode = err.code;

    // Trata os principais códigos de erro de autenticação com mensagens amigáveis.
    switch (errorCode) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        // Exibe mensagem genérica para credenciais inválidas.
        showNotify("E-mail ou senha inválidos.", "danger");
        break;

      case "auth/too-many-requests":
        // Avisa sobre bloqueio temporário por excesso de tentativas.
        showNotify("Muitas tentativas. Tente novamente mais tarde.", "danger");
        break;

      case "auth/network-request-failed":
        // Informa falha de conexão com a rede/internet.
        showNotify("Falha de conexão com a internet.", "danger");
        break;

      default:
        // Trata conta desativada separadamente dos demais erros inesperados.
        if(errorCode === "auth/user-disabled") {
            showNotify("Não foi possível validar o login, tente novamente mais tarde ou contate o suporte.", "danger")
            break;
        }
        // Exibe o código de erro disponível ou "desconhecido" para outros casos.
        showNotify("Erro ao fazer login: "+ errorCode ?? "desconhecido", "danger");
        break;
    }

    // Registra o objeto completo do erro no console para depuração.
    console.error("Detalhes do erro de autenticação:", err);
  }
});