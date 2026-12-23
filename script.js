const PHONE = "+19033098227";
const EMAIL = "finneysbbqllc@gmail.com";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);

document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

/* Mobile menu */
const menuBtn = $(".menu-btn");
menuBtn.addEventListener("click", () => {
  const open = $(".links").classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.textContent = open ? "Close" : "Menu";
});

/* Background video and music.
   The video loops from 5s, where the TikTok stamp sits outside the desktop crop.
   The music plays as the page opens, in browsers that allow sound. The corner button
   pauses it and plays it again; clicking elsewhere never starts it. */
const video = $(".hero video");
if (video) {
  const START = 5, VOLUME = .4, FADE = 5, music = $("#music");
  const rewind = () => { video.currentTime = START; };
  const playVideo = () => video.play().catch(() => {});
  /* Fade in from silence over FADE seconds so the music never startles anyone */
  let fader;
  music.addEventListener("play", () => {
    clearInterval(fader);
    music.volume = 0;
    const began = Date.now();
    fader = setInterval(() => {
      const done = Math.min((Date.now() - began) / (FADE * 1000), 1);
      music.volume = VOLUME * done * done;
      if (done === 1) clearInterval(fader);
    }, 50);
  });
  const playMusic = () => music.play().catch(() => {});

  const btn = $(".music-btn");
  const label = () => { btn.textContent = music.paused ? "Play music" : "Pause music"; };
  ["play", "pause"].forEach(t => music.addEventListener(t, label));
  let wanted = true;                           /* false once the visitor presses pause */
  btn.addEventListener("click", () => {
    wanted = music.paused;
    wanted ? playMusic() : music.pause();
  });

  /* If the browser cuts the music off while the page is still settling, start it again */
  music.addEventListener("pause", () => {
    if (wanted && !document.hidden && performance.now() < 8000) setTimeout(() => { if (wanted) playMusic(); }, 250);
  });

  if (video.readyState >= 1) rewind();
  else video.addEventListener("loadedmetadata", rewind, { once: true });
  video.addEventListener("ended", () => { rewind(); playVideo(); });
  if (!calm) playVideo();

  if (!document.hidden) playMusic();

  /* Go quiet when the visitor switches tabs or locks the phone */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) music.pause();
    else if (wanted) playMusic();
  });
}

/* Moving town strip and sliders: repeat the contents once so the loop has no seam */
document.querySelectorAll(".strip-in,.glide .track").forEach(row => {
  if (calm && row.classList.contains("track")) return;
  [...row.children].forEach(child => {
    const copy = child.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    row.append(copy);
  });
});

/* Long reviews: "See more" opens the full text. Cards keep the height of the tallest closed one. */
const sizeCards = () => document.querySelectorAll(".cards .track").forEach(t => {
  t.style.removeProperty("--card-h");
  const h = Math.max(...[...t.children].filter(f => !f.classList.contains("open")).map(f => f.offsetHeight));
  t.style.setProperty("--card-h", h + "px");
});
sizeCards();
addEventListener("resize", sizeCards);
addEventListener("load", sizeCards);
document.addEventListener("click", e => {
  const b = e.target.closest(".more");
  if (!b) return;
  const open = b.closest("figure").classList.toggle("open");
  b.textContent = open ? "See less" : "See more";
  b.setAttribute("aria-expanded", open);
});

