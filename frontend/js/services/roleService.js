const VALID_ROLES = ["admin", "editor", "viewer", "technician"];

export async function getUserRole(user) {
    const tokenResult = await user.getIdTokenResult();
    const role = tokenResult.claims.role;
    return VALID_ROLES.includes(role) ? role : "viewer";
}

export function getRoleLabel(role) {
    const labels = {
        admin: "Administrador",
        editor: "Editor",
        viewer: "Visualizador",
        technician: "Técnico"
    };
    return labels[role] || labels.viewer;
}

export function applyRoleToPage(role) {
    const currentRole = VALID_ROLES.includes(role) ? role : "Aqui ta puxando errado!!";
    document.body.dataset.userRole = currentRole;
    document.querySelectorAll("[data-role-admin]").forEach(element => {
        element.classList.toggle("d-none", currentRole !== "admin");
    });

    document.querySelectorAll('[data-roles="userEditor"]').forEach(element => {
        const isAllowed = currentRole === "admin" || currentRole === "editor" || currentRole === "viewer";
        element.classList.toggle("d-none", !isAllowed);
    });
}

export function isAdmin(role) {
    return role === "admin";
}