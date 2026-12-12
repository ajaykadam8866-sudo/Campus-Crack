// ===== Helpers =====
const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const esc = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const lines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.add("hidden"), 2200);
}

// ===== Navigation =====
function showTab(name) {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === name));
  window.scrollTo(0, 0);
}
document.querySelectorAll(".nav-btn").forEach(b => b.addEventListener("click", () => showTab(b.dataset.tab)));
document.addEventListener("click", e => {
  const go = e.target.closest("[data-go]");
  if (go) showTab(go.dataset.go);
});

function showBest() {
  const b = store.get("cc_best");
  $("bestScore").textContent = b ? `🏆 Best score: ${b.score}/${b.total} (${b.cat})` : "";
}
showBest();

// ===== Aptitude quiz =====
let quiz = [], current = 0, score = 0, quizCat = "all";
const shuffle = a => [...a].sort(() => Math.random() - 0.5);

function startQuiz(cat) {
  quizCat = cat;
  quiz = shuffle(cat === "all" ? QUESTIONS : QUESTIONS.filter(q => q.cat === cat));
  current = 0; score = 0;
  $("quizStart").classList.add("hidden");
  $("quizResult").classList.add("hidden");
  $("quizBox").classList.remove("hidden");
  renderQuestion();
}

function renderQuestion() {
  const item = quiz[current];
  $("quizBar").style.width = (current / quiz.length * 100) + "%";
  $("quizProgress").textContent = `Question ${current + 1} of ${quiz.length} · Score ${score}`;
  $("quizQuestion").textContent = item.q;
  $("quizExplain").textContent = "";
  $("quizNext").classList.add("hidden");
  $("quizOptions").innerHTML = "";
  item.options.forEach((opt, i) => {
    const b = document.createElement("button");
    b.className = "option"; b.textContent = opt;
    b.onclick = () => answer(i);
    $("quizOptions").appendChild(b);
  });
}

function answer(i) {
  const item = quiz[current];
  const btns = $("quizOptions").querySelectorAll(".option");
  btns.forEach(b => b.disabled = true);
  btns[item.answer].classList.add("correct");
  if (i === item.answer) { score++; $("quizExplain").textContent = "✅ Correct! " + item.explain; }
  else { btns[i].classList.add("wrong"); $("quizExplain").textContent = "❌ " + item.explain; }
  $("quizNext").textContent = current === quiz.length - 1 ? "See my score" : "Next question";
  $("quizNext").classList.remove("hidden");
}

$("quizNext").onclick = () => {
  current++;
  if (current < quiz.length) return renderQuestion();
  $("quizBox").classList.add("hidden");
  $("quizResult").classList.remove("hidden");
  const pct = Math.round(score / quiz.length * 100);
  $("quizEmoji").textContent = pct >= 80 ? "🔥" : pct >= 50 ? "💪" : "📚";
  $("quizScore").textContent = `You scored ${score} out of ${quiz.length}`;
  const b = store.get("cc_best");
  if (!b || score / quiz.length > b.score / b.total) {
    store.set("cc_best", { score, total: quiz.length, cat: quizCat === "all" ? "Mixed" : quizCat });
    showBest();
  }
};
$("quizRestart").onclick = () => { $("quizResult").classList.add("hidden"); $("quizStart").classList.remove("hidden"); };
document.querySelectorAll("#quizStart .big-btn").forEach(b => b.onclick = () => startQuiz(b.dataset.cat));

// ===== Interview prep =====
function renderPrep(type) {
  if (type === "Rounds") {
    $("prepHint").textContent = "What happens in each round of a campus drive";
    $("prepList").innerHTML = GUIDES.map(g =>
      `<details class="qa"><summary>${g.title}</summary><div><p>${g.text}</p><ul>${g.tips.map(t => `<li>${t}</li>`).join("")}</ul></div></details>`).join("");
  } else {
    $("prepHint").textContent = "Tap a question to see how to answer";
    $("prepList").innerHTML = INTERVIEW.filter(x => x.type === type).map(x =>
      `<details class="qa"><summary>${x.q}</summary><div>${x.a}</div></details>`).join("");
  }
}
document.querySelectorAll("#prep .seg-btn").forEach(b => b.onclick = () => {
  document.querySelectorAll("#prep .seg-btn").forEach(x => x.classList.remove("active"));
  b.classList.add("active"); renderPrep(b.dataset.type);
});
renderPrep("HR");

