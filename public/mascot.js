const mascotStyles = `
html[data-mission-mascot] #buddyImg,
html[data-mission-mascot] img[src*="img/mascot/"],
html[data-mission-mascot] .buddy img,
html[data-mission-mascot] .hero-buddy {
  content:var(--mission-mascot);
  object-fit:contain;
}
html[data-mission-mascot] #sparky>svg{display:none}
html[data-mission-mascot] #sparky::before{
  content:"";width:72px;height:72px;flex:none;
  background:var(--mission-mascot) center/contain no-repeat;
  filter:drop-shadow(0 4px 6px rgba(0,0,0,.18));
  animation:floaty 2.6s ease-in-out infinite;
}
`;
export function bindMascot(frame, assets) {
  const selector = document.getElementById("mission-mascot");
  const image = document.getElementById("selected-mascot");
  const key = "mission-control.mascot";
  let selected = "red";
  try {
    const previous = localStorage.getItem(key);
    if (Object.hasOwn(assets,previous)) selected = previous;
  } catch {}
  selector.value = selected;
  function applyToSubject() {
    try {
      const doc = frame.contentDocument;
      if (!doc?.body || !doc.querySelector("header")) return;
      const root = doc.documentElement;
      root.dataset.missionMascot = selector.value;
      root.style.setProperty("--mission-mascot", "url(" + JSON.stringify(new URL(assets[selector.value],location.href).href) + ")");
      if (!doc.getElementById("mission-mascot-adapter")) {
        const style = doc.createElement("style");
        style.id = "mission-mascot-adapter";
        style.textContent = mascotStyles;
        doc.head.append(style);
      }
    } catch {}
  }
  function apply() {
    image.src = assets[selector.value];
    try { localStorage.setItem(key,selector.value); } catch {}
    applyToSubject();
  }
  selector.addEventListener("change",apply);
  frame.addEventListener("load",applyToSubject);
  apply();
}
