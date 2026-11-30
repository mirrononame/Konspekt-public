"use strict";
// ============================================================ 2.4: «Проєкт» (вкладка предмета)
// Етапи з датами, одна актуальна версія кожного файлу. 2.7: працюємо в чаті Claude (chat.js), кроки через чергу — запасний шлях.
// Підключається перед app.js; помічники ($, GET, icon…) використовуються лише під час виклику.

function projectHtml(sid, P, C) {
  const url = (area, f, dl) => `/api/subjects/${enc(sid)}/project/file/${area}/${f.split("/").map(encodeURIComponent).join("/")}${dl ? "?download=1" : ""}`;
  if (!P.exists) return `<div class="card pad"><h3 style="margin-top:0">${icon("grad")} Почати проєкт</h3>
    <p class="small muted" style="margin-top:0">Проєкт живе тут, а не в записі однієї зустрічі. Етапи з датами, <b>один крок за раз</b> (що зробити, як перевірити, що надіслати), одна актуальна версія кожного файлу — старі переносяться у «Версії» самі.</p>
    <div class="btn-row"><input class="input" id="pj-title" placeholder="Назва проєкту" style="flex:1;min-width:200px"><button class="btn primary" id="pj-create">${icon("plus")} Почати</button></div></div>`;
  const step = P.open_step;
  const curStage = P.stages.find((s) => s.id === P.current_stage && s.status !== "done");
  const stepCard = P.pending ? `<div class="card pad pj-step"><div class="small">${icon("clock")} Claude готує крок ${P.req.n}${P.req.note ? `: «${esc(P.req.note)}»` : ""}. Поки він працює, нові запити по проєкту не приймаються — щоб не було двох версій.</div>
      <div class="btn-row" style="margin-top:8px"><button class="btn ghost sm" id="pj-cancel">Скасувати запит</button></div></div>`
    : step ? `<div class="card pad pj-step"><div class="pj-step-h"><span class="badge">Крок ${step.n}</span><b>${esc(step.title)}</b>${step.minutes ? `<span class="small muted">≈ ${step.minutes} хв</span>` : ""}</div>
      <div class="md">${renderMarkdown(step.md)}</div>
      ${step.check ? `<div class="callout info" style="margin-top:10px">${icon("check")}<div class="c-body small"><b>Як перевірити:</b> ${esc(step.check)}</div></div>` : ""}
      ${step.send_back.length ? `<div class="small" style="margin-top:8px"><b>Надішли назад</b> (у «Мої робочі»): ${step.send_back.map(esc).join(", ")}</div>` : ""}
      <div class="btn-row" style="margin-top:10px"><button class="btn primary sm" data-pjdone="${step.n}">${icon("check")} Зроблено</button><button class="btn sm" data-pjup="work">${icon("upload")} Надіслати результат</button></div></div>`
    : `<div class="card"><div class="empty">${icon("check")}<b>${P.steps.length ? "Усі кроки зроблені" : "Кроків ще немає"}</b><span class="small">Попроси наступний крок — Claude дасть один, на 15–60 хв.</span></div></div>`;
  const ask = P.pending ? "" : `<div class="card pad" style="margin-top:10px"><textarea class="input" id="pj-note" style="min-height:56px" placeholder="Що змінилось або що потрібно (необов’язково): «імпорт XMI вдався», «викладач попросив…»"></textarea>
    <div class="btn-row" style="margin-top:8px"><button class="btn primary sm" data-pjask="next">${icon("right")} Наступний крок</button>
      ${step ? `<button class="btn sm" data-pjask="fix">${icon("edit")} Виправити цей крок</button>` : ""}
      <button class="btn ghost sm" data-pjask="stage" title="Лише якщо дуже треба: Claude зробить увесь поточний етап за раз">Увесь етап одразу</button></div>
    ${step && !step.done ? `<div class="small muted" style="margin-top:6px">Спершу заверш крок ${step.n} — так Claude побачить результат і не дублюватиме роботу.</div>` : ""}</div>`;
  const list = (area, files, extra) => files.length ? `<div class="list">${files.map((f) => `<div class="row" style="padding:8px 2px"><div class="body"><div class="title">${esc(f.name)}</div><div class="meta">${fmtSize(f.size)} · ${relTime(f.mtime)}</div></div>
      <div class="right"><a class="btn sm" href="${url(area, f.name)}" target="_blank">${icon("external")}</a><a class="btn ghost icon sm" href="${url(area, f.name, 1)}" title="Завантажити">${icon("download")}</a>${extra ? extra(f) : ""}</div></div>`).join("")}</div>` : `<div class="small muted">Порожньо</div>`;
  const F = P.files;
  // 3.0: етапи як сходинки — здані одним рядком, поточний розгорнутий з «Працювати з Claude», далі — сірим
  const journal = (C && C.journal) || [];
  const known = [...P.stages.filter((s) => s.status === "done").map((s) => s.title || s.id), ...F.current.map((f) => f.name)].slice(0, 6);
  const chips = known.length ? `<div class="v3-known"><div class="label-t">Claude уже знає</div><div class="v3-chips">${known.map((k) => `<span>${esc(k)}</span>`).join("")}</div></div>` : "";
  const work = `<div class="btn-row"><button class="btn primary lg" data-pjchat>${icon("sparkles")} Працювати з Claude</button>`;
  const stageRow = (s) => {
    const due = s.due ? fmtDate(s.due.slice(0, 10)) : "";
    if (s.status === "done") return `<li class="v3-li done"><span class="v3-dot ok">${icon("check")}</span><div><b>${esc(s.title || s.id)}</b><div class="small muted">здано${due ? ` · термін був ${due}` : ""}</div></div>
      <button class="btn ghost sm" data-pjstage="${esc(s.id)}" data-pjdoneflag="1" title="Повернути етап у роботу">↺</button></li>`;
    if (s === curStage) return `<li class="v3-li"><span class="v3-dot cur">${icon("right")}</span><section class="card pad v3-step cur" aria-label="Поточний етап">
      <div class="label-t accent">Зараз${due ? ` · до ${due}` : ""}</div><h2>${esc(s.title || s.id)}</h2>
      ${s.goal || s.requirements ? `<div class="md">${renderMarkdown(String(s.goal || s.requirements))}</div>` : ""}
      ${journal[0] ? `<div class="small muted">${icon("clock")} Останній чат: <b>${esc(journal[0].title)}</b></div><div class="md small">${renderMarkdown(journal[0].body || "")}</div>` : ""}
      ${chips}${work}<button class="btn lg" data-pjstagedone="${esc(s.id)}">${icon("check")} Етап здано</button></div></section></li>`;
    return `<li class="v3-li next"><span class="v3-dot">·</span><div>${esc(s.title || s.id)}${due ? `<span class="small muted"> · ${due}</span>` : ""}</div>
      <button class="btn ghost sm" data-pjstage="${esc(s.id)}" title="Зробити поточним">${icon("right")}</button></li>`;
  };
  const path = P.stages.length ? `<ol class="v3-steps">${P.stages.map(stageRow).join("")}</ol>`
    : `<section class="card pad v3-step cur"><div class="label-t accent">Початок</div><h2>Склади план етапів</h2>
      <p class="muted">Кинь вимоги викладача у «Файли» праворуч і попроси Claude розбити проєкт на етапи з датами.</p>${chips}${work}</div></section>`;
  const fileRow = (area, f, tag) => `<a class="v3-file" href="${url(area, f.name)}" target="_blank">${icon("file")}<span>${esc(f.name)}</span><small>${tag}</small></a>`;
  return `<div class="v3-cols">
    <div class="v3-main">
      <h2 style="margin:0 0 12px">${esc(P.title)}</h2>
      ${path}
      ${P.pending || (step && !step.done) ? stepCard : ""}
      <details class="lsec"><summary>${icon("list")} <b>Кроки через чергу Claude Code</b> <span class="small muted">запасний спосіб</span></summary>${P.pending || (step && !step.done) ? "" : stepCard}${ask}</details>
      ${journal.length > 1 ? `<details class="lsec"><summary>${icon("clock")} <b>Журнал чатів</b><span class="cnt">${journal.length}</span></summary>${journal.map((e) => `<div class="chat-j"><b>${esc(e.title)}</b><div class="md small">${renderMarkdown(e.body || "")}</div></div>`).join("")}</details>` : ""}
      ${P.changelog.length ? `<details class="lsec"><summary>${icon("clock")} <b>Журнал змін</b></summary>${P.changelog.map((c) => `<div class="small"><span class="muted">${esc(new Date(c.at).toLocaleString("uk-UA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</span> ${esc(c.text)}</div>`).join("")}</details>` : ""}
    </div>
    <aside class="v3-aside">
      <section class="card pad v3-side"><h3>Файли</h3>
        ${F.current.map((f) => fileRow("current", f, "актуальне")).join("")}
        ${F.work.map((f) => `<div class="v3-file-row">${fileRow("work", f, "моє")}<button class="btn ghost sm" data-pjpromote="${esc(f.name)}" title="Зробити актуальним (для здачі)">${icon("check")}</button></div>`).join("")}
        ${!F.current.length && !F.work.length ? `<div class="small muted">Поки порожньо</div>` : ""}
        <button class="btn v3-add" data-pjadd>${icon("plus")} Додати файл</button>
        ${F.versions.length ? `<details><summary class="small" style="cursor:pointer">Попередні версії (${F.versions.length})</summary>${F.versions.map((f) => fileRow("versions", f, "стара")).join("")}</details>` : ""}
      </section>
    </aside>
    <input type="file" id="pj-file" hidden multiple>
  </div>`;
}