// ===== Resume builder =====
const form = $("resumeForm");
function renderResume() {
  const d = Object.fromEntries(new FormData(form));
  store.set("cc_resume", d);
  const list = (t, items) => items.length ? `<h4>${t}</h4><ul>${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : "";
  const contact = [d.email, d.phone, d.link].filter(Boolean).map(esc).join(" · ");
  $("resumePreview").innerHTML = `
    <h1>${esc(d.name) || "Your Name"}</h1>
    <p class="contact">${contact || "email · phone · link"}</p>
    ${d.objective ? `<h4>About</h4><p>${esc(d.objective)}</p>` : ""}
    ${list("Education", lines(d.education))}
    ${d.skills ? `<h4>Skills</h4><p>${d.skills.split(",").map(s => esc(s.trim())).filter(Boolean).join(" · ")}</p>` : ""}
    ${list("Projects", lines(d.projects))}
    ${list("Internships", lines(d.experience))}
    ${list("Achievements", lines(d.achievements))}`;
}
function resumeView(view) {
  document.querySelectorAll(".seg-btn.rs").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  form.classList.toggle("hidden", view !== "edit");
  $("resumeView").classList.toggle("hidden", view !== "preview");
  window.scrollTo(0, 0);
}
const savedResume = store.get("cc_resume");
if (savedResume) Object.entries(savedResume).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
form.addEventListener("input", renderResume);
document.querySelectorAll(".seg-btn.rs").forEach(b => b.onclick = () => resumeView(b.dataset.view));
$("toPreview").onclick = () => resumeView("preview");
$("printResume").onclick = () => window.print();
document.querySelector("[data-cv]").onclick = () => { showTab("book"); openBooking("cv"); };
renderResume();

// ===== Services & booking =====
let selected = null, booking = {};

$("serviceList").innerHTML = SERVICES.map(s => `
  <div class="service">
    ${s.tag ? `<span class="tag">${s.tag}</span>` : ""}
    <h3>${s.icon} ${s.name}</h3>
    <div class="price">₹${s.price}</div>
    <ul>${s.points.map(p => `<li>${p}</li>`).join("")}</ul>
    <button class="btn full" data-book="${s.id}">Book now</button>
  </div>`).join("");
document.querySelectorAll("[data-book]").forEach(b => b.onclick = () => openBooking(b.dataset.book));

function openBooking(id) {
  selected = SERVICES.find(s => s.id === id);
  $("sheetTitle").textContent = `${selected.icon} ${selected.name}`;
  $("toPay").textContent = `Continue to pay ₹${selected.price}`;
  $("slotFields").classList.toggle("hidden", id === "cv");
  $("bookError").textContent = "";
  const prev = store.get("cc_student");
  if (prev) ["name", "phone", "email"].forEach(k => { if (!$("bookForm").elements[k].value) $("bookForm").elements[k].value = prev[k] || ""; });
  const dateInput = $("bookForm").elements.date;
  dateInput.min = new Date().toISOString().split("T")[0];
  $("step1").classList.remove("hidden");
  $("step2").classList.add("hidden");
  $("sheet").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}
function closeSheet() { $("sheet").classList.add("hidden"); document.body.style.overflow = ""; }
$("sheetClose").onclick = closeSheet;
$("sheet").onclick = e => { if (e.target.id === "sheet") closeSheet(); };

$("bookForm").onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData($("bookForm")));
  const phone = d.phone.replace(/\D/g, "");
  if (!d.name.trim()) return $("bookError").textContent = "Please enter your name.";
  if (phone.length < 10) return $("bookError").textContent = "Please enter a valid 10-digit mobile number.";
  if (selected.id !== "cv" && !d.date) return $("bookError").textContent = "Please pick a preferred date.";
  booking = { ...d, phone, service: selected.name, serviceId: selected.id, price: selected.price };
  store.set("cc_student", { name: d.name, phone, email: d.email });
  showPayment();
};

function upiLink() {
  const enc = s => encodeURIComponent(s).replace(/%40/g, "@");
  return `upi://pay?pa=${enc(CONFIG.UPI_ID)}&pn=${enc(CONFIG.PAYEE_NAME)}&am=${selected.price.toFixed(2)}&cu=INR&tn=${enc("Campus Crack " + selected.name)}`;
}

function showPayment() {
  $("step1").classList.add("hidden");
  $("step2").classList.remove("hidden");
  $("payTitle").textContent = `${selected.icon} ${selected.name}`;
  $("payAmount").textContent = `₹${selected.price}`;
  $("upiBtn").href = upiLink();
  $("upiText").textContent = CONFIG.UPI_ID;
  $("utr").value = ""; $("payError").textContent = "";

  $("qr").innerHTML = "";
  if (typeof QRCode !== "undefined") {
    new QRCode($("qr"), { text: upiLink(), width: 180, height: 180 });
  } else {
    $("qr").parentElement.classList.add("hidden");
  }

  const card = CONFIG.RAZORPAY_LINKS[selected.id];
  $("cardBtn").classList.toggle("hidden", !card);
  if (card) $("cardBtn").href = card;
}

$("copyUpi").onclick = () => {
  const done = () => toast("UPI ID copied");
  if (navigator.clipboard) navigator.clipboard.writeText(CONFIG.UPI_ID).then(done).catch(() => toast(CONFIG.UPI_ID));
  else toast(CONFIG.UPI_ID);
};

$("confirmBtn").onclick = () => {
  const utr = $("utr").value.trim();
  if (utr.length < 6) return $("payError").textContent = "Please enter the transaction ID from your UPI app.";
  booking.utr = utr;
  booking.bookedOn = new Date().toLocaleString("en-IN");

  const msg = [
    `Hello! I've booked *${booking.service}* (₹${booking.price}) on Campus Crack.`,
    ``,
    `Name: ${booking.name}`,
    `Phone: ${booking.phone}`,
    `Email: ${booking.email}`,
    booking.serviceId !== "cv" ? `Preferred: ${booking.date}, ${booking.time}` : `I'll send my CV in this chat.`,
    booking.role ? `Preparing for: ${booking.role}` : "",
    `UPI Transaction ID: ${booking.utr}`
  ].filter(l => l !== "").join("\n");

  const all = store.get("cc_bookings") || [];
  all.unshift(booking); store.set("cc_bookings", all);
  renderBookings();
  closeSheet();
  window.open(`https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank");
  toast("Booking sent! We'll confirm on WhatsApp.");
};

function renderBookings() {
  const all = store.get("cc_bookings") || [];
  $("myBookings").innerHTML = all.length ? `<h3>My bookings</h3>` + all.map(b => `
    <div class="booking">
      <strong>${esc(b.service)}</strong> · ₹${b.price}<br>
      ${b.serviceId !== "cv" ? `${esc(b.date)} · ${esc(b.time)}<br>` : ""}
      <span class="small">Txn: ${esc(b.utr)} · ${esc(b.bookedOn)}</span>
    </div>`).join("") : "";
}
renderBookings();
