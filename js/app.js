import { check, compare, truncate, visibleLength, LIMITS } from "./checker.js";

const EXAMPLES = [
  { name: "Delivery deadline",
    a: ["Order by 17 Dec for delivery before Christmas", "Free gift wrap on everything until then, and a handwritten note if you want one."],
    b: ["🎄 MERRY CHRISTMAS!!! Don't miss our HUGE festive sale", ""] },
  { name: "Gift guide",
    a: ["The 2026 gift guide: 24 ideas under £30", "From stocking fillers to the one thing they'll actually use. Picked by our team."],
    b: ["Our Christmas gift guide is here", "Our Christmas gift guide is here"] },
  { name: "Last chance",
    a: ["Last chance for 20% off ends at midnight 🎁", "Every gift in the shop, and express delivery still gets it there before Christmas."],
    b: ["Last chance! Act now for FREE shipping, limited time", "Shop now."] },
];

const ICON = { pass: "✓", warn: "!", fail: "✕" };
const STATUS = { pass: "Good", warn: "Check", fail: "Fix" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function card(v) {
  return `<section class="card" id="card-${v}">
    <h2>Version ${v}</h2>
    <label for="s-${v}">Subject line <span class="count" id="sc-${v}"></span></label>
    <input id="s-${v}" maxlength="150" placeholder="e.g. Order by 17 Dec for delivery before Christmas">
    <label for="p-${v}">Preview text <span class="count" id="pc-${v}"></span></label>
    <input id="p-${v}" maxlength="200" placeholder="The line shown under the subject in the inbox">
    <div class="scoreline"><div class="score" id="score-${v}"></div><div class="meter" aria-hidden="true"><span id="bar-${v}"></span></div><div class="grade" id="grade-${v}"></div></div>
    <div class="phone" aria-label="How it looks in a phone inbox">
      <div class="cap">On a phone</div>
      <div class="from"><span>Your brand</span><time>09:41</time></div>
      <div class="subj" id="ps-${v}"></div>
      <div class="prev" id="pp-${v}"></div>
    </div>
    <ul class="checks" id="checks-${v}"></ul>
  </section>`;
}

document.getElementById("versions").innerHTML = card("A") + card("B");
const $ = (id) => document.getElementById(id);

function renderOne(v) {
  const s = $(`s-${v}`).value, p = $(`p-${v}`).value;
  const r = check(s, p);
  const n = visibleLength(s.trim());
  $(`sc-${v}`).textContent = `${n} / ${LIMITS.mobileChars} on a phone`;
  $(`sc-${v}`).classList.toggle("over", n > LIMITS.mobileChars);
  $(`pc-${v}`).textContent = `${visibleLength(p.trim())} characters`;
  $(`score-${v}`).innerHTML = s.trim() ? `${r.score}<small>/100</small>` : "–";
  $(`bar-${v}`).style.width = `${r.score}%`;
  $(`grade-${v}`).textContent = r.grade;
  $(`ps-${v}`).textContent = s.trim() ? truncate(s.trim()) : "Your subject line";
  $(`pp-${v}`).textContent = p.trim() || "(no preview text: the inbox shows the first line of the email)";
  $(`checks-${v}`).innerHTML = r.checks.map((c) =>
    `<li class="${c.status}"><span class="icon" aria-hidden="true">${ICON[c.status]}</span><span><b>${esc(c.label)}</b> <span class="sr">· ${STATUS[c.status]}</span><br><span class="detail">${esc(c.detail)}</span></span></li>`).join("");
  return r;
}

function render() {
  const a = renderOne("A"), b = renderOne("B");
  const both = $("s-A").value.trim() && $("s-B").value.trim();
  $("verdict").querySelector("p").textContent = both ? compare(a, b).text : "Fill in both versions to compare them.";
}

const ex = $("examples");
EXAMPLES.forEach((e) => {
  const btn = document.createElement("button");
  btn.type = "button"; btn.textContent = e.name;
  btn.addEventListener("click", () => {
    [["A", e.a], ["B", e.b]].forEach(([v, [s, p]]) => { $(`s-${v}`).value = s; $(`p-${v}`).value = p; });
    render();
  });
  ex.appendChild(btn);
});
document.addEventListener("input", render);
ex.querySelector("button").click();
