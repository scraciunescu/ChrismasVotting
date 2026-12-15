(function () {
  const C = window.VOTE_CONFIG, API = window.VoteAPI;
  const $ = s => document.querySelector(s);
  let key = "", votes = [];
  try { key = sessionStorage.getItem("xmasKey") || ""; } catch (e) {}

  const nameOf = (list, id) => (list.find(o => o.id === id) || { name: id }).name;
  const fmt = ts => { const d = new Date(ts); return isNaN(d) ? ts : d.toLocaleString("ro-RO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function tally(list, field) {
    const counts = Object.fromEntries(list.map(o => [o.id, 0]));
    votes.forEach(v => (v[field] || []).forEach(id => { if (id in counts) counts[id]++; }));
    return list.map(o => ({ ...o, n: counts[o.id] })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  }

  function bars(el, title, rows) {
    const total = votes.length || 1, max = Math.max(1, ...rows.map(r => r.n)), best = Math.max(0, ...rows.map(r => r.n));
    el.innerHTML = `<h3>${title}</h3>` + rows.map((r, i) => `
      <div class="bar${best && r.n === best ? " top" : ""}">
        <img src="${r.img}" alt="">
        <div>
          <div class="t"><span>${best && r.n === best ? "🏆 " : ""}${r.name}</span><span>${r.n} vot${r.n === 1 ? "" : "uri"} · ${Math.round(r.n * 100 / total)}%</span></div>
          <div class="track"><div class="fill" style="width:${r.n * 100 / max}%"></div></div>
        </div>
      </div>`).join("");
  }

  function render() {
    const food = tally(C.FOOD, "food"), drinks = tally(C.DRINKS, "drinks");
    $("#kVoters").textContent = votes.length;
    const lead = r => r[0] && r[0].n ? r.filter(x => x.n === r[0].n).map(x => x.name).join(" / ") : "–";
    $("#kFood").textContent = lead(food);
    $("#kDrink").textContent = lead(drinks);
    const last = votes.map(v => v.ts).sort().pop();
    $("#kLast").textContent = last ? fmt(last) : "–";
    bars($("#barsFood"), "🍽️ Mâncare", food);
    bars($("#barsDrinks"), "🍷 Băuturi alcoolice", drinks);
    $("#tbody").innerHTML = votes.slice().sort((a, b) => String(a.ts).localeCompare(String(b.ts))).map((v, i) => `
      <tr><td>${i + 1}</td><td>${esc(fmt(v.ts))}</td><td>${esc(v.email)}</td>
      <td>${(v.food || []).map(id => esc(nameOf(C.FOOD, id))).join(", ") || "–"}</td>
      <td>${(v.drinks || []).map(id => esc(nameOf(C.DRINKS, id))).join(", ") || "–"}</td></tr>`).join("")
      || `<tr><td colspan="5" class="sub">Nu există încă voturi.</td></tr>`;
    $("#updated").textContent = "Actualizat la " + new Date().toLocaleTimeString("ro-RO");
  }

  async function load() {
    const err = $("#keyErr"), btn = $("#keyBtn");
    err.textContent = ""; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Se încarcă…';
    try {
      const r = await API.report(key);
      if (!r.ok) throw new Error(r.error === "unauthorized" ? "Cheie greșită." : (r.message || r.error));
      votes = r.votes || [];
      try { sessionStorage.setItem("xmasKey", key); } catch (e) {}
      $("#login").classList.add("hide"); $("#report").classList.remove("hide");
      render();
    } catch (ex) {
      err.textContent = ex.message;
      $("#login").classList.remove("hide"); $("#report").classList.add("hide");
    } finally { btn.disabled = false; btn.textContent = "Afișează raportul"; }
  }

  $("#keyForm").addEventListener("submit", e => { e.preventDefault(); key = $("#key").value; load(); });
  $("#refreshBtn").addEventListener("click", load);
  $("#csvBtn").addEventListener("click", () => {
    const q = s => '"' + String(s).replace(/"/g, '""') + '"';
    const lines = [["Data", "Email", "Mancare", "Bauturi"].map(q).join(";")];
    votes.forEach(v => lines.push([fmt(v.ts), v.email,
      (v.food || []).map(id => nameOf(C.FOOD, id)).join(", "),
      (v.drinks || []).map(id => nameOf(C.DRINKS, id)).join(", ")].map(q).join(";")));
    lines.push("");
    lines.push([q("Optiune"), q("Categorie"), q("Voturi")].join(";"));
    tally(C.FOOD, "food").forEach(r => lines.push([q(r.name), q("Mancare"), r.n].join(";")));
    tally(C.DRINKS, "drinks").forEach(r => lines.push([q(r.name), q("Bauturi"), r.n].join(";")));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "raport_vot_craciun.csv"; a.click();
  });

  if (API.demo || key) { if (API.demo) key = "demo"; load(); }
})();
