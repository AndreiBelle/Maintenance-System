require("dotenv").config({ path: require("path").resolve(__dirname, "..", ".env") });

const { firebaseAdminAuth } = require("../src/firebaseAdmin");

async function main() {
    const email = process.env.INITIAL_ADMIN_EMAIL;
    const password = process.env.INITIAL_ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error("Defina INITIAL_ADMIN_EMAIL e INITIAL_ADMIN_PASSWORD no arquivo backend/.env.");
    }

    let userRecord;
    try {
        userRecord = await firebaseAdminAuth.getUserByEmail(email);
        console.log(`Conta existente localizada para ${email}; atribuindo perfil admin.`);
    } catch (error) {
        if (error.code !== "auth/user-not-found") {
            throw error;
        }
        userRecord = await firebaseAdminAuth.createUser({ email, password });
        console.log(`Conta inicial criada para ${email}.`);
    }

    await firebaseAdminAuth.setCustomUserClaims(userRecord.uid, {
        ...(userRecord.customClaims || {}),
        role: "admin"
    });
    console.log(`Perfil admin definido para ${email}. Entre novamente para aplicar o perfil.`);
}

main().catch(error => {
    console.error("Falha ao provisionar o administrador inicial:", error.code || error.message);
    process.exitCode = 1;
});
