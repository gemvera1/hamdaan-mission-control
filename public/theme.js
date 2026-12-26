const presets = {
  light:    {page:"#f3f7f5",card:"#ffffff",soft:"#eaf1ee",raised:"#dde8e3",line:"#cfdcd6",ink:"#14302a",muted:"#3d5a52",accent:"#0a7a5c",wash:"#d9f3ea",fill:"#0a7a5c"},
  cream:    {page:"#f6efe0",card:"#fffaf0",soft:"#f1e7d0",raised:"#e8dabb",line:"#dccfae",ink:"#3b2f1e",muted:"#5a4a33",accent:"#0a6b50",wash:"#dcefdc",fill:"#0a6b50"},
  mint:     {page:"#e4f2ea",card:"#f5fbf7",soft:"#dcece2",raised:"#cce2d4",line:"#b6d3c2",ink:"#17382a",muted:"#35574a",accent:"#0b6e53",wash:"#cdeedd",fill:"#0b6e53"},
  dusk:     {page:"#1c2438",card:"#263150",soft:"#2f3a5c",raised:"#39466c",line:"#47547d",ink:"#eef1fb",muted:"#c8cfe8",accent:"#5be0ba",wash:"#1f4a4f",fill:"#12664f",dark:true},
  forest:   {page:"#0f1f18",card:"#162a21",soft:"#1e382c",raised:"#274636",line:"#33543f",ink:"#e6f4ec",muted:"#b6d3c3",accent:"#7ee6a8",wash:"#1c4a33",fill:"#166345",dark:true},
  midnight: {page:"#0a0d14",card:"#141925",soft:"#1b2130",raised:"#252c3f",line:"#303851",ink:"#e8ecf5",muted:"#bcc4d8",accent:"#5ad8b4",wash:"#123a35",fill:"#12664f",dark:true}
};
const subjectStyles = `
html[data-mission-theme] body{transition:none!important}
html[data-mission-theme] #themeBtn,
html[data-mission-theme] .look [data-t],
html[data-mission-theme] .look h4:first-child,
html[data-mission-theme] .look [data-c],
html[data-mission-theme] .look .accents,
html[data-mission-theme] .look h4:has(+ .accents){display:none!important}
html[data-mission-theme] body[data-mission-subject="urdu"]{
  background:rgb(var(--page));color:rgb(var(--ink));
}
html[data-mission-theme] body[data-mission-subject="urdu"] :is(.shelf .row,.ch-card){
  color:rgb(var(--ink));
}
html[data-mission-theme] body[data-mission-subject="urdu"] :is(.shelf progress,progress){
  accent-color:rgb(var(--acc));
}
html[data-mission-theme] body[data-mission-subject="math"]{
  background:var(--page);color:var(--ink);
}
html[data-mission-theme] body[data-mission-subject="math"] :is(.card,.sheet,button,input){
  background:var(--card);color:var(--ink);border-color:var(--line);
}
html[data-mission-theme] body[data-mission-subject="math"] :is(button.primary,button.on){
  color:white;background:var(--mission-fill);
}
html[data-mission-theme] body[data-mission-subject="math"] button:not(.primary):hover{
  background:var(--soft);
}
html[data-mission-theme] body[data-mission-subject="math"] .card{
  border-top-color:var(--mission-accent);box-shadow:none;
}
html[data-mission-theme] body[data-mission-subject="math"] .good{color:var(--mission-accent)}
html[data-mission-theme] body[data-mission-subject="math"] .bad{color:var(--mission-warn)}
html[data-mission-theme] body[data-mission-subject="science"]{
  background:var(--page);color:var(--ink);
}
html[data-mission-theme] body[data-mission-subject="science"] .hero-gradient{
  background:linear-gradient(110deg,var(--mission-fill),var(--mission-deep));
}
html[data-mission-theme] body[data-mission-subject="science"] :is(.bg-indigo-50,.bg-indigo-100,.bg-indigo-200){
  background-color:var(--mission-wash);
}
html[data-mission-theme] body[data-mission-subject="science"] :is(.bg-indigo-500,.bg-indigo-600,.bg-indigo-700){
  background-color:var(--mission-fill);
}
html[data-mission-theme] body[data-mission-subject="science"] :is(.text-indigo-500,.text-indigo-600,.text-indigo-700,.text-indigo-800,.text-indigo-900){
  color:var(--mission-accent);
}
html[data-mission-theme] body[data-mission-subject="science"] :is(.border-indigo-100,.border-indigo-200,.border-indigo-300){
  border-color:var(--line);
}
`;
const rgb = color => [1,3,5].map(index => parseInt(color.slice(index,index+2),16)).join(" ");
const tokens = (element, pairs) => {
  for (const [name,value] of Object.entries(pairs)) element.style.setProperty("--"+name,value);
};

