const { firebaseAdminAuth } = require("../firebaseAdmin");

const VALID_ROLES = ["admin", "editor", "viewer"];

function toUser(userRecord) {
    const claims = userRecord.customClaims || {};
    return {
        uid: userRecord.uid,
        email: userRecord.email || null,
        displayName: userRecord.displayName || null,
        role: VALID_ROLES.includes(claims.role) ? claims.role : "viewer",
        disabled: Boolean(userRecord.disabled)
    };
}

async function listUsers() {
    const users = [];
    let pageToken;
    do {
        const result = await firebaseAdminAuth.listUsers(1000, pageToken);
        result.users.forEach(userRecord => users.push(toUser(userRecord)));
        pageToken = result.pageToken;
    } while (pageToken);
    return users;
}

async function createUser(email, password, role) {
    const userRecord = await firebaseAdminAuth.createUser({ email, password });
    await firebaseAdminAuth.setCustomUserClaims(userRecord.uid, {
        ...(userRecord.customClaims || {}),
        role
    });
    return toUser(await firebaseAdminAuth.getUser(userRecord.uid));
}

async function setUserRole(uid, role) {
    const userRecord = await firebaseAdminAuth.getUser(uid);
    await firebaseAdminAuth.setCustomUserClaims(uid, {
        ...(userRecord.customClaims || {}),
        role
    });
    return toUser(await firebaseAdminAuth.getUser(uid));
}

async function setUserDisabled(uid, disabled) {
    await firebaseAdminAuth.updateUser(uid, { disabled });
    return toUser(await firebaseAdminAuth.getUser(uid));
}

module.exports = { VALID_ROLES, listUsers, createUser, setUserRole, setUserDisabled, toUser };
