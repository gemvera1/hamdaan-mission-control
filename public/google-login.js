export function googleError(error) {
  return ({
    "auth/popup-blocked":"Allow pop-ups for Mission Control, then try again.",
    "auth/popup-closed-by-user":"The Google window closed. You can try again.",
    "auth/unauthorized-domain":"This address needs to be authorized in Firebase.",
    "auth/operation-not-allowed":"Google sign-in needs to be enabled in Firebase.",
    "auth/network-request-failed":"Check your internet connection and try again.",
    "auth/operation-not-supported-in-this-environment":"Open Mission Control in Safari or Chrome to sign in."
  })[error?.code] || "Google sign-in couldn’t finish. Try again in Safari or Chrome.";
}

export function connectGoogle(auth, api, onSession) {
  const login = document.getElementById("login");
  const button = login.querySelector("button");
  const message = document.getElementById("login-status");
  const logout = document.getElementById("logout");
  let attempt = 0;
  button.disabled = true;
  login.hidden = false;
  message.textContent = "Connecting to Google…";
  login.addEventListener("submit",async event => {
    event.preventDefault();
    button.disabled = true;
    try {
      message.textContent = "Opening Google sign-in…";
      const provider = new api.GoogleAuthProvider();
      provider.setCustomParameters({prompt:"select_account"});
      await api.signInWithPopup(auth,provider);
    } catch (error) {
      message.textContent = googleError(error);
      button.disabled = false;
    }
  });
  logout.addEventListener("click",async () => {
    try { await api.signOut(auth); }
    catch { document.getElementById("status").textContent = "Sign-out could not finish. Try again."; }
  });
  api.onAuthStateChanged(auth,async user => {
    const request = ++attempt;
    try {
      const token = user && await user.getIdTokenResult();
      if (request !== attempt) return;
      const googleUser = token?.signInProvider === "google.com" ? user : null;
      login.hidden = !!googleUser;
      logout.hidden = !googleUser;
      button.disabled = false;
      message.textContent = "";
      onSession(googleUser);
    } catch (error) {
      if (request !== attempt) return;
      login.hidden = false;
      button.disabled = false;
      message.textContent = googleError(error);
      onSession(null);
    }
  });
}
