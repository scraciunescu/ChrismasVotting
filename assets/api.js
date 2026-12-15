// Comunicarea cu backend-ul (Google Apps Script). Dacă API_URL e gol -> mod demo.
(function () {
  const C = window.VOTE_CONFIG;
  const DEMO = !C.API_URL;
  const DEMO_KEY = "xmasVoteDemo";

  function demoStore() { try { return JSON.parse(localStorage.getItem(DEMO_KEY) || "[]"); } catch (e) { return []; } }
  function demoSave(v) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(v)); } catch (e) {} }

  async function get(params) {
    const url = C.API_URL + "?" + new URLSearchParams(params).toString();
    const r = await fetch(url, { method: "GET", redirect: "follow" });
    if (!r.ok) throw new Error("Eroare server (" + r.status + ")");
    return r.json();
  }
  async function post(body) {
    // text/plain evită preflight-ul CORS, pe care Apps Script nu îl suportă
    const r = await fetch(C.API_URL, {
      method: "POST", redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error("Eroare server (" + r.status + ")");
    return r.json();
  }

  window.VoteAPI = {
    demo: DEMO,
    async check(email) {
      if (DEMO) return { ok: true, voted: demoStore().some(v => v.email === email) };
      return get({ action: "check", email });
    },
    async vote(email, food, drinks) {
      if (DEMO) {
        const all = demoStore();
        if (all.some(v => v.email === email)) return { ok: false, error: "already_voted" };
        all.push({ email, food, drinks, ts: new Date().toISOString() });
        demoSave(all);
        return { ok: true, mailSent: false };
      }
      return post({ action: "vote", email, food, drinks });
    },
    async report(key) {
      if (DEMO) return { ok: true, votes: demoStore() };
      return get({ action: "report", key });
    }
  };
})();