/* Sliders: one steady glide. Slows to a stop on hover or focus, and can be dragged or swiped. */
document.querySelectorAll(".glide").forEach(box => {
  const track = $(".track", box);
  const buttons = box.parentElement.querySelectorAll("[data-go]");
  const step = () => track.children[1].offsetLeft - track.children[0].offsetLeft;
  if (calm) {
    buttons.forEach(b => b.addEventListener("click", () => { box.scrollLeft += b.dataset.go * step(); }));
    return;
  }
  const SPEED = 45, LOOP = 100000;              /* pixels per second; length of the timeline */
  const anim = track.animate([{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(-50%,0,0)" }], { duration: LOOP, iterations: Infinity });
  const half = () => track.offsetWidth / 2;
  const shift = px => { anim.currentTime = (((anim.currentTime + px / half() * LOOP) % LOOP) + LOOP) % LOOP; };
  let rate = 1, held = false, resting = 0, dragX = null, coast = 0, slide = 0, last = performance.now();
  const apply = r => { anim.playbackRate = r * SPEED * (LOOP / 1000) / half(); };
  apply(1);
  const visible = new IntersectionObserver(([e]) => e.isIntersecting ? anim.play() : anim.pause());
  visible.observe(box);

  const tick = now => {
    const dt = Math.min(now - last, 50);
    last = now;
    const goal = held || dragX !== null || now < resting || box.querySelector(".open") ? 0 : 1;
    if (Math.abs(goal - rate) > .002) { rate += (goal - rate) * (1 - Math.exp(-dt / 220)); apply(rate); }
    else if (rate !== goal) { rate = goal; apply(rate); }
    if (Math.abs(slide) > .3) { const d = slide * (1 - Math.exp(-dt / 130)); slide -= d; shift(d); }
    if (dragX === null && Math.abs(coast) > .01) { shift(coast * dt); coast *= Math.exp(-dt / 260); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  addEventListener("resize", () => apply(rate));

  box.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") held = true; });
  box.addEventListener("pointerleave", () => { held = false; });
  box.addEventListener("focus", () => { if (box.matches(":focus-visible")) held = true; });
  box.addEventListener("blur", () => { held = false; });
  box.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") slide += step();
    if (e.key === "ArrowLeft") slide -= step();
  });
  let lastMove = 0;
  box.addEventListener("pointerdown", e => {
    if (e.button || e.target.closest(".more")) return;
    dragX = e.clientX; coast = slide = 0; rate = 0; apply(0); lastMove = e.timeStamp;
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove", e => {
    if (dragX === null) return;
    const d = dragX - e.clientX;
    shift(d);
    coast = Math.max(-2, Math.min(2, .7 * d / Math.max(e.timeStamp - lastMove, 1) + .3 * coast));
    dragX = e.clientX; lastMove = e.timeStamp;
  });
  const drop = e => { if (dragX !== null && e.timeStamp - lastMove > 80) coast = 0; dragX = null; };
  box.addEventListener("pointerup", drop);
  box.addEventListener("pointercancel", drop);
  buttons.forEach(b => b.addEventListener("click", () => { coast = 0; slide += b.dataset.go * step(); resting = performance.now() + 4000; }));
});

/* Schedule (dates live in schedule-data.js) */
const dates = $("#dates");
if (dates) {
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  const upcoming = SCHEDULE.filter(s => s.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const add = (parent, tag, text, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  };
  upcoming.forEach(s => {
    const li = document.createElement("li"), d = new Date(s.date + "T12:00");
    const when = add(li, "div", d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), "when");
    add(when, "small", d.toLocaleDateString("en-US", { weekday: "long" }));
    const body = add(li, "div", "");
    add(body, "h3", s.title);
    add(body, "p", [s.time, s.place, s.note].filter(Boolean).join(" · "));
    const map = add(li, "a", "Directions");
    map.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.place);
    map.target = "_blank";
    map.rel = "noopener";
    dates.append(li);
  });
  $("#no-dates").hidden = upcoming.length > 0;
}

/* Catering request: opens the visitor's own text or email app with everything filled in */
const form = $("#request");
if (form) {
  const field = form.elements;
  const q = new URLSearchParams(location.search);
  if (q.has("event")) field.event.value = q.get("event");
  if (field.event.selectedIndex < 0) field.event.value = "";
  form.querySelectorAll("[name=service]").forEach(r => { if (r.value === q.get("service")) r.checked = true; });
  /* Pickup orders don't need an event location */
  const where = () => {
    const pickup = field.service.value === "Pickup";
    $("#where").hidden = pickup;
    field.location.required = !pickup;
  };
  form.addEventListener("change", where);
  where();
  const n = new Date();
  field.date.min = new Date(n - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  form.addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(form), v = k => (f.get(k) || "").trim();
    const list = k => f.getAll(k).join(", ") || "Not sure yet";
    const day = new Date(v("date") + "T12:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const time = v("time") ? new Date("2000-01-01T" + v("time")).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "Not sure yet";
    const msg = [
      "Catering request for Finney's BBQ", "",
      "Name: " + v("name"), "Phone: " + v("phone"), "Event: " + v("event"),
      "Date: " + day, "Time: " + time, ...(v("service") === "Pickup" ? [] : ["Location: " + v("location")]), "Guests: " + v("people"),
      "Meats: " + list("meats"), "Sides: " + list("sides"), "Service: " + v("service"),
      ...(v("notes") ? ["Notes: " + v("notes")] : [])
    ].join("\n");
    const body = encodeURIComponent(msg.replace(/\r?\n/g, "\r\n"));
    $("#summary").value = msg;
    $(".sent").hidden = false;
    location.href = e.submitter && e.submitter.value === "email"
      ? `mailto:${EMAIL}?subject=${encodeURIComponent("Catering request: " + v("event") + ", " + day)}&body=${body}`
      : `sms:${PHONE}?&body=${body}`;
  });

  $("#copy").addEventListener("click", async e => {
    const btn = e.currentTarget, box = $("#summary");
    try { await navigator.clipboard.writeText(box.value); }
    catch { box.select(); document.execCommand("copy"); }
    btn.textContent = "Copied";
  });
}
