import { auth } from "./services/firebase.js";
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { getUserRole, isAdmin } from "./services/roleService.js";

const registerForm = document.getElementById('registerForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const roleInput = document.getElementById('role');
const feedback = document.getElementById('feedback');
const btnLogin = document.getElementById('btnLogin');
let adminUser = null;

onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "../../login.html";
        return;
    }

    try {
        const role = await getUserRole(user);
        if (!isAdmin(role)) {
            window.location.href = "../dashboard.html";
            return;
        }
        adminUser = user;
        document.getElementById("registerContent").classList.remove("d-none");
    } catch (error) {
        console.error("Falha ao verificar o perfil:", error.code || error.message);
        document.getElementById("registerContent").classList.remove("d-none");
        registerForm.classList.add("d-none");
        feedback.textContent = "Não foi possível verificar sua permissão. Tente novamente.";
    }
});

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!adminUser) {
        feedback.textContent = "Somente administradores podem cadastrar usuários.";
        return;
    }

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const role = roleInput.value;

    if (!email || password.length < 6) {
        feedback.textContent = "Informe um e-mail e uma senha com pelo menos 6 caracteres.";
        return;
    }

    const submitButton = registerForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    feedback.textContent = "";

    try {
        const idToken = await adminUser.getIdToken();
        const response = await fetch("https://maintenance-system-repw.onrender.com/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${idToken}`
            },
            body: JSON.stringify({ email, password, role })
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Não foi possível criar o usuário.");
        }

        window.location.href = "../users/users.html";
    } catch (error) {
        console.error("Erro ao cadastrar usuário:", error);
        feedback.textContent = error.message || "Não foi possível cadastrar o usuário.";
        submitButton.disabled = false;
    }
});

btnLogin.addEventListener('click', () => {
    window.location.href = "../users/users.html";
});