export function bindTheme(frame) {
  const selector = document.getElementById("mission-theme");
  let saved;
  try { saved = localStorage.getItem("mission-control.theme") || localStorage.getItem("noorquest_theme"); }
  catch {}
  selector.value = Object.hasOwn(presets,saved) ? saved : "light";
  let active;
  function applySubject() {
    if (!active) return;
    try {
      const doc = frame.contentDocument;
      if (!doc?.body || !doc.querySelector("header")) return;
      const choice = selector.value;
      const p = presets[choice];
      const root = doc.documentElement;
      const id = active;
      if (id === "urdu") {
        const native = doc.querySelector(".look-btn");
        const menu = doc.querySelector(".look");
        if (native && menu) {
          if (menu.hidden) native.click();
          menu.querySelector('[data-t="'+choice+'"]')?.click();
          menu.hidden = true;
        }
        root.dataset.wgTheme = choice;
        tokens(root,{
          page:rgb(p.page),card:rgb(p.card),soft:rgb(p.soft),soft0:rgb(p.soft),
          line:rgb(p.line),ink:rgb(p.ink),ink2:rgb(p.muted),ink3:rgb(p.muted),
          acc:rgb(p.fill),acctext:rgb(p.accent),accdark:rgb(p.dark?"#000000":p.fill),accsoft:rgb(p.wash)
        });
      } else {
        root.dataset.theme = choice;
        if (p.dark) root.dataset.mode = "dark";
        else delete root.dataset.mode;
        if (id === "science" || id === "math") {
          root.dataset.theme = choice;
          tokens(root,{
            page:p.page,card:p.card,soft:p.soft,soft2:p.raised,soft3:p.line,line:p.line,
            ink:p.ink,ink2:p.muted,ink3:p.muted,"mission-accent":p.accent,
            "mission-fill":p.fill,"mission-warn":p.dark?"#ffb8a8":"#a12824","mission-deep":p.dark?"#0b4736":p.fill,"mission-wash":p.wash
          });
        }
        if (id === "islamic") {
          tokens(root,{
            page:p.page,card:p.card,soft:p.soft,soft2:p.raised,line:p.line,
            ink:p.ink,ink2:p.muted,ink3:p.muted,
            acc:p.dark?p.accent:"#0e9a74",acc2:p.accent,accsoft:p.wash,
            onacc:p.dark?"#06241c":"#ffffff"
          });
        }
      }
      root.style.colorScheme = p.dark ? "dark" : "light";
      root.dataset.missionTheme = choice;
      doc.body.dataset.missionSubject = id;
      let style = doc.getElementById("mission-theme-adapter");
      if (!style) {
        style = doc.createElement("style");
        style.id = "mission-theme-adapter";
        style.textContent = subjectStyles;
        doc.head.append(style);
      }
    } catch {
      // The subject may still be navigating. Its load event applies the palette.
    }
  }
  function apply() {
    const p = presets[selector.value];
    const root = document.documentElement;
    root.style.colorScheme = p.dark ? "dark" : "light";
    tokens(root,{
      page:p.page,card:p.card,soft:p.soft,line:p.line,ink:p.ink,muted:p.muted,
      accent:p.accent,"accent-soft":p.wash,field:p.card
    });
    try { localStorage.setItem("mission-control.theme",selector.value); } catch {}
    applySubject();
  }
  selector.addEventListener("change",apply);
  frame.addEventListener("load",applySubject);
  apply();
  return { show(subject) {active = subject;} };
}



