import {bindNavigation} from "./navigation.js";
import {bindTheme} from "./theme.js";

export function startPreview(subjects) {
  const get = id => document.getElementById(id);
  const frame = get("subject-frame");
  const theme = bindTheme(frame);
  const title = get("launchTitle");
  const status = get("status");
  const report = get("parent-report");
  let active;
  const navigation = bindNavigation(subjects,open,home);
  const save = id => localStorage.setItem("mission.preview.last",id);
  window.missionShell = {
    canOpen: id => active?.id === id,
    save(id, _state, route) {
      if (id === active?.id) localStorage.setItem("mission.preview.route." + id,route);
    },
    route(id, route) {
      if (id === active?.id) localStorage.setItem("mission.preview.route." + id,route);
    }
  };
  function open(subject) {
    if (active?.id === subject.id) return;
    active = subject;
    save(subject.id);
    const route = localStorage.getItem("mission.preview.route." + subject.id) || "";
    frame.title = subject.name;
    theme.show(subject.id);
    frame.src = "./" + subject.folder + "/" + (route.startsWith("#") ? route : "");
    get("dashboard").hidden = true;
    get("lesson").hidden = false;
    report.hidden = true;
    status.textContent = "";
    navigation.show(subject.id);
  }
  function home() {
    active = undefined;
    theme.show();
    frame.removeAttribute("src");
    get("lesson").hidden = true;
    get("dashboard").hidden = false;
    report.hidden = true;
    title.textContent = "What shall we learn, Hamdaan?";
    get("learner-prompt").hidden = false;
    get("worlds").hidden = false;
    toggle.textContent = "Parent view";
    const last = subjects.find(subject => subject.id === localStorage.getItem("mission.preview.last"));
    get("continue").hidden = !last;
    if (last) get("continue").onclick = () => open(last);
    status.textContent = "Local preview · progress stays on this browser";
    navigation.show();
  }
  function showReport() {
    title.textContent = "Hamdaan’s learning activity";
    get("learner-prompt").hidden = true;
    get("continue").hidden = true;
    get("worlds").hidden = true;
    report.hidden = false;
    toggle.textContent = "Learning home";
    renderReport();
  }
  function renderReport() {
    const results = get("report");
    results.replaceChildren();
    for (const subject of subjects) {
      const section = document.createElement("section");
      section.className = "activity-group";
      const heading = document.createElement("h3");
      heading.textContent = subject.name;
      section.append(heading);
      const events = Object.values(JSON.parse(localStorage.getItem(
        "mission-control.activity." + subject.id + "." + get("reportDay").value
      ) || "{}"));
      const list = document.createElement(events.length ? "ul" : "p");
      if (!events.length) list.textContent = "No activity saved for this day.";
      for (const event of events.sort((a,b) => b.at-a.at)) {
        const row = document.createElement("li");
        row.textContent = event.topic + " · " + event.result;
        list.append(row);
      }
      section.append(list);
      results.append(section);
    }
  }
  for (const [index,subject] of subjects.entries()) {
    const link = get("setup").querySelectorAll("a.world")[index].cloneNode(true);
    link.href = "./" + subject.folder + "/";
    link.onclick = event => {event.preventDefault();open(subject);};
    get("worlds").append(link);
  }
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.onclick = () => report.hidden ? showReport() : home();
  get("top-bar").querySelector(".header-inner").append(toggle);
  const observer = new MutationObserver(() => {toggle.hidden = !get("lesson").hidden;});
  observer.observe(get("lesson"),{attributes:true,attributeFilter:["hidden"]});
  get("reportDay").onchange = renderReport;
  get("setup").hidden = true;
  home();
}
