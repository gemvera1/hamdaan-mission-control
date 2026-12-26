const mascotStyles = `
html[data-mission-mascot] #buddyImg,
html[data-mission-mascot] img[src*="img/mascot/"],
html[data-mission-mascot] .buddy img,
html[data-mission-mascot] .hero-buddy {content:var(--mission-mascot);object-fit:contain}
html[data-mission-mascot] #sparky>svg{display:none}
html[data-mission-mascot] #sparky .mission-sparky{
  pointer-events:auto;cursor:pointer;flex:none;width:112px;height:112px;
  border:0;padding:0;background:transparent;color:inherit;
}
html[data-mission-mascot] #sparky .mission-sparky img{
  display:block;width:100%;height:100%;object-fit:contain;
  content:var(--mission-mascot);
  filter:drop-shadow(0 4px 6px rgba(0,0,0,.18));
}
html[data-mission-mascot] #buddy:not([hidden]){display:flex!important;transform:none!important}
html[data-mission-mascot] body #buddy #buddyImg{
  width:128px!important;height:128px!important;pointer-events:auto;cursor:pointer;
}
@media(max-width:640px){
  html[data-mission-mascot] body #buddy #buddyImg{width:92px!important;height:92px!important}
  html[data-mission-mascot] #sparky .mission-sparky{width:92px;height:92px}
}
`;
const looks = {
  red:["reading","thinking","proud","party","wow","calm","sleepy","curious","happy"],
  green:["reading","thinking","proud","party","wow","calm","sleepy","curious","happy",
    "strong","yum","pro","write","angry","no","zombie","crash","puzzled","forgive","hiding",
    "nervous","shades","crossed","tongue","dance","jump","confused","sad","dizzy","tease","smirk",
    "beggar","pro2","master","legend"].filter(pose => pose !== "curious")
};
const alternates = {
  curious:"thinking",strong:"proud",pro:"proud",pro2:"proud",master:"party",legend:"party",
  jump:"party",dance:"party",shades:"proud",crossed:"proud",forgive:"calm",write:"reading",
  zombie:"sleepy",sad:"thinking",nervous:"thinking",hiding:"thinking",puzzled:"thinking",
  confused:"thinking",no:"thinking",angry:"thinking",dizzy:"wow",crash:"wow",yum:"happy",
  tongue:"wow",tease:"curious",smirk:"curious",beggar:"curious"
};
const words = {
  reading:"Let’s read the next question together.",
  thinking:"Take your time. What could you try?",
  proud:"Show me something you figured out!",
  party:"A little celebration for showing up!",
  wow:"What a discovery!", calm:"A moment to breathe.", sleepy:"Time for a little stretch?",
  curious:"I wonder what we’ll find next.", happy:"I’m glad you’re here."
};
function moodOf(image) {
  return image?.getAttribute("src")?.split("/").pop()?.split(".")[0];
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
    const available = looks[selector.value];
    mood = available.includes(next) ? next : alternates[next] || "happy";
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
  function tap() {
    const options = looks[selector.value];
    const next = options[turn++ % options.length];
    pose(next,words[next] || next.charAt(0).toUpperCase() + next.slice(1) + "!");
  }
  function wireNative(doc) {
    const lantern = doc.getElementById("buddyImg");
    if (lantern && !lantern.dataset.missionTap) {
      lantern.dataset.missionTap = "true";
      lantern.setAttribute("role","button");
      lantern.tabIndex = 0;
      lantern.setAttribute("aria-label","Show another mascot expression");
      lantern.onclick = event => {event.stopPropagation();tap();};
      lantern.onkeydown = event => {
        if (["Enter"," "].includes(event.key)) {event.preventDefault();tap();}
      };
    }
    const sparky = doc.getElementById("sparky");
    if (sparky && !sparky.querySelector(".mission-sparky")) {
      const button = doc.createElement("button");
      button.type = "button";
      button.className = "mission-sparky";
      button.setAttribute("aria-label","Show another mascot expression");
      const avatar = doc.createElement("img");
      avatar.alt = "";
      avatar.src = art("happy");
      button.append(avatar);
      button.onclick = tap;
      sparky.prepend(button);
    }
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
      wireNative(doc);
      observer = new MutationObserver(records => {
        wireNative(doc);
        for (const record of records) {
          const node = record.target.nodeType === 1 ? record.target : record.target.parentElement;
          if (node?.matches("#buddyImg,.buddy img,.hero-buddy") && record.attributeName === "src") {
            const reaction = moodOf(node);
            if (looks.red.includes(reaction) || looks.green.includes(reaction)) pose(reaction);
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
    turn = 0;
    pose("happy");
  });
  talk.addEventListener("click",tap);
  frame.addEventListener("load",connect);
  pose("happy");
}
