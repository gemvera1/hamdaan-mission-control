export function bindNavigation(subjects, onOpen, onHome) {
  const nav = document.getElementById("subject-nav");
  const bar = document.getElementById("top-bar");
  const home = document.getElementById("home");
  const brand = document.getElementById("brand");
  const frame = document.getElementById("subject-frame");
  const status = document.getElementById("status");
  const links = subjects.map(subject => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = subject.name;
    button.onclick = () => onOpen(subject);
    nav.append(button);
    return [subject.id,button];
  });
  home.onclick = onHome;
  brand.onclick = event => {
    if (nav.hidden) return;
    event.preventDefault();
    onHome();
  };
  function fitLesson() {
    document.documentElement.style.setProperty("--lesson-offset",
      Math.ceil(bar.getBoundingClientRect().height + status.getBoundingClientRect().height) + "px");
  }
  const observer = new ResizeObserver(fitLesson);
  observer.observe(bar);
  observer.observe(status);
  return {
    show(active) {
      nav.hidden = !active;
      for (const [id,button] of links) {
        if (id === active) button.setAttribute("aria-current","page");
        else button.removeAttribute("aria-current");
      }
      fitLesson();
      if (active) frame.focus();
    }
  };
}