function bindProject(sid, after) {
  const base = `/api/subjects/${enc(sid)}/project`;
  const go = async (p) => { try { await p; after(); } catch (e) { handleErr(e); } };
  $("#pj-create") && ($("#pj-create").onclick = () => go(POST(base, { title: $("#pj-title").value })));
  $("#pj-cancel") && ($("#pj-cancel").onclick = () => go(DEL(`${base}/step`)));
  $$("[data-pjask]").forEach((b) => (b.onclick = async () => {
    const kind = b.dataset.pjask;
    if (kind === "stage" && !(await confirmBox("Увесь етап одразу?", "Claude зробить усі кроки поточного етапу за раз. Так легше заплутатися у версіях — краще по одному кроку.", "Так, увесь етап"))) return;
    go(POST(`${base}/step`, { kind, note: $("#pj-note")?.value || "" }).then(() => toast("Запит у черзі Claude", "info")));
  }));
  $$("[data-pjdone]").forEach((b) => (b.onclick = () => go(POST(`${base}/step/${b.dataset.pjdone}/done`, { done: true }))));
  $$("[data-pjundo]").forEach((b) => (b.onclick = () => go(POST(`${base}/step/${b.dataset.pjundo}/done`, { done: false }))));
  $$("[data-pjstage]").forEach((b) => (b.onclick = async () => {
    if (b.classList.contains("done") || b.dataset.pjdoneflag) {  // здано помилково — повернути
      if (await confirmBox("Етап ще не здано?", "Повернути етап у роботу?", "Так, повернути")) go(POST(`${base}/stage-done`, { stage: b.dataset.pjstage, done: false }));
      return;
    }
    go(POST(`${base}/stage`, { stage: b.dataset.pjstage }));
  }));
  $$("[data-pjstagedone]").forEach((b) => (b.onclick = async () => {
    if (!(await confirmBox("Етап здано?", "Наступний крок Claude робитиме вже для наступного етапу.", "Так, здано"))) return;
    go(POST(`${base}/stage-done`, { stage: b.dataset.pjstagedone, done: true }).then(() => toast("Етап здано — далі наступний")));
  }));
  $$("[data-pjpromote]").forEach((b) => (b.onclick = async () => {
    if (!(await confirmBox("Зробити актуальним?", `«${esc(b.dataset.pjpromote)}» стане версією для здачі. Попередня з такою самою назвою перейде у «Версії».`, "Так"))) return;
    go(POST(`${base}/promote`, { name: b.dataset.pjpromote }));
  }));
  $$("[data-pjchat]").forEach((b) => (b.onclick = async () => {  // 3.0: чат з усім, що вже зроблено в проєкті
    const r = await modal({ title: "Працювати з Claude", okText: "Скопіювати запит", body: `<p class="small muted" style="margin-top:0">Запит відкриє чат з етапами, файлами й журналом минулих чатів. Встав його в новий чат проєкту «Конспект» у Cowork.</p>
      <div class="field"><label>Що треба зараз (необов'язково)</label><textarea class="input" name="note" placeholder="Напр.: викладач попросив змінити діаграму PU"></textarea></div>` });
    if (!r) return;
    try {
      const C = await POST(`/api/chat/project/${enc(sid)}`, { note: r.note || "" });
      await copyText(C.prompt, "");
      if (!S.state.remote_client) POST("/api/open-claude").catch(() => {});
      toast("Запит скопійовано — встав його в новий чат проєкту «Конспект»", "ok", 4500);
    } catch (e) { handleErr(e); }
  }));
  $$("[data-pjadd]").forEach((b) => (b.onclick = async () => {
    const r = await modal({ title: "Додати файл", okText: "Вибрати файл", body: `<div class="field"><label>Куди</label><select class="input" name="area">
      <option value="work">Мої робочі (правлю сам)</option><option value="current">Актуальне — версія для здачі</option></select></div>` });
    if (r) { const f = $("#pj-file"); f.dataset.area = r.area; f.click(); }
  }));
  const fi = $("#pj-file");
  $$("[data-pjup]").forEach((b) => (b.onclick = () => { fi.dataset.area = b.dataset.pjup; fi.click(); }));
  if (fi) fi.onchange = async () => {
    for (const f of fi.files) {
      const fd = new FormData(); fd.append("file", f); fd.append("area", fi.dataset.area || "work");
      try { await api(`${base}/files`, { method: "POST", body: fd }); toast(`Завантажено: ${esc(f.name)}`); } catch (e) { handleErr(e); }
    }
    fi.value = ""; after();
  };
}

// зустріч проєкту (тип P): файли й кроки — на сторінці предмета
function projectMeetingBox(L) {
  if (!L.project_meeting) return "";
  return `<div class="callout info" style="margin-top:14px">${icon("grad")}<div class="c-body"><div class="c-title">Це зустріч проєкту</div>
    Тут — лише конспект зустрічі. Етапи, файли й робота в чаті — у <a href="#/subject/${enc(L.subject_id)}?tab=project">Предмет → Проєкт</a>.</div></div>`;
}
