import {firebaseConfig} from "./firebase-config.js";
import {mergeProgress} from "./merge.mjs";
import {bindNavigation} from "./navigation.js";
import {bindTheme} from "./theme.js";

const subjects = [
  {id:"islamic", name:"Islamic Studies", icon:"📖", color:"var(--mint)", folder:"islamic-studies", key:"noorquest.v2"},
  {id:"urdu", name:"Urdu", icon:"🌱", color:"var(--pink)", folder:"urdu", key:"wordgarden_urdu_v11"},
  {id:"science", name:"WonderLab", icon:"🔬", color:"var(--yellow)", folder:"wonderlab", key:"wonderlab_g3_science_state_v1"}
];
const get = id => document.getElementById(id);
const status = message => { get("status").textContent = message; };
const localDay = (date = new Date()) => [
  date.getFullYear(), date.getMonth()+1, date.getDate()
].map(part => String(part).padStart(2,"0")).join("-");
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
const login = get("login");
const dashboard = get("dashboard");
const lesson = get("lesson");
const frame = get("subject-frame");
const date = get("reportDay");
date.value = date.max = localDay();

async function start() {
  const theme = bindTheme(frame);
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
    return;
  }
  const cdn = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [appApi, authApi, dbApi] = await Promise.all([
    import(cdn + "firebase-app.js"),
    import(cdn + "firebase-auth.js"),
    import(cdn + "firebase-firestore.js")
  ]);
  const app = appApi.initializeApp(firebaseConfig);
  const auth = authApi.getAuth(app);
  await authApi.setPersistence(auth, authApi.browserLocalPersistence);
  const db = dbApi.initializeFirestore(app, {
    localCache:dbApi.persistentLocalCache({tabManager:dbApi.persistentMultipleTabManager()})
  });
  const navigation = bindNavigation(subjects,openSubject,showHome);
  let account;
  let subjectOpen;
  let busy = false;
  let timer;
  let reportStop = [];
  let generation = 0;
  const cacheKey = (session, subject) => "mission.unified." + session.uid + "." + subject;
  function readCache(session, id) {
    return JSON.parse(localStorage.getItem(cacheKey(session,id)) || "{}");
  }
  function setCache(session, id, record) {
    localStorage.setItem(cacheKey(session,id), JSON.stringify(record));
  }
  function progressRef(session, id) {
    return dbApi.doc(db,"households",session.household,"progress",id);
  }
  function activityRef(session, day, id) {
    return dbApi.doc(db,"households",session.household,"activity",day,"subjects",id);
  }
  function collectEvents(id, previous) {
    const events = {...previous};
    const prefix = "mission-control.activity." + id + ".";
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      const day = key.slice(prefix.length);
      const entries = JSON.parse(localStorage.getItem(key) || "{}");
      events[day] = {...events[day], ...entries};
    }
    return events;
  }
  function clearTrackedEvents(id) {
    const prefix = "mission-control.activity." + id + ".";
    for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key);
  }
  async function flush() {
    const session = account;
    if (busy || !session || session.role !== "learner" || !navigator.onLine) return;
    busy = true;
    const frameAtStart = subjectOpen;
    let failed = false;
    try {
      for (const subject of subjects) {
        const pending = readCache(session, subject.id);
        if (!pending.dirty) continue;
        const ref = progressRef(session, subject.id);
        const days = Object.keys(pending.events || {}).slice(0,100);
        const dayRefs = days.map(day => activityRef(session,day,subject.id));
        const merged = await dbApi.runTransaction(db, async tx => {
          const [cloud, ...reports] = await Promise.all([tx.get(ref), ...dayRefs.map(dayRef => tx.get(dayRef))]);
          const existing = cloud.data() || {};
          const snapshot = mergeProgress(pending.base, pending.local, JSON.parse(existing.snapshot || "{}"));
          const route = pending.routeChanged ? pending.route : (existing.route || "");
          tx.set(ref, {snapshot:JSON.stringify(snapshot), route});
          reports.forEach((report,index) => {
            const events = {...report.data()?.events};
            for (const [key,event] of Object.entries(pending.events[days[index]])) {
              if (!events[key] || events[key].at <= event.at) events[key] = event;
            }
            tx.set(dayRefs[index], {events});
          });
          return {snapshot, route};
        });
        if (subjectOpen && subjectOpen === frameAtStart && subjectOpen.id === subject.id) {
          subjectOpen.baseline = pending.local;
        }
        const latest = readCache(session,subject.id);
        const remainingEvents = {...latest.events};
        for (const day of days) {
          for (const [key,event] of Object.entries(pending.events[day])) {
            if (remainingEvents[day]?.[key]?.at === event.at) delete remainingEvents[day][key];
          }
          if (remainingEvents[day] && !Object.keys(remainingEvents[day]).length) delete remainingEvents[day];
        }
        // Edits during a transaction are kept in the queue for the next pass.
        if (latest.version === pending.version && days.length === Object.keys(pending.events || {}).length) {
          setCache(session,subject.id,{base:merged.snapshot, local:merged.snapshot, route:merged.route});
        } else {
          setCache(session,subject.id,{
            ...latest, base:pending.local, events:remainingEvents, dirty:true
          });
        }
      }
    } catch {
      failed = true;
      status("Saved on this device. Sync is pending and will retry.");
    } finally {
      busy = false;
      if (account === session && subjects.some(subject => readCache(session,subject.id).dirty)) {
        schedule(failed ? 15000 : 500);
      } else if (!failed && account === session) {
        status("Progress synced.");
      }
    }
  }
  function schedule(delay = 850) {
    clearTimeout(timer);
    timer = setTimeout(flush,delay);
  }
  function queue(id, state, route) {
    if (!account || account.role !== "learner" || subjectOpen?.id !== id) return;
    try {
      const before = readCache(account,id);
      const learningState = {...state};
      if (id === "islamic") {
        for (const field of ["pin","rec","pray","deeds"]) delete learningState[field];
      }
      const next = {
        ...before, base:before.dirty ? before.base : subjectOpen.baseline,
        local:learningState, dirty:true, version:crypto.randomUUID(),
        route, routeChanged:before.routeChanged || route !== subjectOpen.route,
        events:collectEvents(id,before.events)
      };
      setCache(account,id,next);
      clearTrackedEvents(id);
      status(navigator.onLine ? "Saving progress…" : "Offline · saved on this device.");
      schedule();
    } catch {
      status("Progress could not be queued. Check browser storage before closing this page.");
    }
  }
  window.missionShell = {
    canOpen: id => account?.role === "learner" && subjectOpen?.id === id,
    save: queue,
    route(id, route) {
      const subject = subjects.find(item => item.id === id);
      if (subjectOpen?.id !== id || !subject) return;
      const snapshot = localStorage.getItem(subject.key);
      if (snapshot) queue(id,JSON.parse(snapshot),route);
    }
  };
  async function openSubject(subject) {
    const session = account;
    if (session?.role !== "learner" || subjectOpen?.id === subject.id) return;
    const attempt = ++generation;
    status("Opening " + subject.name + "…");
    try {
      let cached = readCache(session,subject.id);
      let state = cached.local;
      let route = cached.route || "";
      try {
        const cloud = await dbApi.getDocFromServer(progressRef(session,subject.id));
        const remote = cloud.data() || {};
        cached = readCache(session,subject.id);
        const latest = JSON.parse(remote.snapshot || "{}");
        state = cached.dirty ? mergeProgress(cached.base,cached.local,latest) : latest;
        route = cached.routeChanged ? cached.route : (remote.route || "");
        setCache(session,subject.id,{...cached, base:latest, local:state, route});
      } catch (error) {
        if (error.code === "permission-denied" || !state) throw error;
      }
      if (account !== session || attempt !== generation) return;
      const scoped = readCache(session,subject.id);
      subjectOpen = {id:subject.id, baseline:scoped.base || {}, route};
      const personal = subject.id === "islamic" ? JSON.parse(localStorage.getItem(subject.key) || "{}") : {};
      const localOnly = {};
      for (const field of ["pin","rec","pray","deeds"]) {
        if (Object.hasOwn(personal,field)) localOnly[field] = personal[field];
      }
      localStorage.setItem(subject.key,JSON.stringify({...state,...localOnly}));
      clearTrackedEvents(subject.id);
      frame.title = subject.name;
      theme.show(subject.id);
      frame.src = "./" + subject.folder + "/" + (route.startsWith("#") ? route : "");
      dashboard.hidden = true;
      lesson.hidden = false;
      navigation.show(subject.id);
      localStorage.setItem(cacheKey(session,"last"),subject.id);
      status(navigator.onLine ? "" : "Offline · saved on this device.");
    } catch {
      status("This subject could not open. Check your connection or ask a parent to check account access.");
    }
  }
  function showHome() {
    generation++;
    subjectOpen = undefined;
    theme.show();
    frame.removeAttribute("src");
    lesson.hidden = true;
    dashboard.hidden = false;
    navigation.show();
    const last = account && subjects.find(subject => subject.id === localStorage.getItem(cacheKey(account,"last")));
    get("continue").hidden = !last || account?.role !== "learner";
    if (last) get("continue").onclick = () => openSubject(last);
  }
  addEventListener("online",() => schedule(0));
  function renderReport() {
    for (const stop of reportStop) stop();
    reportStop = [];
    const report = get("report");
    report.replaceChildren();
    if (account?.role !== "parent" || !date.value) return;
    for (const subject of subjects) {
      const section = element("section",null,"activity-group");
      const list = element("div","Loading…","muted");
      section.append(element("h3",subject.name),list);
      report.append(section);
      reportStop.push(dbApi.onSnapshot(activityRef(account,date.value,subject.id),snapshot => {
        list.replaceChildren();
        const events = Object.values(snapshot.data()?.events || {}).sort((a,b) => b.at-a.at);
        if (!events.length) {
          list.textContent = snapshot.metadata.fromCache ? "Waiting for a connection." : "No activity saved for this day.";
          return;
        }
        const items = element("ul");
        for (const event of events) {
          const row = element("li");
          row.append(element("bdi",event.topic),document.createTextNode(" · "+event.result));
          items.append(row);
        }
        list.append(items);
      }, () => { list.textContent = "This report could not load."; }));
    }
  }
  date.addEventListener("change",renderReport);
  login.addEventListener("submit",async event => {
    event.preventDefault();
    const submit = login.querySelector("button");
    submit.disabled = true;
    try {
      status("Signing in…");
      await authApi.signInWithEmailAndPassword(auth,login.elements.email.value.trim(),login.elements.password.value);
      login.reset();
    } catch {
      status("Sign-in failed. Check the email, password, and internet connection.");
    } finally {
      submit.disabled = false;
    }
  });
  get("logout").addEventListener("click",async () => {
    try {
      await flush();
      await authApi.signOut(auth);
    } catch {
      status("Sign-out could not finish. Try again.");
    }
  });
  authApi.onAuthStateChanged(auth,async user => {
    account = undefined;
    generation++;
    const attempt = generation;
    for (const stop of reportStop) stop();
    reportStop = [];
    get("report").replaceChildren();
    get("worlds").replaceChildren();
    dashboard.hidden = true;
    lesson.hidden = true;
    theme.show();
    frame.removeAttribute("src");
    subjectOpen = undefined;
    navigation.show();
    get("logout").hidden = !user;
    get("setup").hidden = true;
    login.hidden = !!user;
    if (!user) {
      status("");
      subjects.forEach(subject => {
        localStorage.removeItem(subject.key);
        clearTrackedEvents(subject.id);
      });
      return;
    }
    try {
      const member = (await dbApi.getDoc(dbApi.doc(db,"members",user.uid))).data();
      if (attempt !== generation) return;
      if (!member?.household || !["learner","parent"].includes(member.role)) {
        status("This account needs to be linked to the family by the administrator.");
        return;
      }
      account = {uid:user.uid, ...member};
      get("launchTitle").textContent = member.role === "learner" ? "What shall we learn, Hamdaan?" : "Hamdaan’s learning activity";
      get("parent-report").hidden = member.role !== "parent";
      get("learner-prompt").hidden = member.role !== "learner";
      if (member.role === "learner") for (const subject of subjects) {
        const button = element("button",null,"world");
        button.style.setProperty("--accent",subject.color);
        const heading = element("span",null,"world-heading");
        const icon = element("span",subject.icon,"icon");
        icon.setAttribute("aria-hidden","true");
        heading.append(icon,element("strong",subject.name));
        button.append(heading,element("span","›","launch-arrow"));
        button.addEventListener("click",() => openSubject(subject));
        get("worlds").append(button);
      }
      showHome();
      status("");
      renderReport();
      schedule();
    } catch {
      if (attempt === generation) status("Account access could not be verified. Check your connection.");
    }
  });
}

const localPreview = ["127.0.0.1","localhost"].includes(location.hostname)
  && new URLSearchParams(location.search).has("preview");
if (localPreview) {
  import("./preview.js").then(module => module.startPreview(subjects))
    .catch(() => status("The local preview could not start."));
} else {
  start().catch(() => status("The sign-in service could not start. Check your connection and Firebase setup."));
}
