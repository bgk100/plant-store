/* ===== 데이터 (나중에 데이터베이스 테이블로 옮길 부분) ===== */
const PRODUCTS = [
  { id:1, name:"몬스테라", category:"관엽식물", price:25000, stock:15, image:"img/monstera.svg", desc:"큼직한 잎이 거실 분위기를 바꿔 줘요.", care:"밝은 그늘, 겉흙이 마르면 물 주기" },
  { id:2, name:"산세베리아", category:"관엽식물", price:18000, stock:20, image:"img/sansevieria.svg", desc:"손이 덜 가서 처음 키우기 좋아요.", care:"밝은 곳, 2~4주에 한 번 물 주기" },
  { id:3, name:"제라늄", category:"꽃식물", price:12000, stock:30, image:"img/geranium.svg", desc:"베란다를 화사하게 채우는 꽃이에요.", care:"햇빛 충분히, 흙이 마르면 물 주기" },
  { id:4, name:"칼랑코에", category:"꽃식물", price:8000, stock:25, image:"img/kalanchoe.svg", desc:"작은 꽃이 오래 피어요.", care:"햇빛 좋은 창가, 물은 적게" },
  { id:5, name:"에케베리아", category:"다육·선인장", price:6000, stock:40, image:"img/echeveria.svg", desc:"장미 모양의 귀여운 다육이에요.", care:"햇빛 충분히, 2~3주에 한 번 물 주기" },
  { id:6, name:"기둥선인장", category:"다육·선인장", price:15000, stock:10, image:"img/cactus.svg", desc:"좁은 자리에도 잘 서는 선인장이에요.", care:"햇빛 충분히, 한 달에 한 번 물 주기" },
  { id:7, name:"바질", category:"허브·텃밭", price:5000, stock:50, image:"img/basil.svg", desc:"주방 창가에서 길러 요리에 써 보세요.", care:"햇빛 6시간, 흙이 마르기 전 물 주기" },
  { id:8, name:"로즈마리", category:"허브·텃밭", price:9000, stock:0, image:"img/rosemary.svg", desc:"스치기만 해도 향이 퍼져요.", care:"햇빛과 바람, 겉흙이 마르면 물 주기" }
];
const GRADES = [ // min: 누적 결제금액, rate: 적립률(%)
  { name:"새싹", min:0, rate:1 }, { name:"잎새", min:100000, rate:3 },
  { name:"꽃", min:300000, rate:5 }, { name:"나무", min:700000, rate:7 }
];
const JOIN_POINT = 3000;
const SLIDES = [
  ["우리 집에 초록 한 자리","거실에 두기 좋은 관엽식물"],["창가에 피는 계절","오래 보는 꽃 화분"],
  ["바쁜 날에도 괜찮아요","물을 자주 안 줘도 되는 다육"],["식탁까지 이어지는 텃밭","주방에서 키우는 허브"]
];

/* ===== 저장소 (나중에 DB 연결 시 이 부분만 교체) ===== */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem("plant_" + k)) ?? d; } catch { return d; } };
const save = (k, v) => localStorage.setItem("plant_" + k, JSON.stringify(v));
let users = load("users", []), orders = load("orders", []), cart = load("cart", []), me = load("me", null);
const sold = load("sold", {});
PRODUCTS.forEach(p => p.stock = Math.max(0, p.stock - (sold[p.id] || 0)));

