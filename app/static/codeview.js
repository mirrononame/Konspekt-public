// 3.1: перегляд коду «як в IDE» — нумерація рядків, підсвітка, копіювання, перенос рядків.
// Будь-яке посилання на файл коду в застосунку (здача, «Мій код», проєкт, файли предмета) відкриває цей перегляд,
// а не завантаження. Підсвітка — власна, без бібліотек (працює офлайн).
(() => {
  const LANG = {
    vhd: "vhdl", vhdl: "vhdl", v: "verilog", sv: "verilog", xdc: "tcl", tcl: "tcl", sdc: "tcl",
    c: "c", h: "c", cpp: "c", hpp: "c", cc: "c", ino: "c", cs: "java", java: "java", kt: "java", go: "c", rs: "c", js: "js", mjs: "js",
    ts: "js", py: "python", sql: "sql", sh: "bash", bash: "bash", zsh: "bash", ps1: "bash", bat: "bat", cmd: "bat",
    php: "c", m: "python", r: "python", asm: "asm", s: "asm", json: "json", xml: "xml", html: "xml", htm: "xml", svg: "xml",
    css: "css", yml: "yaml", yaml: "yaml", ini: "yaml", cfg: "yaml", toml: "yaml", md: "md", txt: "text", csv: "text", log: "text",
    makefile: "bash", dockerfile: "bash", gitignore: "bash",
  };
  const KW = {
    vhdl: "abs access after alias all and architecture array assert attribute begin block body buffer bus case component configuration constant disconnect downto else elsif end entity exit file for function generate generic group guarded if impure in inertial inout is label library linkage literal loop map mod nand new next nor not null of on open or others out package port postponed procedure process pure range record register reject rem report return rol ror select severity signal shared sla sll sra srl subtype then to transport type unaffected units until use variable wait when while with xnor xor rising_edge falling_edge",
    vhdlT: "std_logic std_logic_vector std_ulogic unsigned signed integer natural positive boolean bit bit_vector time string character real",
    verilog: "module endmodule input output inout wire reg logic always always_ff always_comb assign begin end if else case endcase default posedge negedge parameter localparam integer for generate endgenerate function endfunction initial",
    tcl: "set_property get_ports get_pins get_cells create_clock set proc if else foreach return",
    c: "auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL nullptr class public private protected virtual template typename namespace using new delete this throw try catch include define ifdef ifndef endif fn let mut impl pub use func package import var struct",
    java: "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws transient try void volatile while var record true false null String List Map ArrayList HashMap override val fun",
    js: "async await break case catch class const continue default delete do else export extends finally for function if import in instanceof let new of return static super switch this throw try typeof var void while yield true false null undefined interface type",
    python: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self print len range",
    sql: "select from where insert into values update set delete create table drop alter add primary key foreign references join inner left right outer full on group by order having limit offset as and or not null is in like between distinct count sum avg min max union all exists case when then else end index view constraint unique default check integer int varchar char text date timestamp boolean serial begin commit rollback grant",
    bash: "if then else elif fi for while do done case esac in function return local export echo exit read cd ls rm cp mv mkdir grep sed awk cat sudo kill ps chmod chown source",
    bat: "echo set if else goto call exit rem for in do not exist errorlevel setlocal endlocal pushd popd start",
    asm: "mov add sub mul div inc dec jmp je jne jz jnz cmp call ret push pop lea and or xor not shl shr nop int ldr str b bl bx",
    css: "", yaml: "", json: "true false null", xml: "", md: "", text: "",
  };
  const CI = new Set(["vhdl", "sql", "bat", "asm"]);  // мови без різниці великих/малих літер
  const COMMENT = {
    vhdl: [/--.*/y], sql: [/--.*/y, /\/\*[\s\S]*?\*\//y], c: [/\/\/.*/y, /\/\*[\s\S]*?\*\//y], java: [/\/\/.*/y, /\/\*[\s\S]*?\*\//y],
    js: [/\/\/.*/y, /\/\*[\s\S]*?\*\//y], verilog: [/\/\/.*/y, /\/\*[\s\S]*?\*\//y], css: [/\/\*[\s\S]*?\*\//y],
    python: [/#.*/y], bash: [/#.*/y], tcl: [/#.*/y], yaml: [/[#;].*/y], bat: [/(?:rem\b|::).*/iy], asm: [/[;#].*/y],
    xml: [/<!--[\s\S]*?-->/y], json: [], md: [], text: [],
  };
  const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tr = (s) => (window.t ? window.t(s) : s);

  function langOf(name) {
    const base = name.toLowerCase().split("/").pop();
    if (LANG[base]) return LANG[base];
    const ext = base.includes(".") ? base.split(".").pop() : "";
    return LANG[ext] || null;
  }

  function highlight(src, lang) {
    if (lang === "text" || lang === "md") return esc(src);
    const ci = CI.has(lang);
    const kw = new Set((KW[lang] || "").split(" ").filter(Boolean).map((w) => (ci ? w.toLowerCase() : w)));
    const ty = new Set((lang === "vhdl" ? KW.vhdlT : "").split(" ").filter(Boolean));
    const coms = COMMENT[lang] || [];
    const strRx = lang === "vhdl" ? /"(?:[^"\n])*"|'.'/y : /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/y;
    const numRx = /\b(?:0x[0-9a-f_]+|[0-9][0-9_]*(?:\.[0-9]+)?(?:e[+-]?\d+)?(?:ns|us|ms|ps|s|mhz|hz)?)\b/iy;
    const wordRx = /[A-Za-z_][A-Za-z0-9_]*/y;
    let out = "", i = 0, plain = "";
    const flush = () => { if (plain) { out += esc(plain); plain = ""; } };
    const tok = (cls, s) => { flush(); out += `<span class="cv-${cls}">${esc(s)}</span>`; };
    while (i < src.length) {
      let hit = null;
      for (const rx of coms) { rx.lastIndex = i; const m = rx.exec(src); if (m && m[0]) { hit = m[0]; break; } }
      if (hit) { tok("com", hit); i += hit.length; continue; }
      if (lang === "xml" && src[i] === "<") {
        const m = /<\/?[A-Za-z_][\w:.-]*|\/?>/y; m.lastIndex = i; const r = m.exec(src);
        if (r) { tok("kw", r[0]); i += r[0].length; continue; }
      }
      strRx.lastIndex = i; let m = strRx.exec(src);
      if (m && m[0] && (src[i] === '"' || src[i] === "'" || src[i] === "`")) { tok("str", m[0]); i += m[0].length; continue; }
      if (/[0-9]/.test(src[i]) && !/[A-Za-z_0-9]/.test(src[i - 1] || "")) {
        numRx.lastIndex = i; m = numRx.exec(src); if (m && m[0]) { tok("num", m[0]); i += m[0].length; continue; }
      }
      if (/[A-Za-z_]/.test(src[i]) && !/[A-Za-z_0-9]/.test(src[i - 1] || "")) {
        wordRx.lastIndex = i; m = wordRx.exec(src); const w = m[0];
        const key = ci ? w.toLowerCase() : w;
        if (kw.has(key)) tok("kw", w);
        else if (ty.has(key.toLowerCase())) tok("ty", w);
        else if (src[i + w.length] === "(" && lang !== "vhdl") tok("fn", w);
        else plain += w;
        i += w.length; continue;
      }
      if (lang === "md" && src[i] === "#") { plain += src[i]; i++; continue; }
      plain += src[i]; i++;
    }
    flush();
    return out;
  }

  async function fetchText(url) {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = await r.arrayBuffer();
    if (buf.byteLength > 600000) throw new Error(tr("Файл завеликий для перегляду"));
    const u8 = new Uint8Array(buf.slice(0, 4096));
    if (u8.includes(0)) throw new Error(tr("Це не текстовий файл"));
    let text = new TextDecoder("utf-8").decode(buf);
    if (text.includes("�")) { try { text = new TextDecoder("windows-1250").decode(buf); } catch (e) { /* лишаємо UTF-8 */ } }
    return text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  }

  let wrap = false;
  try { wrap = localStorage.getItem("cv-wrap") === "1"; } catch (e) { /* без пам'яті */ }

  async function open(url, name) {
    close();
    const lang = langOf(name) || "text";
    const dl = url + (url.includes("?") ? "&" : "?") + "download=1";
    const box = document.createElement("div");
    box.className = "cv-overlay";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", name);
    box.innerHTML = `<div class="cv-win${wrap ? " wrap" : ""}">
      <div class="cv-bar"><div class="cv-title"><b>${esc(name.split("/").pop())}</b><small>${esc(lang.toUpperCase())} · <span class="cv-lines"></span></small></div>
        <div class="cv-actions">
          <button class="cv-btn" data-cv="wrap" title="${esc(tr("Перенос рядків"))}">${esc(tr("Перенос"))}</button>
          <button class="cv-btn" data-cv="copy">${esc(tr("Копіювати"))}</button>
          <a class="cv-btn" href="${esc(dl)}">${esc(tr("Завантажити"))}</a>
          <button class="cv-btn cv-x" data-cv="close" aria-label="${esc(tr("Закрити"))}">✕</button></div></div>
      <div class="cv-body"><div class="cv-msg">${esc(tr("Завантаження…"))}</div></div></div>`;
    document.body.appendChild(box);
    document.body.classList.add("cv-open");
    box.addEventListener("click", async (e) => {
      if (e.target === box) return close();
      const b = e.target.closest("[data-cv]"); if (!b) return;
      if (b.dataset.cv === "close") close();
      if (b.dataset.cv === "wrap") {
        wrap = !wrap; box.querySelector(".cv-win").classList.toggle("wrap", wrap);
        try { localStorage.setItem("cv-wrap", wrap ? "1" : "0"); } catch (err) { /* без пам'яті */ }
      }
      if (b.dataset.cv === "copy" && box._text != null) {
        try { await navigator.clipboard.writeText(box._text); b.textContent = tr("Скопійовано"); }
        catch (err) { const ta = document.createElement("textarea"); ta.value = box._text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); b.textContent = tr("Скопійовано"); }
        setTimeout(() => { b.textContent = tr("Копіювати"); }, 1500);
      }
    });
    try {
      const text = await fetchText(url);
      box._text = text;
      const lines = highlight(text, lang).split("\n");
      if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
      // відкриті на кінці рядка <span> переносимо на наступний (багаторядкові коментарі)
      let carry = "";
      const fixed = lines.map((l) => {
        const s = carry + l;
        const opens = (s.match(/<span class="cv-[a-z]+">/g) || []).length, closes = (s.match(/<\/span>/g) || []).length;
        if (opens > closes) { const last = s.match(/<span class="cv-[a-z]+">(?!.*<span class="cv-)/); carry = last ? last[0] : ""; return s + "</span>"; }
        carry = ""; return s;
      });
      box.querySelector(".cv-lines").textContent = `${lines.length} рядків`;
      box.querySelector(".cv-body").innerHTML = `<table class="cv-code"><tbody>${fixed.map((l, n) => `<tr><td class="cv-n">${n + 1}</td><td class="cv-l">${l || " "}</td></tr>`).join("")}</tbody></table>`;
    } catch (err) {
      box.querySelector(".cv-body").innerHTML = `<div class="cv-msg"><span>${esc(err.message || String(err))}</span> <a href="${esc(dl)}">${esc(tr("Завантажити файл"))}</a></div>`;
    }
  }

  function close() {
    document.querySelectorAll(".cv-overlay").forEach((x) => x.remove());
    document.body.classList.remove("cv-open");
  }

  // посилання на файли коду відкривають перегляд (Ctrl/Shift-клік і «Завантажити» — як раніше)
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.closest(".cv-overlay")) return;
    let u;
    try { u = new URL(a.getAttribute("href"), location.href); } catch (err) { return; }
    if (u.origin !== location.origin || !u.pathname.startsWith("/api/") || u.searchParams.get("download") === "1") return;
    const name = decodeURIComponent(u.pathname.split("/").pop() || "");
    const lang = langOf(name);
    if (!lang || lang === "xml" && /\.(svg|html?)$/i.test(name)) return;  // малюнки й сторінки відкриваються як були
    e.preventDefault();
    open(u.pathname + u.search, decodeURIComponent(u.pathname.split("/").slice(-2).join("/")).split("/").pop());
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.querySelector(".cv-overlay")) close(); });
  window.addEventListener("hashchange", close);
  window.codeView = { open, close, langOf, highlight };
})();
