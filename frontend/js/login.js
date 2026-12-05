import { auth } from "./services/firebase.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";


const loginForm = document.querySelector("#loginForm");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;


  if (!email || !password) {
    showNotify("Preencha e-mail e senha.", "warning");
    return;
  }

  try {

    await signInWithEmailAndPassword(auth, email, password);
    localStorage.setItem('login', "1")
    
    window.location.href = "./pages/dashboard.html";
  } catch (err) {

    const errorCode = err.code;


    switch (errorCode) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":

        showNotify("E-mail ou senha inválidos.", "danger");
        break;

      case "auth/too-many-requests":
        showNotify("Muitas tentativas. Tente novamente mais tarde.", "danger");
        break;

      case "auth/network-request-failed":
        showNotify("Falha de conexão com a internet.", "danger");
        break;

      default:
        if(errorCode === "auth/user-disabled") {
            showNotify("Não foi possível validar o login, tente novamente mais tarde ou contate o suporte.", "danger")
            break;
        }
        showNotify("Erro ao fazer login: "+ errorCode ?? "desconhecido", "danger");
        break;
    }


    console.error("Detalhes do erro de autenticação:", err);
  }
});