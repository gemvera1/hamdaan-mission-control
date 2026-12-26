(() => {
  const subject = document.currentScript.dataset.subject;
  const shell = window.parent !== window && window.parent.missionShell;
  if (!shell || !shell.canOpen(subject)) {
    window.top.location.replace(new URL("../", location.href));
    return;
  }
  window.missionSubject = subject;
  window.missionSave = (key, state) => {
    window.recordMissionProgress?.(subject, key, state);
    shell.save(subject, state, location.hash);
  };
  window.addEventListener("hashchange", () => shell.route(subject, location.hash));
})();
