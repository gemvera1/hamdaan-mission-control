export function authError(error, mode) {
  return ({
    "auth/popup-blocked":"Allow pop-ups for Mission Control, then try again.",
    "auth/popup-closed-by-user":"The Google window closed. You can try again.",
    "auth/unauthorized-domain":"This address needs to be authorized in Firebase.",
    "auth/operation-not-allowed":"This sign-in method needs to be enabled in Firebase.",
    "auth/network-request-failed":"Check your internet connection and try again.",
    "auth/operation-not-supported-in-this-environment":"Open Mission Control in Safari or Chrome to sign in.",
    "auth/invalid-email":"Enter a valid email address.",
    "auth/invalid-credential":"The email or password didn’t match. Try again or reset your password.",
    "auth/user-not-found":"The email or password didn’t match. Try again or reset your password.",
    "auth/wrong-password":"The email or password didn’t match. Try again or reset your password.",
    "auth/email-already-in-use":"That email already has an account. Choose Sign in or reset your password.",
    "auth/weak-password":"Choose a stronger password with at least six characters.",
    "auth/password-does-not-meet-requirements":"Use a longer password with a mix of letters, numbers, and symbols.",
    "auth/too-many-requests":"Too many attempts. Wait a little and try again.",
    "auth/account-exists-with-different-credential":"This email already uses another sign-in method. Try signing in with your email and password."
  })[error?.code] || (mode === "google"
    ? "Google sign-in couldn’t finish. Try again in Safari or Chrome."
    : "We couldn’t finish that request. Check your connection and try again.");
}

export function connectAccount(auth, api, onSession, beforeSignOut = async () => {}) {
  const get = id => document.getElementById(id);
  const login = get("login");
  const title = get("login-title");
  const description = get("login-description");
  const submit = get("email-submit");
  const google = get("google-submit");
  const message = get("login-status");
  const logout = get("logout");
  const email = login.elements.email;
  const password = login.elements.password;
  let mode = "signin";
  let attempt = 0;
  let busy = true;
  const modes = {
    signin:["Sign in","Use your account to open Mission Control.","Sign in"],
    create:["Create your account","Enter an email and choose a password.","Create account"],
    reset:["Reset your password","Enter the email you use for Mission Control.","Send reset link"]
  };
  function setBusy(value) {
    busy = value;
    for (const control of [submit,google,get("login-create"),get("login-forgot"),get("login-back")]) control.disabled = value;
  }
  function setMode(next) {
    mode = next;
    const [heading,subtitle,action] = modes[mode];
    title.textContent = heading;
    description.textContent = subtitle;
    submit.textContent = action;
    const signingIn = mode === "signin";
    const resetting = mode === "reset";
    get("password-row").hidden = resetting;
    password.required = !resetting;
    password.minLength = mode === "create" ? 6 : 0;
    password.autocomplete = mode === "create" ? "new-password" : "current-password";
    password.value = "";
    get("login-options").hidden = !signingIn;
    get("login-back").hidden = signingIn;
    get("google-option").hidden = !signingIn;
    message.textContent = "";
  }
  login.hidden = false;
  setBusy(true);
  message.textContent = "Connecting…";
  get("login-create").onclick = () => {setMode("create");email.focus();};
  get("login-forgot").onclick = () => {setMode("reset");email.focus();};
  get("login-back").onclick = () => {setMode("signin");email.focus();};
  google.onclick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      message.textContent = "Opening Google sign-in…";
      const provider = new api.GoogleAuthProvider();
      provider.setCustomParameters({prompt:"select_account"});
      await api.signInWithPopup(auth,provider);
    } catch (error) {
      message.textContent = authError(error,"google");
    } finally {
      setBusy(false);
    }
  };
  login.addEventListener("submit",async event => {
    event.preventDefault();
    if (busy) return;
    const action = mode;
    const address = email.value.trim();
    setBusy(true);
    message.textContent = action === "reset" ? "Requesting a reset link…" : "Signing in…";
    try {
      if (action === "create") {
        message.textContent = "Creating your account…";
        await api.createUserWithEmailAndPassword(auth,address,password.value);
      } else if (action === "reset") {
        await api.sendPasswordResetEmail(auth,address);
        message.textContent = "If an account exists for that email, a reset link will arrive shortly.";
      } else {
        await api.signInWithEmailAndPassword(auth,address,password.value);
      }
    } catch (error) {
      message.textContent = action === "reset" && error?.code === "auth/user-not-found"
        ? "If an account exists for that email, a reset link will arrive shortly."
        : authError(error,action);
    } finally {
      setBusy(false);
    }
  });
  logout.addEventListener("click",async () => {
    try { await beforeSignOut(); await api.signOut(auth); }
    catch { get("status").textContent = "Sign-out could not finish. Try again."; }
  });
  api.onAuthStateChanged(auth,async user => {
    const request = ++attempt;
    try {
      const token = user && await user.getIdTokenResult();
      if (request !== attempt) return;
      const account = ["google.com","password"].includes(token?.signInProvider) ? user : null;
      login.hidden = !!account;
      logout.hidden = !account;
      setBusy(false);
      setMode("signin");
      onSession(account);
    } catch (error) {
      if (request !== attempt) return;
      login.hidden = false;
      setBusy(false);
      message.textContent = authError(error);
      onSession(null);
    }
  });
}
