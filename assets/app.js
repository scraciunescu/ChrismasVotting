(function () {
  const C = window.VOTE_CONFIG, API = window.VoteAPI;
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const CATS = {
    food:   { title: "🍽️ Mâncare",           list: C.FOOD },
    drinks: { title: "🍷 Băuturi alcoolice", list: C.DRINKS }
  };
  const state = { email: "", food: new Set(), drinks: new Set(), cat: null };
  const emailRe = new RegExp("^[a-z]+(?:-[a-z]+)*(?:\\.[a-z]+(?:-[a-z]+)*)+@" + C.EMAIL_DOMAIN.replace(/\./g, "\\.") + "$");

  $$(".dom").forEach(e => e.textContent = C.EMAIL_DOMAIN);
  $("#deadline").textContent = C.DEADLINE_TEXT || "";
  if (API.demo) $("#demoNote").classList.remove("hide");

  // previzualizare poze pe cardurile de categorie
  Object.keys(CATS).forEach(k => {
    $(`[data-pics="${k}"]`).innerHTML = CATS[k].list.slice(0, 3).map(o => `<img src="${o.img}" alt="">`).join("");
  });

  function show(id, step) {
    ["#step1", "#step2", "#step3", "#stepDone", "#stepAlready"].forEach(s => $(s).classList.toggle("hide", s !== id));
    $$(".steps .s").forEach(el => {
      const n = +el.dataset.step;
      el.classList.toggle("on", n === step);
      el.classList.toggle("done", step && n < step || step === 4);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const names = (cat, set) => CATS[cat].list.filter(o => set.has(o.id)).map(o => o.name);

  function refreshSummary() {
    ["food", "drinks"].forEach(k => {
      const n = state[k].size, b = $(`[data-count="${k}"]`);
      b.textContent = n ? `${n} ${n === 1 ? "opțiune bifată" : "opțiuni bifate"} ✓` : "nimic bifat";
      b.classList.toggle("ok", n > 0);
    });
    const f = names("food", state.food), d = names("drinks", state.drinks);
    $("#summary").innerHTML =
      `<div><b>Mâncare:</b> ${f.length ? f.join(", ") : "<i>–</i>"}</div>` +
      `<div><b>Băuturi:</b> ${d.length ? d.join(", ") : "<i>–</i>"}</div>`;
    $("#submitBtn").disabled = !(f.length || d.length);
  }

  // PAS 1 – email
  $("#emailForm").addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("#email").value.trim().toLowerCase();
    const err = $("#emailErr"), btn = $("#emailBtn");
    err.textContent = "";
    if (!emailRe.test(email)) { err.textContent = `Adresa trebuie să fie de forma nume.prenume@${C.EMAIL_DOMAIN}`; return; }
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Verific…';
    try {
      const r = await API.check(email);
      if (!r.ok) throw new Error(r.error || "Eroare");
      state.email = email;
      $$(".whoEmail").forEach(x => x.textContent = email);
      if (r.voted) { show("#stepAlready", 1); return; }
      refreshSummary(); show("#step2", 2);
    } catch (ex) {
      err.textContent = "Nu am putut verifica adresa: " + ex.message + ". Încearcă din nou.";
    } finally { btn.disabled = false; btn.textContent = "Continuă →"; }
  });

  $$(".changeEmail").forEach(a => a.addEventListener("click", e => {
    e.preventDefault(); state.food.clear(); state.drinks.clear(); $("#email").value = ""; show("#step1", 1); $("#email").focus();
  }));

  // PAS 2 – alegere secțiune
  $$(".cat").forEach(b => b.addEventListener("click", () => openCat(b.dataset.cat)));

  // PAS 3 – bifare opțiuni
  function openCat(cat) {
    state.cat = cat;
    const other = cat === "food" ? "drinks" : "food";
    $("#catTitle").textContent = CATS[cat].title;
    $("#otherBtn").textContent = `Continuă la ${other === "food" ? "Mâncare" : "Băuturi"} →`;
    $("#otherBtn").onclick = () => openCat(other);
    $("#optGrid").innerHTML = CATS[cat].list.map(o => `
      <label class="opt${state[cat].has(o.id) ? " sel" : ""}">
        <img src="${o.img}" alt="${o.name}" loading="lazy">
        <div class="name"><input type="checkbox" value="${o.id}"${state[cat].has(o.id) ? " checked" : ""}><span class="box"></span>${o.name}</div>
      </label>`).join("");
    $$("#optGrid input").forEach(i => i.addEventListener("change", () => {
      i.checked ? state[cat].add(i.value) : state[cat].delete(i.value);
      i.closest(".opt").classList.toggle("sel", i.checked);
    }));
    show("#step3", 3);
  }
  $("#backBtn").addEventListener("click", () => { refreshSummary(); show("#step2", 2); });

  // Trimitere vot
  $("#submitBtn").addEventListener("click", async () => {
    const btn = $("#submitBtn"), err = $("#submitErr");
    err.textContent = "";
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Se trimite…';
    try {
      const r = await API.vote(state.email, [...state.food], [...state.drinks]);
      if (!r.ok) {
        if (r.error === "already_voted") { show("#stepAlready", 1); return; }
        throw new Error(r.message || r.error || "Eroare");
      }
      const f = names("food", state.food), d = names("drinks", state.drinks);
      const chips = a => a.length ? `<div class="chips">${a.map(x => `<span class="chip">${x}</span>`).join("")}</div>` : "<div class='sub'>–</div>";
      $("#doneSummary").innerHTML = `<h3>Mâncare</h3>${chips(f)}<h3>Băuturi</h3>${chips(d)}`;
      $("#doneMail").innerHTML = r.mailSent === false
        ? "Rezumatul selecțiilor tale este mai jos."
        : `Ți-am trimis rezumatul pe <b>${state.email}</b>.`;
      show("#stepDone", 4);
    } catch (ex) {
      err.textContent = "Votul nu a putut fi trimis: " + ex.message;
      btn.disabled = false;
    } finally { if (!btn.disabled) btn.textContent = "Trimite votul 🎁"; }
  });

  show("#step1", 1);
})();
