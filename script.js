const $ = id => document.getElementById(id);
let text = "Practice makes progress. Keep your eyes on the screen, relax your shoulders, and let your fingers find a steady rhythm. Accuracy comes first, and speed will follow. A calm typist makes fewer mistakes than a rushed one, so breathe and type each word with care.";
let timer = null, end = 0, limit = 60, done = false;

function reset(){
  clearInterval(timer); timer = null; done = false;
  limit = Math.min(3600, Math.max(5, Math.round(+$("time").value) || 60));
  $("time").value = limit; $("left").textContent = limit;
  $("wpm").textContent = 0; $("acc").textContent = "100%"; $("msg").textContent = "";
  $("input").value = ""; $("input").disabled = false;
  $("passage").replaceChildren(...[...text].map(c => {
    const s = document.createElement("span"); s.textContent = c; return s;
  }));
  $("passage").firstChild.className = "cur";
  $("passage").scrollTop = 0;
}

function score(){
  const typed = $("input").value, spans = $("passage").children;
  let right = 0;
  for (let i = 0; i < spans.length; i++){
    const hit = typed[i] === text[i];
    spans[i].className = i < typed.length ? (hit ? "ok" : "bad") : i === typed.length ? "cur" : "";
    if (i < typed.length && hit) right++;
  }
  const seconds = Math.max(1, limit - Math.max(0, end - Date.now()) / 1000);
  $("wpm").textContent = Math.round(right / 5 / (seconds / 60));
  $("acc").textContent = (typed.length ? Math.round(right / typed.length * 100) : 100) + "%";
  const cur = spans[typed.length];
  if (cur) $("passage").scrollTop = cur.offsetTop - 60;
}

function finish(reason){
  score(); clearInterval(timer); done = true;
  $("input").disabled = true; $("msg").textContent = reason;
  $("player").pause();
}

$("input").addEventListener("input", () => {
  if (done) return;
  if (!timer){
    end = Date.now() + limit * 1000;
    if ($("player").src) $("player").play().catch(() => {});
    timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      $("left").textContent = left;
      if (!left) finish("Time’s up."); else score();
    }, 200);
  }
  score();
  if ($("input").value.length >= text.length) finish("You finished the text.");
});
$("restart").onclick = () => { reset(); $("input").focus(); };
$("time").onchange = reset;

$("textFile").onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  const content = (await file.text()).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().slice(0, 5000);
  e.target.value = "";
  if (!content){ $("msg").textContent = "That file has no text. Choose a .txt file with words in it."; return; }
  text = content; reset();
  $("msg").textContent = "Loaded " + file.name;
};
$("musicFile").onchange = e => {
  const file = e.target.files[0]; if (!file) return;
  if ($("player").src) URL.revokeObjectURL($("player").src);
  $("player").src = URL.createObjectURL(file);
  $("player").hidden = false;
  $("msg").textContent = "Music loaded. It plays when you start typing.";
};

// Reaction test
let state = "idle", wait, shown, best = Infinity;
function pad(cls, label){ $("pad").className = cls; $("pad").textContent = label; }
function press(){
  if (state === "idle"){
    state = "wait"; pad("wait", "Wait for green…");
    wait = setTimeout(() => { state = "go"; pad("go", "Tap now!"); shown = performance.now(); }, 1500 + Math.random() * 3500);
  } else if (state === "wait"){
    clearTimeout(wait); state = "idle"; pad("", "Too soon. Tap to try again.");
  } else {
    const ms = Math.round(performance.now() - shown);
    best = Math.min(best, ms); state = "idle";
    pad("", ms + " ms. Tap to go again.");
    $("best").textContent = "Best: " + best + " ms";
  }
}
$("pad").addEventListener("pointerdown", press);
$("pad").addEventListener("keydown", e => {
  if ((e.key === " " || e.key === "Enter") && !e.repeat){ e.preventDefault(); press(); }
});

function show(typing){
  $("typing").hidden = !typing; $("reaction").hidden = typing;
  $("tabType").setAttribute("aria-pressed", typing);
  $("tabReact").setAttribute("aria-pressed", !typing);
  clearTimeout(wait); state = "idle"; pad("", "Tap to start");
  if (!typing && timer && !done) reset();
}
$("tabType").onclick = () => show(true);
$("tabReact").onclick = () => show(false);
reset();
