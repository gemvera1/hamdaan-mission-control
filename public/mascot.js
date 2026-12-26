const mascotStyles = `
html[data-mission-mascot] #buddyImg,
html[data-mission-mascot] img[src*="img/mascot/"],
html[data-mission-mascot] .buddy img,
html[data-mission-mascot] .hero-buddy {content:var(--mission-mascot);object-fit:contain}
html[data-mission-mascot] #sparky>svg{display:none}
html[data-mission-mascot] #sparky::before{
  content:"";width:72px;height:72px;flex:none;
  background:var(--mission-mascot) center/contain no-repeat;
  filter:drop-shadow(0 4px 6px rgba(0,0,0,.18));
  animation:floaty 2.6s ease-in-out infinite;
}
`;
const poses = ["happy","reading","thinking","proud","party","wow","calm","sleepy"];
const gestures = [
  ["reading","Let’s read the next question together."],
  ["thinking","Take your time. What could you try?"],
  ["proud","Show me something you figured out!"],
  ["party","A little celebration for showing up!"]
];
function moodOf(image) {
  const name = image?.getAttribute("src")?.split("/").pop()?.split(".")[0];
  if (poses.includes(name)) return name;
  return ({strong:"proud",pro:"proud",master:"party",legend:"party",jump:"party",dance:"party",
    hiding:"thinking",puzzled:"thinking",nervous:"thinking",sad:"thinking",forgive:"calm"})[name];
}
export function bindMascot(frame, assets) {
  const selector = document.getElementById("mission-mascot");
  const image = document.getElementById("selected-mascot");
  const talk = document.getElementById("mascot-tap");
  const bubble = document.getElementById("mascot-message");
  const key = "mission-control.mascot";
  let observer;
  let currentDoc;
  let turn = 0;
  let timer;
  let mood = "happy";
  let selected = "red";
  try {
    const previous = localStorage.getItem(key);
    if (Object.hasOwn(assets,previous)) selected = previous;
  } catch {}
  selector.value = selected;
  function art(pose) {
    return new URL(assets[selector.value].replace(/happy\.webp$/,pose+".webp"),location.href).href;
  }
  function pose(next, message = "") {
    mood = poses.includes(next) ? next : "happy";
    image.src = art(mood);
    image.onerror = () => {
      image.onerror = null;
      image.src = art("happy");
    };
    if (currentDoc?.documentElement) {
      currentDoc.documentElement.dataset.missionMascot = selector.value;
      currentDoc.documentElement.style.setProperty("--mission-mascot","url("+JSON.stringify(art(mood))+")");
    }
    if (!message) return;
    bubble.textContent = message;
    bubble.hidden = false;
    image.classList.remove("mascot-hop");
    requestAnimationFrame(() => image.classList.add("mascot-hop"));
    clearTimeout(timer);
    timer = setTimeout(() => {bubble.hidden = true;},3200);
  }
  function connect() {
    observer?.disconnect();
    currentDoc = null;
    try {
      const doc = frame.contentDocument;
      if (!doc?.body || !doc.querySelector("header")) return;
      currentDoc = doc;
      if (!doc.getElementById("mission-mascot-adapter")) {
        const style = doc.createElement("style");
        style.id = "mission-mascot-adapter";
        style.textContent = mascotStyles;
        doc.head.append(style);
      }
      doc.addEventListener("mission:mascot",event => pose(event.detail));
      observer = new MutationObserver(records => {
        for (const record of records) {
          const node = record.target.nodeType === 1 ? record.target : record.target.parentElement;
          if (node?.matches("#buddyImg,.buddy img,.hero-buddy") && record.attributeName === "src") {
            const reaction = moodOf(node);
            if (reaction) pose(reaction);
          }
          if (node?.closest("#sparkyBubble")) {
            const response = node.textContent || "";
            if (response.trim()) pose(/correct|great|nice|well done|brilliant|discovered|awesome|good job/i.test(response) ? "proud" : "thinking");
          }
        }
      });
      observer.observe(doc.body,{subtree:true,attributes:true,attributeFilter:["src"],characterData:true,childList:true});
      pose("happy");
    } catch {}
  }
  selector.addEventListener("change",() => {
    try { localStorage.setItem(key,selector.value); } catch {}
    pose("happy");
  });
  talk.addEventListener("click",() => pose(...gestures[turn++ % gestures.length]));
  frame.addEventListener("load",connect);
  pose("happy");
}
