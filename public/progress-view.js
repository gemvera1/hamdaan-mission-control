const progressKeys = {
  islamic:"noorquest.v2",
  urdu:"wordgarden_urdu_v11",
  math:"g3_math_explorer_stats_v1",
  science:"wonderlab_g3_science_state_v1"
};
function storedProgress(id) {
  try { return JSON.parse(localStorage.getItem(progressKeys[id]) || "{}"); }
  catch { return {}; }
}
const countLabel = (count,singular,plural=singular+"s") => count+" "+(count===1?singular:plural);
function savedProgress(id,state) {
  if (id === "islamic") {
    const lessons = Object.values(state.prog || {});
    const started = lessons.filter(lesson => ["learn","quiz","fill","recall","star"].some(step => lesson[step])).length;
    const completed = lessons.filter(lesson => ["learn","quiz","fill","recall","star"].every(step => lesson[step])).length;
    const mastered = Object.values(state.stars || {}).filter(stars => stars>=2).length;
    return started || mastered ? [countLabel(started,"lesson worked on","lessons worked on"),
      countLabel(completed,"lesson completed","lessons completed"),countLabel(mastered,"chapter challenge at 2+ stars","chapter challenges at 2+ stars")] : [];
  }
  if (id === "urdu") {
    const words = state.profiles?.son?.words || [];
    const recalled = words.filter(word => word.stage > 0 || word.streak > 0).length;
    const bloom = words.filter(word => word.stage >= 3).length;
    return recalled ? [countLabel(recalled,"word with recall progress","words with recall progress"),
      countLabel(bloom,"word at Full Bloom","words at Full Bloom")] : [];
  }
  if (id === "math") {
    return state.solved || state.stars ? [countLabel(state.solved || 0,"answer correct","answers correct"),
      countLabel(state.stars || 0,"star earned","stars earned")] : [];
  }
  if (id === "science") {
    const active = new Set([...Object.entries(state.stageDone || {}),...Object.entries(state.tasksDone || {})]
      .filter(([,stages]) => Object.values(stages || {}).some(Boolean)).map(([chapter]) => chapter));
    const experiments = Object.values(state.stageDone || {}).filter(stages => stages?.poe).length;
    const activities = Object.values(state.tasksDone || {}).reduce((total,tasks)=>total+Object.values(tasks || {}).filter(Boolean).length,0);
    const mastered = Object.values(state.stars || {}).filter(stars => stars>=2).length;
    return active.size || mastered ? [countLabel(active.size,"chapter worked on","chapters worked on"),
      countLabel(experiments,"experiment completed","experiments completed"),
      countLabel(activities,"activity completed","activities completed"),countLabel(mastered,"chapter challenge at 2+ stars","chapter challenges at 2+ stars")] : [];
  }
  return [];
}
export function progressSection(subject, day) {
  const section = document.createElement("section");
  section.className = "activity-group";
  const state = storedProgress(subject.id);
  const heading = document.createElement("h3");
  heading.textContent = subject.name;
  const totals = document.createElement("p");
  totals.className = "progress-totals";
  const summary = savedProgress(subject.id,state);
  totals.textContent = summary.length ? summary.join(" · ") : "No saved milestones in this browser yet.";
  const dayHeading = document.createElement("h4");
  dayHeading.textContent = "Activity on "+day;
  const eventKey = "mission-control.activity." + subject.id + "." + day;
  let events = [];
  try { events = Object.values(JSON.parse(localStorage.getItem(eventKey) || "{}")); }
  catch {}
  const daily = document.createElement(events.length ? "ul" : "p");
  if (!events.length) daily.textContent = "No dated activity for this day.";
  for (const event of events.sort((a,b) => b.at-a.at)) {
    const row = document.createElement("li");
    const topic = document.createElement("bdi");
    topic.textContent = event.topic;
    row.append(topic,document.createTextNode(" · " + event.result));
    daily.append(row);
  }
  section.append(heading,totals,dayHeading,daily);
  if (subject.id === "islamic" && state.time?.[day] > 0) {
    const time = document.createElement("p");
    time.textContent = "Study time recorded: " + Math.round(state.time[day]/60) + " min";
    section.append(time);
  }
  return section;
}