const $ = s => document.querySelector(s);
const won = n => n.toLocaleString("ko-KR") + "원";
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const find = id => PRODUCTS.find(p => p.id === Number(id));
const user = () => users.find(u => u.email === me);
const spent = () => orders.filter(o => o.email === me).reduce((s, o) => s + o.paid, 0);
const grade = () => [...GRADES].reverse().find(g => spent() >= g.min);
const total = () => cart.reduce((s, c) => s + find(c.id).price * c.qty, 0);
let toastTimer, category = "전체";
function toast(msg) {
  $("#toast").textContent = msg; $("#toast").classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $("#toast").classList.remove("on"), 2200);
}
async function hash(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function header() {
  $("#cartCount").textContent = cart.reduce((s, c) => s + c.qty, 0);
  $("#userMenu").innerHTML = user()
    ? `<a href="#my">마이페이지</a> <button data-act="logout">로그아웃</button>`
    : `<a href="#login">로그인</a> <a class="btn" href="#signup">회원가입</a>`;
}

/* ===== 상품 목록 ===== */
function list() {
  const q = $("#search").value.trim().toLowerCase();
  $("#filters").innerHTML = ["전체", ...new Set(PRODUCTS.map(p => p.category))]
    .map(c => `<button data-cat="${c}" class="${c === category ? "on" : ""}">${c}</button>`).join("");
  const found = PRODUCTS.filter(p => (category === "전체" || p.category === category) && p.name.toLowerCase().includes(q));
  $("#list").innerHTML = found.map(p => `<a class="card" href="#product/${p.id}">
    <img src="${p.image}" alt="${p.name}"><h3>${p.name}</h3><p class="muted">${p.category}</p>
    <p class="price">${won(p.price)}${p.stock ? "" : " (품절)"}</p></a>`).join("")
    || "<p>찾는 식물이 없어요. 다른 이름이나 분류를 골라 보세요.</p>";
}

/* ===== 화면들 ===== */
const views = {
  product(id) {
    const p = find(id);
    if (!p) return "<h2>상품을 찾을 수 없어요</h2>";
    return `<div class="detail"><img src="${p.image}" alt="${p.name}"><div>
      <p class="muted">${p.category}</p><h2>${p.name}</h2><p>${p.desc}</p><p>키우는 법: ${p.care}</p>
      <p class="price">${won(p.price)}</p><p class="muted">남은 수량 ${p.stock}개</p>
      <p><button class="main" data-add="${p.id}" ${p.stock ? "" : "disabled"}>${p.stock ? "장바구니 담기" : "품절"}</button>
      <a class="btn" href="#home">목록 보기</a></p></div></div>`;
  },
  cart() {
    if (!cart.length) return `<h2>장바구니</h2><p>담은 식물이 없어요.</p><p><a class="btn" href="#home">식물 보러 가기</a></p>`;
    const rows = cart.map(c => { const p = find(c.id); return `<div class="row"><img src="${p.image}" alt="">
      <div class="grow">${p.name}<br><b>${won(p.price * c.qty)}</b></div>
      <div><button data-qty="${p.id}" data-d="-1" aria-label="수량 줄이기">−</button> ${c.qty}
      <button data-qty="${p.id}" data-d="1" aria-label="수량 늘리기">+</button></div>
      <button data-del="${p.id}">삭제</button></div>`; }).join("");
    const u = user();
    return `<h2>장바구니</h2>${rows}<div class="box"><p class="price">합계 ${won(total())}</p>` + (u
      ? `<p>보유 ${u.point.toLocaleString()}P, ${grade().name} 등급 ${grade().rate}% 적립</p>
         <p><label>사용할 포인트 <input id="use" type="number" min="0" max="${Math.min(u.point, total())}" value="0"></label></p>
         <p><button class="main" data-act="pay">체험 결제하기</button></p><p class="muted">실제 돈은 나가지 않아요.</p>`
      : `<p><a class="btn main" href="#login">로그인하고 결제하기</a></p>`) + "</div>";
  },
  login() {
    return `<form class="form" data-form="login"><h2>로그인</h2>
      <input name="email" type="email" placeholder="이메일" required>
      <input name="pw" type="password" placeholder="비밀번호" required>
      <button class="main">로그인</button><a href="#signup">처음이신가요? 회원가입</a></form>`;
  },
  signup() {
    return `<form class="form" data-form="signup"><h2>회원가입</h2><p>가입하면 ${JOIN_POINT.toLocaleString()}P를 드려요.</p>
      <input name="name" placeholder="이름" required maxlength="20">
      <input name="email" type="email" placeholder="이메일" required>
      <input name="pw" type="password" placeholder="비밀번호 (6자 이상)" minlength="6" required>
      <p class="muted">연습용 사이트이니 실제로 쓰는 비밀번호는 넣지 마세요.</p>
      <button class="main">가입하기</button></form>`;
  },
  my() {
    const u = user();
    if (!u) return views.login();
    const g = grade(), next = GRADES[GRADES.indexOf(g) + 1];
    const mine = orders.filter(o => o.email === me).reverse();
    return `<h2>${esc(u.name)}님의 마이페이지</h2><div class="box">
      <p>${esc(u.email)}</p><p class="price">보유 포인트 ${u.point.toLocaleString()}P</p>
      <p>${g.name} 등급 (${g.rate}% 적립), 누적 결제 ${won(spent())}</p>
      <p class="muted">${next ? `${won(next.min - spent())} 더 구매하면 ${next.name} 등급이 돼요.` : "가장 높은 등급이에요."}</p>
      <p class="muted">${GRADES.map(x => `${x.name} ${won(x.min)} 이상 ${x.rate}%`).join(" / ")}</p></div>
      <h2>주문 내역</h2>` + (mine.map(o => `<div class="row"><div class="grow">
      <b>${o.date}</b> 주문번호 ${o.id}<br>${o.items.map(i => `${i.name} ${i.qty}개`).join(", ")}
      <br>결제 ${won(o.paid)}, 사용 ${o.used}P, 적립 ${o.earned}P</div></div>`).join("") || "<p>아직 주문이 없어요.</p>");
  }
};
function render() {
  const [page, id] = location.hash.slice(1).split("/");
  const isView = Object.hasOwn(views, page);
  $("#home").hidden = isView; $("#view").hidden = !isView;
  $("#view").innerHTML = isView ? views[page](id) : "";
  header(); if (!isView) list();
}
function go(page) { if (location.hash === "#" + page) render(); else location.hash = page; }

/* ===== 동작 ===== */
function pay() {
  const u = user(), sum = total(), used = Number($("#use").value);
  if (!cart.length || !u) return;
  if (!Number.isInteger(used) || used < 0 || used > Math.min(u.point, sum))
    return toast("사용할 포인트를 확인해 주세요.");
  if (cart.some(c => c.qty > find(c.id).stock)) return toast("재고보다 많이 담은 상품이 있어요.");
  const paid = sum - used, earned = Math.floor(paid * grade().rate / 100);
  orders.push({ id: Date.now(), email: me, date: new Date().toLocaleDateString("ko-KR"), paid, used, earned,
    items: cart.map(c => ({ productId: c.id, name: find(c.id).name, price: find(c.id).price, qty: c.qty })) });
  u.point += earned - used;
  cart.forEach(c => { find(c.id).stock -= c.qty; sold[c.id] = (sold[c.id] || 0) + c.qty; });
  cart = [];
  save("orders", orders); save("users", users); save("cart", cart); save("sold", sold);
  go("my"); toast(`주문 완료! ${earned.toLocaleString()}P가 적립됐어요.`);
}
document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.cat) { category = d.cat; list(); }
  if (d.add) {
    const p = find(d.add), item = cart.find(c => c.id === p.id);
    if ((item?.qty || 0) >= p.stock) return toast("남은 수량을 모두 담았어요.");
    item ? item.qty++ : cart.push({ id: p.id, qty: 1 });
    save("cart", cart); header(); toast(`${p.name}을(를) 담았어요.`);
  }
  if (d.qty) {
    const item = cart.find(c => c.id === Number(d.qty));
    item.qty = Math.max(1, Math.min(find(item.id).stock, item.qty + Number(d.d)));
    save("cart", cart); render();
  }
  if (d.del) { cart = cart.filter(c => c.id !== Number(d.del)); save("cart", cart); render(); }
  if (d.act === "pay") pay();
  if (d.act === "logout") { me = null; save("me", me); go("home"); toast("로그아웃했어요."); }
});
document.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f));
  const email = v.email.trim().toLowerCase(), pw = await hash(v.pw);
  if (f.dataset.form === "signup") {
    if (!v.name.trim()) return toast("이름을 입력해 주세요.");
    if (users.some(u => u.email === email)) return toast("이미 가입한 이메일이에요.");
    users.push({ name: v.name.trim(), email, pw, point: JOIN_POINT }); save("users", users);
  } else if (!users.some(u => u.email === email && u.pw === pw)) {
    return toast("이메일이나 비밀번호가 맞지 않아요.");
  }
  me = email; save("me", me); go("my");
  toast(f.dataset.form === "signup" ? "가입했어요. 3,000P를 드렸어요." : "로그인했어요.");
});
$("#search").addEventListener("input", list);
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });

/* ===== 슬라이드 (6초) ===== */
const slides = document.querySelectorAll(".slider img");
let now = 0, timer;
function show(n) {
  now = n % slides.length;
  slides.forEach((s, i) => s.classList.toggle("on", i === now));
  [...$("#dots").children].forEach((d, i) => d.classList.toggle("on", i === now));
  [$("#slideTitle").textContent, $("#slideText").textContent] = SLIDES[now];
  clearTimeout(timer); timer = setTimeout(() => show(now + 1), 6000);
}
slides.forEach((_, i) => {
  const d = document.createElement("button");
  d.setAttribute("aria-label", `${i + 1}번 사진`); d.onclick = () => show(i); $("#dots").append(d);
});
show(0); render();
