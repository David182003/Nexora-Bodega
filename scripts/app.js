
// ============================================================
// STATE
// ============================================================
let DB_PRODUCTS = [];
let DB_CLIENTS = [];
let DB_SALES = [];
let DB_FIADOS = [];
let cart = {};
let payMethod = 'efectivo';
let fiadoClientId = null;
let catFilter = 'Todos';
let clFilter = 'Todos';
let currentPage = 'dashboard';
let scanned = null;
let scanActive = false;
let fbReady = false;

// DEMO DATA (usado si Firebase no está configurado)
const DEMO_PRODUCTS = [
    { id: 'd1', name: 'Coca Cola 500ml', price: 2.50, stock: 45, minStock: 5, emoji: '🥤', cat: 'Bebidas', barcode: '7501055362907' },
    { id: 'd2', name: 'Leche Gloria 1L', price: 4.50, stock: 3, minStock: 5, emoji: '🥛', cat: 'Lácteos', barcode: '7501030450636' },
    { id: 'd3', name: 'Pan de Molde', price: 5.90, stock: 0, minStock: 3, emoji: '🍞', cat: 'Abarrotes', barcode: '' },
    { id: 'd4', name: 'Inca Kola 1.5L', price: 4.20, stock: 22, minStock: 5, emoji: '🧃', cat: 'Bebidas', barcode: '' },
    { id: 'd5', name: 'Queso Laive 200g', price: 7.50, stock: 8, minStock: 3, emoji: '🧀', cat: 'Lácteos', barcode: '' },
    { id: 'd6', name: 'Papas Lays Original', price: 3.00, stock: 30, minStock: 8, emoji: '🍟', cat: 'Snacks', barcode: '' },
    { id: 'd7', name: 'Agua San Luis 650ml', price: 1.50, stock: 60, minStock: 10, emoji: '💧', cat: 'Bebidas', barcode: '' },
    { id: 'd8', name: 'Galletas Oreo', price: 2.80, stock: 2, minStock: 5, emoji: '🍪', cat: 'Snacks', barcode: '' },
];
const DEMO_CLIENTS = [
    { id: 'c1', name: 'María Pérez', phone: '987 654 321', debt: 35, limit: 100, tags: ['regular'], notes: 'Vecina, paga quincenal' },
    { id: 'c2', name: 'Juan Flores', phone: '912 345 678', debt: 85, limit: 100, tags: ['vip', 'deuda'], notes: 'Cliente frecuente' },
    { id: 'c3', name: 'Rosa Torres', phone: '945 678 123', debt: 0, limit: 80, tags: ['regular'], notes: '' },
    { id: 'c4', name: 'Carlos Lima', phone: '976 543 210', debt: 60, limit: 100, tags: ['deuda'], notes: '' },
    { id: 'c5', name: 'Ana Gutiérrez', phone: '965 432 198', debt: 15, limit: 150, tags: ['vip'], notes: 'Dueña de minimarket' },
];
const DEMO_FIADOS = [
    { id: 'f1', clientId: 'c2', clientName: 'Juan Flores', products: [{ name: 'Coca Cola', qty: 2, price: 2.5 }], total: 5.0, date: new Date(Date.now() - 86400000 * 2), status: 'pendiente' },
    { id: 'f2', clientId: 'c2', clientName: 'Juan Flores', products: [{ name: 'Leche Gloria', qty: 1, price: 4.5 }], total: 4.5, date: new Date(Date.now() - 86400000), status: 'pendiente' },
    { id: 'f3', clientId: 'c1', clientName: 'María Pérez', products: [{ name: 'Pan de Molde', qty: 1, price: 5.9 }, { name: 'Queso Laive', qty: 1, price: 7.5 }], total: 13.4, date: new Date(Date.now() - 3600000 * 3), status: 'pendiente' },
];
const DEMO_SALES = [
    { total: 24.50, payMethod: 'efectivo', items: 3, createdAt: new Date(Date.now() - 180000) },
    { total: 15.00, payMethod: 'yape', items: 2, createdAt: new Date(Date.now() - 1080000) },
    { total: 8.50, payMethod: 'fiado', clientName: 'Juan Flores', items: 1, createdAt: new Date(Date.now() - 2100000) },
    { total: 9.00, payMethod: 'efectivo', items: 2, createdAt: new Date(Date.now() - 3120000) },
];

// ============================================================
// FIREBASE INIT
// ============================================================
document.addEventListener('firebase-ready', async () => {
    fbReady = true;
    try {
        await loadFromFirebase();
        setFBStatus(true);
    } catch (e) {
        console.warn('Firebase error, usando demo:', e);
        loadDemo();
        setFBStatus(false);
    }
});

// Timeout fallback → demo data
setTimeout(() => {
    if (!fbReady) {
        console.warn('Firebase no responde, cargando demo');
        loadDemo();
        setFBStatus(false);
    }
}, 3500);

function setFBStatus(live) {
    const b = document.getElementById('fbBadge');
    const t = document.getElementById('fbBadgeTxt');
    const s = document.getElementById('fbStatusTxt');
    if (live) {
        b.className = 'fb-status live'; t.textContent = 'Firebase Live';
        s.textContent = 'Sincronizado con Firebase';
    } else {
        b.className = 'fb-status demo'; t.textContent = 'Modo Demo';
        s.textContent = 'Modo demostración local';
    }
}

async function loadFromFirebase() {
    const { collection, getDocs, query, orderBy } = window._fs;
    const db = window._db;

    const [pSnap, cSnap, sSnap, fSnap] = await Promise.all([
        getDocs(collection(db, 'productos')),
        getDocs(collection(db, 'clientes')),
        getDocs(query(collection(db, 'ventas'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'fiados'), orderBy('date', 'desc'))),
    ]);

    DB_PRODUCTS = pSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    DB_CLIENTS = cSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    DB_SALES = sSnap.docs.map(d => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate?.() }));
    DB_FIADOS = fSnap.docs.map(d => ({ id: d.id, ...d.data(), date: d.data().date?.toDate?.() }));

    afterLoad();
}

function loadDemo() {
    DB_PRODUCTS = DEMO_PRODUCTS;
    DB_CLIENTS = DEMO_CLIENTS;
    DB_SALES = DEMO_SALES;
    DB_FIADOS = DEMO_FIADOS;
    afterLoad();
}

function afterLoad() {
    // hide loading
    setTimeout(() => { document.getElementById('loadingScreen').classList.add('hide'); }, 600);
    refreshAll();
}

function refreshAll() {
    renderInv();
    renderPOS();
    renderClients();
    renderDashboard();
    updateLowBadge();
    populateFiadoSelect();
}

// ============================================================
// NAV
// ============================================================
const pageMap = { dashboard: 'Dashboard', inventario: 'Inventario', ventas: 'Punto de Venta', scanner: 'Escáner', clientes: 'Clientes', ajustes: 'Ajustes' };
const fabPages = ['inventario', 'clientes'];  // ajustes never shows FAB

function go(page, sbEl, bnEl) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('on'));
    document.getElementById('page-' + page).classList.add('on');
    document.getElementById('topTitle').textContent = pageMap[page] || page;
    currentPage = page;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('on'));
    if (sbEl) sbEl.classList.add('on');
    document.querySelectorAll('.bn').forEach(b => b.classList.remove('on'));
    if (bnEl) bnEl.classList.add('on');
    const fab = document.getElementById('fab');
    fab.style.display = fabPages.includes(page) ? 'flex' : 'none';
    closeSB();
}

function fabAction() {
    if (currentPage === 'inventario') openM('mProd');
    else if (currentPage === 'clientes') openM('mClient');
}

function toggleSB() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sbOv').classList.toggle('on');
}
function closeSB() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sbOv').classList.remove('on');
}

// ============================================================
// MODAL
// ============================================================
function openM(id) { document.getElementById(id).classList.add('open'); }
function closeM(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open') }));

// ============================================================
// TOAST
// ============================================================
let toastTmr;
function toast(msg, ic = '✅', type = 'ok') {
    const el = document.getElementById('toast');
    document.getElementById('tTx').textContent = msg;
    document.getElementById('tIc').textContent = ic;
    el.className = `toast show ${type}`;
    clearTimeout(toastTmr);
    toastTmr = setTimeout(() => el.classList.remove('show'), 3000);
}

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todaySales = DB_SALES.filter(s => {
        if (!s.createdAt) return false;
        const d = new Date(s.createdAt); d.setHours(0, 0, 0, 0);
        return d.getTime() === today.getTime();
    });
    const totalHoy = todaySales.reduce((a, s) => a + s.total, 0);
    document.getElementById('mVentas').textContent = fmt(totalHoy);
    document.getElementById('mTx').textContent = todaySales.length;
    document.getElementById('mProds').textContent = DB_PRODUCTS.length;
    const low = DB_PRODUCTS.filter(p => p.stock <= p.minStock).length;
    document.getElementById('mLow').textContent = low;
    document.getElementById('mLowSub').textContent = low > 0 ? 'Requieren atención' : 'Todo en orden';
    renderChart();
    renderActivity();
}

function renderChart() {
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const vals = Array(7).fill(0);
    const now = new Date();
    DB_SALES.forEach(s => {
        if (!s.createdAt) return;
        const d = new Date(s.createdAt);
        const diff = Math.floor((now - d) / 86400000);
        if (diff < 7) vals[6 - diff] += s.total;
    });
    const max = Math.max(...vals, 1);
    const W = 600, H = 140, PAD = 14;
    const pts = vals.map((v, i) => ({
        x: PAD + (i * (W - PAD * 2) / 6),
        y: H - PAD - (v / max) * (H - PAD * 2)
    }));
    const path = pts.map((p, i) => i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`).join(' ');
    document.getElementById('chartLine').setAttribute('d', path);
    document.getElementById('chartArea').setAttribute('d', path + `L${pts[6].x},${H} L${pts[0].x},${H} Z`);
    const dots = pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${i === 6 ? '#0A84FF' : '#7C3AED'}"/>`).join('');
    document.getElementById('chartDots').innerHTML = dots;
    const lblDay = now.getDay();
    const lbl = pts.map((p, i) => {
        const di = (lblDay - 6 + i + 7) % 7;
        return `<text x="${p.x}" y="160" text-anchor="middle">${days[di]}</text>`;
    }).join('');
    document.getElementById('chartLabels').innerHTML = lbl;
}

function renderActivity() {
    const el = document.getElementById('activityFeed');
    const recent = [...DB_SALES].slice(0, 6);
    if (!recent.length) { el.innerHTML = '<div style="text-align:center;color:var(--text3);font-size:13px;padding:24px">Sin actividad</div>'; return; }
    el.innerHTML = recent.map(s => {
        const col = s.payMethod === 'efectivo' ? 'var(--green)' : s.payMethod === 'yape' ? 'var(--blue-l)' : 'var(--yellow)';
        const ic = s.payMethod === 'efectivo' ? '💵' : s.payMethod === 'yape' ? '📱' : '📋';
        const ago = timeAgo(s.createdAt);
        const lbl = s.payMethod === 'fiado' && s.clientName ? `Fiado — ${s.clientName}` : `Venta · ${ic} ${s.payMethod}`;
        return `<div class="ai">
      <div class="ai-dot" style="background:${col}"></div>
      <div class="ai-inf">
        <div class="ai-t">${lbl}</div>
        <div class="ai-s">${ago} · ${s.items || '?'} productos</div>
      </div>
      <div class="ai-amt" style="color:${col}">+${fmt(s.total)}</div>
    </div>`;
    }).join('');
}

function selTab(el) {
    document.querySelectorAll('.cht').forEach(b => b.classList.remove('on'));
    el.classList.add('on');
    renderChart();
}

// ============================================================
// INVENTORY
// ============================================================
function renderInv() {
    const q = (document.getElementById('invQ')?.value || '').toLowerCase();
    let list = DB_PRODUCTS.filter(p => p.name.toLowerCase().includes(q));
    if (catFilter !== 'Todos') list = list.filter(p => p.cat === catFilter);
    document.getElementById('prodCount').textContent = `${list.length} producto${list.length !== 1 ? 's' : ''}`;
    document.getElementById('prodGrid').innerHTML = list.length ? list.map(prodCard).join('') :
        '<div style="grid-column:1/-1;text-align:center;color:var(--text3);font-size:13px;padding:32px">Sin resultados</div>';
}

// ── Image helper: returns <img> with emoji fallback ──
function prodImg(p, cls = '') {
    const fb = p.emoji || '📦';
    if (p.imageUrl) {
        return `<div class="${cls || 'pc-img'}" style="font-size:0">
      <img src="${p.imageUrl}" alt="${p.name}"
        style="width:100%;height:100%;object-fit:cover;border-radius:inherit"
        onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
        onload="this.style.display='block'">
      <div style="display:none;width:100%;height:100%;align-items:center;justify-content:center;font-size:${cls === 'pp-em' ? '28px' : '34px'}">${fb}</div>
    </div>`;
    }
    return `<div class="${cls || 'pc-img'}" style="font-size:${cls === 'pp-em' ? '28px' : '34px'}">${fb}</div>`;
}

function prodCard(p) {
    const pct = p.stock === 0 ? 0 : Math.min(100, (p.stock / (p.minStock * 5 || 50)) * 100);
    const cls = p.stock === 0 ? 'out' : p.stock <= p.minStock ? 'low' : 'ok';
    const badge = p.stock === 0 ? '<span class="bdg bdg-out">Agotado</span>' :
        p.stock <= p.minStock ? '<span class="bdg bdg-low">Stock bajo</span>' : '';
    return `<div class="card pc" style="position:relative">
    ${badge}
    ${prodImg(p, 'pc-img')}
    <div class="pc-nm">${p.name}</div>
    <div class="pc-pr">${fmt(p.price)}</div>
    <div><div class="stk-lbl"><span>${p.cat}</span><span>${p.stock} uni</span></div>
    <div class="stk-bar"><div class="stk-f ${cls}" style="width:${pct}%"></div></div></div>
    <button onclick="event.stopPropagation();openEditProduct('${p.id}')" style="
      position:absolute;top:10px;left:10px;
      width:28px;height:28px;border-radius:7px;
      background:rgba(10,132,255,.15);border:1px solid rgba(10,132,255,.25);
      color:var(--blue-l);font-size:13px;cursor:pointer;
      display:flex;align-items:center;justify-content:center;
      opacity:0;transition:opacity .2s;
    " class="pc-edit-btn" title="Editar">✏️</button>
  </div>`;
}

function setCatFilter(btn, cat) {
    document.querySelectorAll('#page-inventario .f-btn').forEach(b => b.classList.remove('on'));
    btn.classList.add('on'); catFilter = cat; renderInv();
}
function updateLowBadge() {
    const n = DB_PRODUCTS.filter(p => p.stock <= p.minStock).length;
    const b = document.getElementById('lowBadge');
    b.style.display = n ? 'inline-flex' : 'none'; b.textContent = n;
}
function quickEdit(id) { openEditProduct(id); }

// ============================================================
// POS
// ============================================================
function renderPOS() {
    const q = (document.getElementById('posQ')?.value || '').toLowerCase();
    const list = DB_PRODUCTS.filter(p => p.name.toLowerCase().includes(q) && p.stock > 0);
    document.getElementById('posGrid').innerHTML = list.length ? list.map(p => {
        const fb = p.emoji || '📦';
        const imgHtml = p.imageUrl
            ? `<img src="${p.imageUrl}" style="width:100%;height:100%;object-fit:cover" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="pp-fallback" style="display:none">${fb}</div>`
            : `<div class="pp-fallback">${fb}</div>`;
        return `<div class="pp" onclick="addToCart('${p.id}')">
      <div class="pp-img-wrap">${imgHtml}</div>
      <div class="pp-nm">${p.name}</div>
      <div class="pp-pr">${fmt(p.price)}</div>
    </div>`;
    }).join('') :
        '<div style="grid-column:1/-1;text-align:center;color:var(--text3);font-size:13px;padding:24px">Sin productos</div>';
}

function addToCart(id) {
    const p = DB_PRODUCTS.find(x => x.id === id);
    if (!p) return;
    if (!cart[id]) cart[id] = { ...p, qty: 0 };
    if (cart[id].qty >= p.stock) { toast('Stock insuficiente', '⚠️', 'warn'); return; }
    cart[id].qty++;
    updateCart();
    toast(`${p.emoji} ${p.name} agregado`, '✅');
}

function chQty(id, d) {
    if (!cart[id]) return;
    cart[id].qty += d;
    if (cart[id].qty <= 0) delete cart[id];
    updateCart();
}

function updateCart() {
    const items = Object.values(cart);
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    document.getElementById('cartN').textContent = items.reduce((s, i) => s + i.qty, 0);
    document.getElementById('sub').textContent = fmt(total);
    document.getElementById('tot').textContent = fmt(total);
    const body = document.getElementById('cartBody');
    if (!items.length) {
        body.innerHTML = `<div class="empty-c"><div class="empty-ic">🛒</div><div class="empty-tx">Toca un producto para agregarlo</div></div>`;
        return;
    }
    body.innerHTML = items.map(i => `
    <div class="ci">
      <div style="width:32px;height:32px;border-radius:7px;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:18px;background:var(--bg3)">
        ${i.imageUrl ? `<img src="${i.imageUrl}" style="width:100%;height:100%;object-fit:cover" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span style="display:none">${i.emoji || '📦'}</span>` : `${i.emoji || '📦'}`}
      </div>
      <div class="ci-info">
        <div class="ci-nm">${i.name}</div>
        <div class="ci-pr">${fmt(i.price * i.qty)}</div>
      </div>
      <div class="qty-row">
        <button class="qb" onclick="chQty('${i.id}',-1)">−</button>
        <span class="qv">${i.qty}</span>
        <button class="qb" onclick="chQty('${i.id}',1)">+</button>
      </div>
    </div>`).join('');
}

function selPay(btn, method) {
    document.querySelectorAll('.pay-o').forEach(b => b.classList.remove('on'));
    btn.classList.add('on'); payMethod = method;
    const fs = document.getElementById('fiadoSection');
    if (method === 'fiado') { fs.classList.add('open'); }
    else { fs.classList.remove('open'); fiadoClientId = null; document.getElementById('fiadoInfo').classList.remove('show'); }
}

function populateFiadoSelect() {
    const sel = document.getElementById('fiadoSel');
    sel.innerHTML = '<option value="">— Elige un cliente —</option>';
    DB_CLIENTS.forEach(c => {
        const avail = c.limit - c.debt;
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.name} — Disponible: ${fmt(avail > 0 ? avail : 0)}`;
        if (avail <= 0) opt.disabled = true;
        sel.appendChild(opt);
    });
}

function onFiadoClient() {
    const id = document.getElementById('fiadoSel').value;
    const info = document.getElementById('fiadoInfo');
    if (!id) { info.classList.remove('show'); fiadoClientId = null; return; }
    const c = DB_CLIENTS.find(x => x.id === id);
    if (!c) { info.classList.remove('show'); return; }
    fiadoClientId = id;
    const avail = Math.max(0, c.limit - c.debt);
    const pct = Math.min(100, (c.debt / c.limit) * 100);
    document.getElementById('fiDebt').textContent = fmt(c.debt);
    document.getElementById('fiLim').textContent = fmt(c.limit);
    document.getElementById('fiAvail').textContent = fmt(avail);
    const fill = document.getElementById('fiFill');
    fill.style.width = pct + '%';
    fill.style.background = pct < 40 ? 'var(--green)' : pct < 75 ? 'var(--yellow)' : 'var(--red)';
    info.classList.add('show');
}

async function finalize() {
    const items = Object.values(cart);
    if (!items.length) { toast('Agrega productos primero', '⚠️', 'warn'); return; }
    if (payMethod === 'fiado' && !fiadoClientId) { toast('Selecciona un cliente para el fiado', '⚠️', 'warn'); return; }

    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    const btn = document.getElementById('finBtn');
    btn.disabled = true; btn.textContent = 'Procesando…';

    const client = fiadoClientId ? DB_CLIENTS.find(c => c.id === fiadoClientId) : null;

    // Check crédito disponible
    if (payMethod === 'fiado' && client) {
        const avail = client.limit - client.debt;
        if (total > avail) {
            toast(`Sin crédito suficiente. Disponible: ${fmt(avail)}`, '❌', 'err');
            btn.disabled = false; btn.textContent = '✅ Finalizar Venta';
            return;
        }
    }

    const saleData = {
        items: items.map(i => ({ id: i.id, name: i.name, qty: i.qty, price: i.price, emoji: i.emoji || '📦' })),
        total, payMethod,
        clientId: fiadoClientId || null,
        clientName: client?.name || null,
        createdAt: new Date(),
    };

    try {
        if (fbReady && window._db) {
            const { addDoc, updateDoc, doc, increment, collection, serverTimestamp } = window._fs;
            const db = window._db;
            saleData.createdAt = serverTimestamp();
            const sRef = await addDoc(collection(db, 'ventas'), saleData);

            // update stock
            for (const i of items) {
                await updateDoc(doc(db, 'productos', i.id), { stock: increment(-i.qty) });
            }
            // if fiado → create fiado record + update client debt
            if (payMethod === 'fiado' && fiadoClientId) {
                await addDoc(collection(db, 'fiados'), {
                    clientId: fiadoClientId, clientName: client.name,
                    saleId: sRef.id, products: saleData.items,
                    total, date: serverTimestamp(), status: 'pendiente'
                });
                await updateDoc(doc(db, 'clientes', fiadoClientId), { debt: increment(total) });
            }
            // reload
            await loadFromFirebase();
        } else {
            // demo mode
            const newSale = { ...saleData, id: 's' + Date.now() };
            DB_SALES.unshift(newSale);
            items.forEach(i => {
                const p = DB_PRODUCTS.find(x => x.id === i.id);
                if (p) p.stock -= i.qty;
            });
            if (payMethod === 'fiado' && client) {
                client.debt += total;
                DB_FIADOS.unshift({ id: 'f' + Date.now(), clientId: fiadoClientId, clientName: client.name, products: saleData.items, total, date: new Date(), status: 'pendiente' });
            }
            refreshAll();
        }

        // show modal
        document.getElementById('saleTotal').textContent = fmt(total);
        const mthMap = { efectivo: '💵 Efectivo', yape: '📱 Yape', fiado: '📋 Fiado a ' + client?.name };
        document.getElementById('salePay').textContent = mthMap[payMethod] || payMethod;
        if (payMethod === 'fiado') {
            document.getElementById('saleEmoji').textContent = '📋';
            document.getElementById('saleTtl').textContent = '¡Fiado Registrado!';
            document.getElementById('saleDesc').textContent = `Cargado a la cuenta de ${client?.name}`;
        } else {
            document.getElementById('saleEmoji').textContent = '🎉';
            document.getElementById('saleTtl').textContent = '¡Venta Registrada!';
            document.getElementById('saleDesc').textContent = 'La venta se procesó correctamente';
        }
        openM('mSale');
    } catch (e) {
        console.error(e);
        toast('Error al guardar. Reintenta.', '❌', 'err');
    }

    btn.disabled = false; btn.textContent = '✅ Finalizar Venta';
}

function resetCart() { cart = {}; payMethod = 'efectivo'; fiadoClientId = null; document.querySelectorAll('.pay-o').forEach(b => b.classList.remove('on')); document.querySelector('.pay-o').classList.add('on'); document.getElementById('fiadoSection').classList.remove('open'); document.getElementById('fiadoInfo').classList.remove('show'); document.getElementById('fiadoSel').value = ''; updateCart(); }

// ============================================================
// SAVE PRODUCT
// ============================================================
async function saveProduct() {
    const nm = document.getElementById('pNm').value.trim();
    const pr = parseFloat(document.getElementById('pPr').value) || 0;
    const st = parseInt(document.getElementById('pSt').value) || 0;
    const cat = document.getElementById('pCat').value;
    const min = parseInt(document.getElementById('pMin').value) || 5;
    const cod = document.getElementById('pCod').value.trim();
    const em = document.getElementById('pEm').value.trim() || '📦';
    const imgUrl = document.getElementById('pImgUrl').value.trim();
    if (!nm) { toast('Ingresa el nombre del producto', '⚠️', 'warn'); return; }
    const data = { name: nm, price: pr, stock: st, cat, minStock: min, barcode: cod, emoji: em, imageUrl: imgUrl, createdAt: new Date() };
    try {
        if (fbReady && window._db) {
            const { addDoc, collection, serverTimestamp } = window._fs;
            data.createdAt = serverTimestamp();
            const ref = await addDoc(collection(window._db, 'productos'), data);
            DB_PRODUCTS.push({ id: ref.id, ...data, createdAt: new Date() });
        } else {
            DB_PRODUCTS.push({ id: 'p' + Date.now(), ...data });
        }
        refreshAll(); closeM('mProd');
        toast(`${em} ${nm} agregado al inventario`, '✅');
        ['pNm', 'pPr', 'pSt', 'pMin', 'pCod', 'pImgUrl'].forEach(id => document.getElementById(id).value = '');
        const imgEl = document.getElementById('imgUrlImg');
        if (imgEl) { imgEl.style.display = 'none'; imgEl.src = ''; }
        const fbEl = document.getElementById('imgUrlFallback');
        if (fbEl) { fbEl.style.display = 'flex'; }
        const prev2 = document.getElementById('img-url-preview');
        if (prev2) { prev2.classList.remove('loaded', 'error'); }
        document.getElementById('pEm').value = '🥤';
        selectedEmoji = '🥤';
        const prev = document.getElementById('emojiPreview');
        if (prev) prev.textContent = '🥤';
        const panel = document.getElementById('emojiPanel');
        if (panel) panel.classList.remove('open');
    } catch (e) { toast('Error al guardar', '❌', 'err'); }
}

// ============================================================
// SAVE CLIENT
// ============================================================
async function saveClient() {
    const nm = document.getElementById('cNm').value.trim();
    const ph = document.getElementById('cPh').value.trim();
    const lim = parseFloat(document.getElementById('cLim').value) || 100;
    const note = document.getElementById('cNote').value.trim();
    if (!nm) { toast('Ingresa el nombre del cliente', '⚠️', 'warn'); return; }
    const data = { name: nm, phone: ph, limit: lim, debt: 0, tags: ['regular'], notes: note, createdAt: new Date() };
    try {
        if (fbReady && window._db) {
            const { addDoc, collection, serverTimestamp } = window._fs;
            data.createdAt = serverTimestamp();
            const ref = await addDoc(collection(window._db, 'clientes'), data);
            DB_CLIENTS.push({ id: ref.id, ...data, createdAt: new Date() });
        } else {
            DB_CLIENTS.push({ id: 'c' + Date.now(), ...data });
        }
        refreshAll(); closeM('mClient');
        toast(`${nm} agregado como cliente`, '✅');
        ['cNm', 'cPh', 'cLim', 'cNote'].forEach(id => document.getElementById(id).value = '');
    } catch (e) { toast('Error al guardar', '❌', 'err'); }
}

// ============================================================
// CLIENTS
// ============================================================
function renderClients() {
    const q = (document.getElementById('clQ')?.value || '').toLowerCase();
    let list = DB_CLIENTS.filter(c => c.name.toLowerCase().includes(q));
    if (clFilter === 'deuda') list = list.filter(c => c.debt > 0);
    if (clFilter === 'vip') list = list.filter(c => c.tags?.includes('vip'));
    document.getElementById('clientGrid').innerHTML = list.length ? list.map(clientCard).join('') :
        '<div style="grid-column:1/-1;text-align:center;color:var(--text3);font-size:13px;padding:32px">Sin clientes</div>';
}

function clientCard(c) {
    const pct = Math.min(100, (c.debt / c.limit) * 100);
    const fcls = pct < 40 ? 'lo' : pct < 75 ? 'md' : 'hi';
    const initials = (c.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const tags = (c.tags || []).map(t => `<span class="ctag ${t === 'vip' ? 'vip' : t === 'deuda' ? 'deu' : t === 'regular' ? 'reg' : 'ok'}">${t}</span>`).join('');
    return `<div class="card cl-card" onclick="showClientDetail('${c.id}')">
    <div class="cl-hd">
      <div class="cl-av">${initials}</div>
      <div>
        <div class="cl-nm">${c.name}</div>
        <div class="cl-ph">📞 ${c.phone || '—'}</div>
      </div>
    </div>
    <div class="fi-lbl"><span>Crédito usado</span><span class="fi-amt">S/ ${c.debt} / S/ ${c.limit}</span></div>
    <div class="fi-bar2"><div class="fi-f2 ${fcls}" style="width:${pct}%"></div></div>
    <div class="cl-tags">${tags}${c.debt === 0 ? '<span class="ctag ok">al día</span>' : ''}</div>
  </div>`;
}

function setClFilter(btn, f) {
    document.querySelectorAll('#page-clientes .f-btn').forEach(b => b.classList.remove('on'));
    btn.classList.add('on'); clFilter = f; renderClients();
}

function showClientDetail(id) {
    const c = DB_CLIENTS.find(x => x.id === id);
    if (!c) return;
    const initials = (c.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('cdName').textContent = c.name;
    document.getElementById('cdAv').textContent = initials;
    document.getElementById('cdPhone').textContent = '📞 ' + (c.phone || '—');
    document.getElementById('cdNote').textContent = c.notes || 'Sin notas';
    const pct = Math.min(100, (c.debt / c.limit) * 100);
    document.getElementById('cdDebt').textContent = `S/ ${c.debt} / S/ ${c.limit}`;
    const bar = document.getElementById('cdBar');
    bar.style.width = pct + '%';
    bar.style.background = pct < 40 ? 'var(--green)' : pct < 75 ? 'var(--yellow)' : 'var(--red)';
    // historial
    const hist = DB_FIADOS.filter(f => f.clientId === id);
    const histEl = document.getElementById('cdHist');
    if (!hist.length) { histEl.innerHTML = '<div style="text-align:center;color:var(--text3);font-size:13px;padding:20px">Sin fiados registrados</div>'; }
    else {
        histEl.innerHTML = hist.map(f => {
            const prods = (f.products || []).map(p => `${p.qty}x ${p.name}`).join(', ');
            return `<div class="fh-item">
        <div class="fh-dot" style="background:${f.status === 'pagado' ? 'var(--green)' : 'var(--yellow)'}"></div>
        <div class="fh-info">
          <div class="fh-prod">${prods}</div>
          <div class="fh-date">${dateStr(f.date)} · ${f.status === 'pagado' ? '✅ Pagado' : '⏳ Pendiente'}</div>
        </div>
        <div class="fh-amt">+${fmt(f.total)}</div>
      </div>`;
        }).join('');
    }
    // summary totals
    const pending = hist.filter(f => f.status !== 'pagado');
    const pendTotal = pending.reduce((s, f) => s + (f.total || 0), 0);
    const sumEl = document.getElementById('cdSummary');
    if (pending.length > 0) {
        sumEl.style.display = 'block';
        document.getElementById('cdPendCount').textContent = pending.length + ' registro' + (pending.length !== 1 ? 's' : '');
        document.getElementById('cdTotalDebt').textContent = fmt(pendTotal);
    } else {
        sumEl.style.display = 'none';
    }
    // pay btn
    document.getElementById('cdPayBtn').onclick = () => registerPayment(id);
    document.getElementById('cdPayBtn').style.display = c.debt > 0 ? 'block' : 'none';
    // WhatsApp / PDF buttons show only if there's history
    const waBtn = document.getElementById('cdWaBtn');
    const pdfBtn = document.getElementById('cdPdfBtn');
    if (waBtn) waBtn.style.display = hist.length ? 'flex' : 'none';
    if (pdfBtn) pdfBtn.style.display = hist.length ? 'flex' : 'none';
    currentClientId = id;
    openM('mClientDetail');
}

async function registerPayment(clientId) {
    const amt = prompt('¿Cuánto abona el cliente? (S/)');
    if (!amt || isNaN(parseFloat(amt))) return;
    const pay = parseFloat(amt);
    const c = DB_CLIENTS.find(x => x.id === clientId);
    if (!c) return;
    const newDebt = Math.max(0, c.debt - pay);
    try {
        if (fbReady && window._db) {
            const { updateDoc, doc } = window._fs;
            await updateDoc(doc(window._db, 'clientes', clientId), { debt: newDebt });
            await loadFromFirebase();
        } else {
            c.debt = newDebt;
            refreshAll();
        }
        closeM('mClientDetail');
        toast(`Pago de ${fmt(pay)} registrado para ${c.name}`, '💵');
    } catch (e) { toast('Error al registrar pago', '❌', 'err'); }
}

// ============================================================
// SCANNER
// ============================================================
let scanTmr;
function toggleScan() {
    scanActive = !scanActive;
    const btn = document.getElementById('scBtn');
    const line = document.getElementById('scLine');
    const ic = document.getElementById('scIc');
    const tx = document.getElementById('scTx');
    if (scanActive) {
        btn.textContent = '⏹ Detener Cámara';
        btn.style.background = 'var(--red)';
        line.style.display = 'block';
        ic.style.display = 'none';
        tx.textContent = 'Apunta hacia el código de barras…';
        document.getElementById('scanRes').classList.remove('show');
        scanTmr = setTimeout(() => { if (scanActive) demoScan(); }, 3200);
    } else {
        btn.textContent = '📷 Activar Cámara';
        btn.style.background = '';
        line.style.display = 'none';
        ic.style.display = 'block';
        tx.textContent = 'Activa la cámara para escanear';
        clearTimeout(scanTmr);
    }
}
function demoScan() {
    if (!scanActive) return;
    const p = DB_PRODUCTS[Math.floor(Math.random() * DB_PRODUCTS.length)];
    showScanResult(p);
    toggleScan();
}
function scanByCode() {
    const code = document.getElementById('manCode').value.trim();
    if (!code) { toast('Ingresa un código', '⚠️', 'warn'); return; }
    const p = DB_PRODUCTS.find(x => x.barcode === code) || DB_PRODUCTS.find(x => x.name.toLowerCase().includes(code.toLowerCase()));
    if (!p) { toast('Producto no encontrado', '❌', 'err'); return; }
    showScanResult(p);
}
function showScanResult(p) {
    scanned = p;
    const srImgEl = document.getElementById('srImg');
    if (p.imageUrl) {
        srImgEl.innerHTML = `<img src="${p.imageUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:9px" onerror="this.style.display='none';this.insertAdjacentText('afterend','${p.emoji || '📦'}')">`;
    } else {
        srImgEl.textContent = p.emoji || '📦';
    }
    document.getElementById('srNm').textContent = p.name;
    document.getElementById('srPr').textContent = `${fmt(p.price)} · Stock: ${p.stock}`;
    document.getElementById('scanRes').classList.add('show');
    toast(`Producto encontrado: ${p.name}`, '✅');
}
function addFromScan() {
    if (!scanned) return;
    addToCart(scanned.id);
    go('ventas', null, document.querySelectorAll('.bn')[2]);
}

// ============================================================
// HELPERS
// ============================================================
function fmt(n) { return 'S/ ' + (n || 0).toFixed(2) }
function timeAgo(d) {
    if (!d) return '—';
    const s = Math.floor((Date.now() - new Date(d)) / 1000);
    if (s < 60) return 'Hace ' + s + 's';
    if (s < 3600) return 'Hace ' + Math.floor(s / 60) + 'm';
    if (s < 86400) return 'Hace ' + Math.floor(s / 3600) + 'h';
    return 'Hace ' + Math.floor(s / 86400) + 'd';
}
function dateStr(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ============================================================
// EMOJI PICKER — Catálogo de bodega
// ============================================================
const EMOJI_CATALOG = {
    'Bebidas': [
        '🥤', '🧃', '🍺', '🍻', '🍾', '🍷', '🥛', '☕', '🧋', '🍵', '🫖', '🍶',
        '🥂', '🧉', '🍹', '🍸', '🫗', '💧', '🧊', '🫧', '🍼', '🥃'
    ],
    'Lácteos': [
        '🥛', '🧀', '🧈', '🍦', '🍨', '🥚', '🍳', '🫙', '🥣', '🍮'
    ],
    'Panadería': [
        '🍞', '🥖', '🥐', '🫓', '🥨', '🥯', '🧇', '🥞', '🍩', '🍪',
        '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍮', '🍯'
    ],
    'Snacks': [
        '🍟', '🍿', '🥜', '🌰', '🍪', '🧁', '🍫', '🍬', '🍭', '🍡',
        '🍣', '🍱', '🥡', '🍘', '🍙', '🍚', '🥟', '🫔', '🌮', '🌯',
        '🥙', '🧆', '🍢', '🍧'
    ],
    'Frutas': [
        '🍎', '🍊', '🍋', '🍇', '🍓', '🍒', '🍑', '🥭', '🍍', '🥥',
        '🍌', '🍉', '🍈', '🫐', '🍏', '🍐', '🥝', '🍅', '🫒', '🥑',
        '🍆', '🌽', '🥦', '🥬', '🥒', '🫛', '🧅', '🧄', '🥕', '🌶'
    ],
    'Carnes': [
        '🥩', '🍗', '🍖', '🌭', '🍔', '🥓', '🍣', '🦐', '🦑', '🦞',
        '🦀', '🐟', '🍤', '🥚', '🥚'
    ],
    'Abarrotes': [
        '🫙', '🧴', '🧹', '🧺', '🧻', '🧼', '🪣', '🧽', '🫧', '🪥',
        '🧯', '🔋', '💡', '🪫', '🧲', '🔌', '🪛', '🔧', '📦', '🗃',
        '🥫', '🧂', '🫚', '🫛', '🌿', '🍃', '🌾', '🫘', '🥜', '🌻'
    ],
    'Limpieza': [
        '🧴', '🧹', '🧺', '🧻', '🧼', '🪣', '🧽', '🫧', '🪥', '🧯',
        '🧤', '🧦', '🧣', '👕', '🧢', '🪒', '💊', '💉', '🩹', '🩺'
    ],
    'Hogar': [
        '🏠', '🪑', '🛋', '🛏', '🚿', '🛁', '🪞', '🪟', '🪴', '🕯',
        '💡', '🔦', '🕰', '⏰', '📱', '💻', '📺', '📻', '🎮', '🃏'
    ],
    'Varios': [
        '📦', '🎁', '🛍', '🪙', '💰', '💵', '🏷', '📋', '✏', '📝',
        '🔑', '🪝', '⭐', '❤', '✅', '🆕', '🔥', '💯', '🎯', '🎪',
        '🧸', '🎀', '🌟', '💎', '🏆', '🥇', '🎉', '🪅', '🎊', '🎈'
    ],
};

let selectedEmoji = '🥤';
let activeCat = 'Bebidas';

function buildEmojiPicker() {
    // Build tabs
    const tabs = document.getElementById('ecatTabs');
    tabs.innerHTML = Object.keys(EMOJI_CATALOG).map(cat => `
    <button class="ecat-tab ${cat === activeCat ? 'on' : ''}" onclick="switchEcat('${cat}')">${cat}</button>
  `).join('');
    renderEmojiGrid();
}

function switchEcat(cat) {
    activeCat = cat;
    document.querySelectorAll('.ecat-tab').forEach(t => t.classList.remove('on'));
    document.querySelectorAll('.ecat-tab').forEach(t => {
        if (t.textContent === cat) t.classList.add('on');
    });
    renderEmojiGrid();
}

function renderEmojiGrid() {
    const grid = document.getElementById('emojiGrid');
    const emojis = EMOJI_CATALOG[activeCat] || [];
    grid.innerHTML = emojis.map(e => `
    <button class="emoji-btn ${e === selectedEmoji ? 'selected' : ''}" onclick="pickEmoji('${e}')" title="${e}">${e}</button>
  `).join('');
}

function pickEmoji(em) {
    selectedEmoji = em;
    document.getElementById('pEm').value = em;
    document.getElementById('emojiPreview').textContent = em;
    renderEmojiGrid();
    // small visual feedback
    const prev = document.getElementById('emojiPreview');
    prev.style.transform = 'scale(1.2)';
    setTimeout(() => prev.style.transform = '', 200);
}

function toggleEmojiPicker() {
    const panel = document.getElementById('emojiPanel');
    const isOpen = panel.classList.contains('open');
    if (!isOpen) buildEmojiPicker();
    panel.classList.toggle('open');
}

// Close picker when clicking outside the modal form
document.addEventListener('click', e => {
    const panel = document.getElementById('emojiPanel');
    if (!panel) return;
    const row = document.getElementById('emojiPreview');
    if (!panel.contains(e.target) && !row?.contains(e.target)) {
        panel.classList.remove('open');
    }
});

// Reset picker when modal opens
const origOpenM = window.openM;
window.openM = function (id) {
    if (id === 'mProd') {
        selectedEmoji = '🥤';
        setTimeout(() => {
            const prev = document.getElementById('emojiPreview');
            const inp = document.getElementById('pEm');
            if (prev) prev.textContent = '🥤';
            if (inp) inp.value = '🥤';
            const panel = document.getElementById('emojiPanel');
            if (panel) panel.classList.remove('open');
        }, 50);
    }
    if (origOpenM) origOpenM(id);
    else document.getElementById(id)?.classList.add('open');
};


// ── Image URL live preview ──────────────────────────────────────
function previewImgUrl(url) {
    const wrap = document.getElementById('imgUrlPreview');
    const img = document.getElementById('imgUrlImg');
    const fb = document.getElementById('imgUrlFallback');
    if (!url.trim()) {
        img.style.display = 'none';
        img.src = '';
        fb.style.display = 'flex';
        wrap.classList.remove('loaded', 'error');
        return;
    }
    img.src = url;
    img.style.display = 'block';
    fb.style.display = 'none';
    img.onload = () => { wrap.classList.add('loaded'); wrap.classList.remove('error'); };
    img.onerror = () => {
        img.style.display = 'none';
        fb.style.display = 'flex';
        // fallback emoji is always the selected one
        fb.textContent = document.getElementById('pEm').value || '📦';
        wrap.classList.add('error'); wrap.classList.remove('loaded');
    };
}

// Keep fallback emoji in sync with selected emoji
const _origPickEmoji = typeof pickEmoji !== 'undefined' ? pickEmoji : null;
function pickEmoji(em) {
    selectedEmoji = em;
    document.getElementById('pEm').value = em;
    document.getElementById('emojiPreview').textContent = em;
    // update fallback in img preview if URL is broken/empty
    const fb = document.getElementById('imgUrlFallback');
    if (fb) fb.textContent = em;
    renderEmojiGrid();
    const prev = document.getElementById('emojiPreview');
    prev.style.transform = 'scale(1.2)';
    setTimeout(() => prev.style.transform = '', 200);
}


// ============================================================
// THEME SYSTEM
// ============================================================
const THEMES = {
    dark: {
        '--bg': '#060d1a', '--bg2': '#0f1c2e', '--bg3': '#162033', '--bg4': '#1c2940',
        '--text': '#e8f0ff', '--text2': '#8ba0c0', '--text3': '#4e6380',
        '--card': 'rgba(15,28,46,0.9)', '--border': 'rgba(56,89,140,0.22)'
    },
    light: null, // handled via body.light class
    midnight: {
        '--bg': '#000000', '--bg2': '#111111', '--bg3': '#1a1a1a', '--bg4': '#222222',
        '--text': '#f0f4f8', '--text2': '#94a3b8', '--text3': '#475569',
        '--card': 'rgba(17,17,17,0.95)', '--border': 'rgba(50,50,70,0.4)'
    }
};

const ACCENTS = {
    blue: { '--blue': '#0A84FF', '--purple': '#7C3AED', '--blue-l': '#60b3ff', '--purp-l': '#b08cff', '--green': '#00e5a0' },
    purple: { '--blue': '#7C3AED', '--purple': '#5b21b6', '--blue-l': '#b08cff', '--purp-l': '#a78bfa', '--green': '#00e5a0' },
    green: { '--blue': '#00c47a', '--purple': '#0A84FF', '--blue-l': '#00e5a0', '--purp-l': '#60b3ff', '--green': '#00e5a0' },
    orange: { '--blue': '#f97316', '--purple': '#ef4444', '--blue-l': '#fb923c', '--purp-l': '#f87171', '--green': '#00e5a0' },
    pink: { '--blue': '#ec4899', '--purple': '#7C3AED', '--blue-l': '#f472b6', '--purp-l': '#c084fc', '--green': '#00e5a0' },
    teal: { '--blue': '#14b8a6', '--purple': '#0ea5e9', '--blue-l': '#2dd4bf', '--purp-l': '#38bdf8', '--green': '#00e5a0' },
};

let currentTheme = localStorage.getItem('nx_theme') || 'dark';
let currentAccent = localStorage.getItem('nx_accent') || 'blue';
let currentFontSz = parseInt(localStorage.getItem('nx_font') || '16');

function applyTheme(name, el) {
    currentTheme = name;
    const body = document.body;
    body.classList.remove('light', 'midnight');
    if (name === 'light') body.classList.add('light');
    if (name === 'midnight') body.classList.add('midnight');
    // apply CSS vars for midnight
    if (THEMES[name]) {
        const vars = THEMES[name];
        Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    } else {
        // dark: reset to defaults
        ['--bg', '--bg2', '--bg3', '--bg4', '--text', '--text2', '--text3', '--card', '--border']
            .forEach(k => document.documentElement.style.removeProperty(k));
    }
    // update theme-color meta
    const metaColor = { dark: '#060d1a', light: '#f0f4f8', midnight: '#000000' };
    document.querySelector('meta[name="theme-color"]').content = metaColor[name] || '#060d1a';
    // UI active state
    document.querySelectorAll('.theme-opt').forEach(o => o.classList.remove('on'));
    if (el) el.classList.add('on');
    else {
        const tEl = document.getElementById('themeOpt' + name.charAt(0).toUpperCase() + name.slice(1));
        if (tEl) tEl.classList.add('on');
    }
    localStorage.setItem('nx_theme', name);
    toast(`Tema "${name}" aplicado`, '🎨');
}

function applyAccent(name, el) {
    currentAccent = name;
    const vars = ACCENTS[name];
    if (!vars) return;
    Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    document.querySelectorAll('.accent-btn').forEach(b => b.classList.remove('on'));
    if (el) el.classList.add('on');
    else { const aEl = document.getElementById('ac-' + name); if (aEl) aEl.classList.add('on'); }
    localStorage.setItem('nx_accent', name);
}

function changeFontSize(delta) {
    currentFontSz = Math.min(20, Math.max(13, currentFontSz + delta));
    document.documentElement.style.fontSize = currentFontSz + 'px';
    const lbl = document.getElementById('fontSizeLbl');
    if (lbl) lbl.textContent = currentFontSz + 'px';
    localStorage.setItem('nx_font', currentFontSz);
}

function loadSavedPrefs() {
    applyTheme(currentTheme, null);
    applyAccent(currentAccent, null);
    document.documentElement.style.fontSize = currentFontSz + 'px';
    const lbl = document.getElementById('fontSizeLbl');
    if (lbl) lbl.textContent = currentFontSz + 'px';
    // toggles
    const prefs = JSON.parse(localStorage.getItem('nx_prefs') || '{}');
    if (document.getElementById('togStockAlert')) document.getElementById('togStockAlert').checked = prefs.stockAlert !== false;
    if (document.getElementById('togFiadoAlert')) document.getElementById('togFiadoAlert').checked = prefs.fiadoAlert !== false;
    if (document.getElementById('togSound')) document.getElementById('togSound').checked = prefs.sound === true;
    if (document.getElementById('bizName') && prefs.bizName) document.getElementById('bizName').value = prefs.bizName;
    if (document.getElementById('bizCity') && prefs.bizCity) document.getElementById('bizCity').value = prefs.bizCity;
    if (document.getElementById('currency') && prefs.currency) document.getElementById('currency').value = prefs.currency;
    if (prefs.soundId) { selectedSoundId = prefs.soundId; localStorage.setItem('nx_sound', prefs.soundId); }
    if (prefs.volume !== undefined) { soundVolume = prefs.volume; localStorage.setItem('nx_vol', prefs.volume); }
    // update Firebase badge in settings
    setTimeout(() => {
        const b = document.getElementById('fbSetBadge');
        const d = document.getElementById('fbSyncDesc');
        if (b && d) {
            const live = document.getElementById('fbBadge')?.classList.contains('live');
            b.className = 'fb-status ' + (live ? 'live' : 'demo');
            b.innerHTML = '<div class="fb-dot"></div><span>' + (live ? 'Conectado' : 'Demo') + '</span>';
            d.textContent = live ? 'nexora-bodega-v2 · Firebase Firestore' : 'Usando datos locales de demostración';
        }
    }, 2000);
}

function savePref() {
    const prefs = {
        stockAlert: document.getElementById('togStockAlert')?.checked,
        fiadoAlert: document.getElementById('togFiadoAlert')?.checked,
        sound: document.getElementById('togSound')?.checked,
        bizName: document.getElementById('bizName')?.value,
        bizCity: document.getElementById('bizCity')?.value,
        currency: document.getElementById('currency')?.value,
        soundId: selectedSoundId,
        volume: soundVolume,
    };
    localStorage.setItem('nx_prefs', JSON.stringify(prefs));
}

function saveSettings() {
    savePref();
    toast('Ajustes guardados correctamente', '✅');
}

// ============================================================
// EDIT PRODUCT
// ============================================================
let editEmojiSelected = '📦';
let editEmojiCat = 'Bebidas';
let deletingProductId = null;

function openEditProduct(id) {
    const p = DB_PRODUCTS.find(x => x.id === id);
    if (!p) return;
    document.getElementById('eProdId').value = id;
    document.getElementById('eNm').value = p.name || '';
    document.getElementById('ePr').value = p.price || '';
    document.getElementById('eSt').value = p.stock || '';
    document.getElementById('eMin').value = p.minStock || 5;
    document.getElementById('eCod').value = p.barcode || '';
    document.getElementById('eImgUrl').value = p.imageUrl || '';
    document.getElementById('eCat').value = p.cat || 'Bebidas';
    // emoji
    editEmojiSelected = p.emoji || '📦';
    document.getElementById('eEm').value = editEmojiSelected;
    document.getElementById('eEmojiPreview').textContent = editEmojiSelected;
    // image preview
    const img = document.getElementById('eImgUrlImg');
    const fb = document.getElementById('eImgUrlFallback');
    const wrap = document.getElementById('eImgUrlPreview');
    if (p.imageUrl) {
        img.src = p.imageUrl;
        img.style.display = 'block';
        fb.style.display = 'none';
        img.onload = () => wrap.classList.add('loaded');
        img.onerror = () => { img.style.display = 'none'; fb.style.display = 'flex'; fb.textContent = editEmojiSelected; wrap.classList.add('error'); };
    } else {
        img.style.display = 'none'; img.src = '';
        fb.style.display = 'flex'; fb.textContent = editEmojiSelected;
        wrap.classList.remove('loaded', 'error');
    }
    // close edit emoji panel
    const ep = document.getElementById('eEmojiPanel');
    if (ep) ep.classList.remove('open');
    openM('mEditProd');
}

async function updateProduct() {
    const id = document.getElementById('eProdId').value;
    const nm = document.getElementById('eNm').value.trim();
    const pr = parseFloat(document.getElementById('ePr').value) || 0;
    const st = parseInt(document.getElementById('eSt').value) || 0;
    const cat = document.getElementById('eCat').value;
    const min = parseInt(document.getElementById('eMin').value) || 5;
    const cod = document.getElementById('eCod').value.trim();
    const em = document.getElementById('eEm').value || '📦';
    const imgUrl = document.getElementById('eImgUrl').value.trim();
    if (!nm) { toast('Ingresa el nombre', '⚠️', 'warn'); return; }
    const data = { name: nm, price: pr, stock: st, cat, minStock: min, barcode: cod, emoji: em, imageUrl: imgUrl };
    try {
        if (fbReady && window._db) {
            const { updateDoc, doc } = window._fs;
            await updateDoc(doc(window._db, 'productos', id), data);
            await loadFromFirebase();
        } else {
            const idx = DB_PRODUCTS.findIndex(x => x.id === id);
            if (idx !== -1) DB_PRODUCTS[idx] = { ...DB_PRODUCTS[idx], ...data };
            refreshAll();
        }
        closeM('mEditProd');
        toast(`✅ ${nm} actualizado`, '✅');
    } catch (e) { console.error(e); toast('Error al actualizar', '❌', 'err'); }
}

function confirmDeleteProduct() {
    const id = document.getElementById('eProdId').value;
    const p = DB_PRODUCTS.find(x => x.id === id);
    if (!p) return;
    deletingProductId = id;
    document.getElementById('delProdName').textContent = `"${p.name}"`;
    closeM('mEditProd');
    openM('mConfirmDelete');
}

async function deleteProduct() {
    if (!deletingProductId) return;
    try {
        if (fbReady && window._db) {
            const { deleteDoc, doc } = window._fs;
            await deleteDoc(doc(window._db, 'productos', deletingProductId));
            await loadFromFirebase();
        } else {
            DB_PRODUCTS = DB_PRODUCTS.filter(x => x.id !== deletingProductId);
            refreshAll();
        }
        closeM('mConfirmDelete');
        deletingProductId = null;
        toast('Producto eliminado', '🗑️');
    } catch (e) { console.error(e); toast('Error al eliminar', '❌', 'err'); }
}

// Edit product emoji picker (separate instance)
function buildEditEmojiPicker() {
    const tabs = document.getElementById('eEcatTabs');
    tabs.innerHTML = Object.keys(EMOJI_CATALOG).map(cat => `
    <button class="ecat-tab ${cat === editEmojiCat ? 'on' : ''}" onclick="switchEditEcat('${cat}')">${cat}</button>
  `).join('');
    renderEditEmojiGrid();
}
function switchEditEcat(cat) {
    editEmojiCat = cat;
    document.querySelectorAll('#eEcatTabs .ecat-tab').forEach(t => {
        t.classList.toggle('on', t.textContent === cat);
    });
    renderEditEmojiGrid();
}
function renderEditEmojiGrid() {
    const grid = document.getElementById('eEmojiGrid');
    const emojis = EMOJI_CATALOG[editEmojiCat] || [];
    grid.innerHTML = emojis.map(e => `
    <button class="emoji-btn ${e === editEmojiSelected ? 'selected' : ''}" onclick="pickEditEmoji('${e}')">${e}</button>
  `).join('');
}
function pickEditEmoji(em) {
    editEmojiSelected = em;
    document.getElementById('eEm').value = em;
    document.getElementById('eEmojiPreview').textContent = em;
    const fb = document.getElementById('eImgUrlFallback');
    if (fb) fb.textContent = em;
    renderEditEmojiGrid();
    const prev = document.getElementById('eEmojiPreview');
    prev.style.transform = 'scale(1.2)';
    setTimeout(() => prev.style.transform = '', 200);
}
function toggleEditEmojiPicker() {
    const panel = document.getElementById('eEmojiPanel');
    if (!panel.classList.contains('open')) buildEditEmojiPicker();
    panel.classList.toggle('open');
}
function previewEditImgUrl(url) {
    const wrap = document.getElementById('eImgUrlPreview');
    const img = document.getElementById('eImgUrlImg');
    const fb = document.getElementById('eImgUrlFallback');
    if (!url.trim()) {
        img.style.display = 'none'; img.src = '';
        fb.style.display = 'flex'; fb.textContent = document.getElementById('eEm').value || '📦';
        wrap.classList.remove('loaded', 'error'); return;
    }
    img.src = url; img.style.display = 'block'; fb.style.display = 'none';
    img.onload = () => { wrap.classList.add('loaded'); wrap.classList.remove('error'); };
    img.onerror = () => { img.style.display = 'none'; fb.style.display = 'flex'; fb.textContent = document.getElementById('eEm').value || '📦'; wrap.classList.add('error'); wrap.classList.remove('loaded'); };
}

// Init prefs on load
document.addEventListener('DOMContentLoaded', loadSavedPrefs);
setTimeout(loadSavedPrefs, 100);


// ============================================================
// SOUND SYSTEM — Web Audio API (no external files needed)
// ============================================================
const SOUNDS = [
    {
        id: 'cash',
        name: 'Caja registradora',
        desc: 'Clásico "cha-ching"',
        icon: '🛒',
        generate: (ctx, vol) => {
            // cha-ching: click + ring
            const t = ctx.currentTime;
            // click
            const buf1 = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
            const d1 = buf1.getChannelData(0);
            for (let i = 0; i < d1.length; i++) d1[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d1.length, 3);
            const src1 = ctx.createBufferSource(); src1.buffer = buf1;
            const g1 = ctx.createGain(); g1.gain.value = vol * 0.6;
            src1.connect(g1); g1.connect(ctx.destination); src1.start(t);
            // ring: two tones
            [[880, 0.1], [1108, 0.15], [880, 0.25], [1318, 0.3]].forEach(([freq, delay]) => {
                const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
                const g = ctx.createGain();
                g.gain.setValueAtTime(0, t + delay);
                g.gain.linearRampToValueAtTime(vol * 0.4, t + delay + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.18);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t + delay); osc.stop(t + delay + 0.2);
            });
        }
    },
    {
        id: 'beep',
        name: 'Beep limpio',
        desc: 'Tono corto y claro',
        icon: '📳',
        generate: (ctx, vol) => {
            const t = ctx.currentTime;
            [0, 0.12].forEach(delay => {
                const osc = ctx.createOscillator(); osc.type = 'sine';
                osc.frequency.setValueAtTime(880, t + delay);
                osc.frequency.linearRampToValueAtTime(1100, t + delay + 0.06);
                const g = ctx.createGain();
                g.gain.setValueAtTime(0, t + delay);
                g.gain.linearRampToValueAtTime(vol * 0.5, t + delay + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.10);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t + delay); osc.stop(t + delay + 0.12);
            });
        }
    },
    {
        id: 'chime',
        name: 'Campanita',
        desc: 'Tono melodioso suave',
        icon: '🔔',
        generate: (ctx, vol) => {
            const t = ctx.currentTime;
            [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.32]].forEach(([freq, delay]) => {
                const osc = ctx.createOscillator(); osc.type = 'sine';
                osc.frequency.value = freq;
                const g = ctx.createGain();
                g.gain.setValueAtTime(0, t + delay);
                g.gain.linearRampToValueAtTime(vol * 0.35, t + delay + 0.015);
                g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.55);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t + delay); osc.stop(t + delay + 0.6);
            });
        }
    },
    {
        id: 'success',
        name: 'Éxito',
        desc: 'Fanfarria corta positiva',
        icon: '🎉',
        generate: (ctx, vol) => {
            const t = ctx.currentTime;
            [[523, 0, 0.08], [659, 0.09, 0.08], [784, 0.18, 0.08], [1046, 0.28, 0.25]].forEach(([freq, delay, dur]) => {
                const osc = ctx.createOscillator(); osc.type = 'triangle';
                osc.frequency.value = freq;
                const g = ctx.createGain();
                g.gain.setValueAtTime(0, t + delay);
                g.gain.linearRampToValueAtTime(vol * 0.38, t + delay + 0.02);
                g.gain.setValueAtTime(vol * 0.38, t + delay + dur - 0.04);
                g.gain.linearRampToValueAtTime(0, t + delay + dur);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t + delay); osc.stop(t + delay + dur + 0.02);
            });
        }
    },
    {
        id: 'pop',
        name: 'Pop suave',
        desc: 'Clic discreto y rápido',
        icon: '✨',
        generate: (ctx, vol) => {
            const t = ctx.currentTime;
            const osc = ctx.createOscillator(); osc.type = 'sine';
            osc.frequency.setValueAtTime(200, t);
            osc.frequency.exponentialRampToValueAtTime(600, t + 0.04);
            const g = ctx.createGain();
            g.gain.setValueAtTime(vol * 0.6, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.09);
        }
    },
    {
        id: 'arcade',
        name: 'Arcade',
        desc: 'Sonido retro de videojuego',
        icon: '🎮',
        generate: (ctx, vol) => {
            const t = ctx.currentTime;
            [[220, 0], [330, 0.06], [440, 0.12], [660, 0.18], [880, 0.24], [1100, 0.30]].forEach(([freq, delay]) => {
                const osc = ctx.createOscillator(); osc.type = 'square';
                osc.frequency.value = freq;
                const g = ctx.createGain();
                g.gain.setValueAtTime(vol * 0.18, t + delay);
                g.gain.linearRampToValueAtTime(0, t + delay + 0.055);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(t + delay); osc.stop(t + delay + 0.06);
            });
        }
    },
    {
        id: 'none',
        name: 'Sin sonido',
        desc: 'Venta silenciosa',
        icon: '🔇',
        generate: () => { }
    },
];

let audioCtx = null;
let selectedSoundId = localStorage.getItem('nx_sound') || 'cash';
let soundVolume = parseFloat(localStorage.getItem('nx_vol') || '0.7');

function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function playSound(id) {
    const togSound = document.getElementById('togSound');
    if (togSound && !togSound.checked) return;
    const sound = SOUNDS.find(s => s.id === (id || selectedSoundId));
    if (!sound || sound.id === 'none') return;
    try {
        const ctx = getAudioCtx();
        sound.generate(ctx, soundVolume);
    } catch (e) { console.warn('Audio error:', e); }
}

function previewSound(id, e) {
    e.stopPropagation();
    playSound(id);
}

function selectSound(id) {
    selectedSoundId = id;
    localStorage.setItem('nx_sound', id);
    renderSoundGrid();
    savePref();
}

function updateVolume(val) {
    soundVolume = val / 100;
    localStorage.setItem('nx_vol', soundVolume);
    const lbl = document.getElementById('volLbl');
    if (lbl) lbl.textContent = val + '%';
    // update slider gradient
    const slider = document.getElementById('volumeSlider');
    if (slider) slider.style.background = `linear-gradient(to right, var(--blue) 0%, var(--blue) ${val}%, var(--bg4) ${val}%)`;
}

function renderSoundGrid() {
    const grid = document.getElementById('soundGrid');
    if (!grid) return;
    grid.innerHTML = SOUNDS.map(s => `
    <div class="sound-opt ${s.id === selectedSoundId ? 'on' : ''}" onclick="selectSound('${s.id}')">
      <div class="sound-ic">${s.icon}</div>
      <div class="sound-info">
        <div class="sound-name">${s.name}</div>
        <div class="sound-desc">${s.desc}</div>
      </div>
      ${s.id !== 'none' ? `<button class="sound-play" onclick="previewSound('${s.id}',event)" title="Probar">▶</button>` : ''}
    </div>
  `).join('');
}

// Init sound grid when settings page is opened
const _origGo = window.go;
window.go = function (page, sbEl, bnEl) {
    if (_origGo) _origGo(page, sbEl, bnEl);
    if (page === 'ajustes') {
        setTimeout(() => {
            renderSoundGrid();
            const vol = Math.round(soundVolume * 100);
            const slider = document.getElementById('volumeSlider');
            if (slider) { slider.value = vol; updateVolume(vol); }
        }, 80);
    }
};

// Override finalizeSale to play sound  
const _origFinalize = window.finalize;
window.finalize = async function () {
    await _origFinalize();
};

// Hook into the modal showing after sale  
const _origOpenM2 = window.openM;
window.openM = function (id) {
    _origOpenM2(id);
    if (id === 'mSale') {
        setTimeout(() => playSound(), 150);
    }
};

// Load saved volume on start
(function initSoundPrefs() {
    const vol = Math.round(soundVolume * 100);
    setTimeout(() => {
        const slider = document.getElementById('volumeSlider');
        const lbl = document.getElementById('volLbl');
        if (slider) { slider.value = vol; updateVolume(vol); }
        if (lbl) lbl.textContent = vol + '%';
    }, 200);
})();


// ============================================================
// PDF EXPORT + WHATSAPP — Client Fiado History
// ============================================================
let currentClientId = null;

function getClientFiadoData() {
    const c = DB_CLIENTS.find(x => x.id === currentClientId);
    const hist = DB_FIADOS.filter(f => f.clientId === currentClientId);
    return { c, hist };
}

// ── Build the PDF HTML string ─────────────────────────────────
function buildFiadoHTML(c, hist, forPrint) {
    const pending = hist.filter(f => f.status !== 'pagado');
    const paid = hist.filter(f => f.status === 'pagado');
    const total = pending.reduce((s, f) => s + (f.total || 0), 0);
    const bizName = document.getElementById('bizName')?.value || 'Mi Bodega';
    const currency = document.getElementById('currency')?.value || 'S/';
    const today = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });

    const rowStyle = 'padding:10px 14px;border-bottom:1px solid #e8edf3;font-size:13px;display:flex;align-items:flex-start;gap:12px';
    const badgeStyle = (paid) => paid
        ? 'display:inline-block;padding:2px 8px;border-radius:5px;font-size:10px;font-weight:700;background:#d1fae5;color:#065f46;border:1px solid #a7f3d0'
        : 'display:inline-block;padding:2px 8px;border-radius:5px;font-size:10px;font-weight:700;background:#fef3c7;color:#92400e;border:1px solid #fde68a';

    const rows = hist.map(f => {
        const prods = (f.products || []).map(p => `${p.qty}× ${p.name} (${currency}${(p.price || 0).toFixed(2)})`).join('<br>');
        const isPaid = f.status === 'pagado';
        return `<div style="${rowStyle}">
      <div style="width:8px;height:8px;border-radius:50%;background:${isPaid ? '#10b981' : '#f59e0b'};margin-top:4px;flex-shrink:0"></div>
      <div style="flex:1">
        <div style="font-weight:600;margin-bottom:3px">${prods}</div>
        <div style="color:#6b7280;font-size:11px">${dateStr(f.date)}</div>
      </div>
      <div style="text-align:right;flex-shrink:0">
        <div style="font-weight:700;color:${isPaid ? '#10b981' : '#d97706'}">${currency}${(f.total || 0).toFixed(2)}</div>
        <div style="${badgeStyle(isPaid)}">${isPaid ? '✅ Pagado' : '⏳ Pendiente'}</div>
      </div>
    </div>`;
    }).join('');

    return `
    <div style="max-width:480px;margin:0 auto;font-family:'DM Sans',Arial,sans-serif;color:#0f172a;background:#fff;padding:${forPrint ? '20px' : '0'}">
      <!-- HEADER -->
      <div style="background:linear-gradient(135deg,#0A84FF,#7C3AED);padding:24px 24px 20px;border-radius:${forPrint ? '0' : '12px 12px 0 0'}">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
          <div style="width:40px;height:40px;background:rgba(255,255,255,.2);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:20px">📦</div>
          <div>
            <div style="font-size:18px;font-weight:800;color:#fff">${bizName}</div>
            <div style="font-size:11px;color:rgba(255,255,255,.75)">Estado de cuenta · ${today}</div>
          </div>
        </div>
      </div>

      <!-- CLIENTE -->
      <div style="background:#f8fafc;padding:16px 20px;border-bottom:1px solid #e2e8f0">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:42px;height:42px;border-radius:10px;background:linear-gradient(135deg,#0A84FF,#7C3AED);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;color:#fff;flex-shrink:0">
            ${(c.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          <div>
            <div style="font-size:16px;font-weight:800;color:#0f172a">${c.name}</div>
            <div style="font-size:12px;color:#64748b">📞 ${c.phone || '—'}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:14px">
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:10px;text-align:center">
            <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.8px;margin-bottom:3px">Pendiente</div>
            <div style="font-size:16px;font-weight:800;color:#f59e0b">${currency}${total.toFixed(2)}</div>
          </div>
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:10px;text-align:center">
            <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.8px;margin-bottom:3px">Límite</div>
            <div style="font-size:16px;font-weight:800;color:#0f172a">${currency}${(c.limit || 0).toFixed(2)}</div>
          </div>
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:10px;text-align:center">
            <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:.8px;margin-bottom:3px">Disponible</div>
            <div style="font-size:16px;font-weight:800;color:#10b981">${currency}${Math.max(0, (c.limit || 0) - total).toFixed(2)}</div>
          </div>
        </div>
        <!-- progress bar -->
        <div style="margin-top:10px">
          <div style="height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden">
            <div style="height:100%;border-radius:99px;background:${(total / (c.limit || 1)) * 100 < 40 ? '#10b981' : (total / (c.limit || 1)) * 100 < 75 ? '#f59e0b' : '#ef4444'};width:${Math.min(100, (total / (c.limit || 1)) * 100).toFixed(1)}%"></div>
          </div>
        </div>
      </div>

      <!-- HISTORIAL -->
      <div style="background:#fff;border:1px solid #e2e8f0;${forPrint ? '' : 'border-radius:0 0 12px 12px'}">
        <div style="padding:12px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.8px">
          Detalle de Fiados (${hist.length} registros)
        </div>
        ${rows || '<div style="padding:20px;text-align:center;color:#94a3b8;font-size:13px">Sin registros</div>'}
        <!-- TOTAL -->
        <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;background:#fefce8;border-top:2px solid #fde68a">
          <span style="font-size:14px;font-weight:700;color:#92400e">💰 Total a cancelar</span>
          <span style="font-size:20px;font-weight:800;color:#d97706">${currency}${total.toFixed(2)}</span>
        </div>
      </div>

      <!-- FOOTER -->
      <div style="padding:14px 16px;text-align:center;color:#94a3b8;font-size:11px;margin-top:8px">
        Generado por <strong>Nexora Bodega</strong> · ${today}
      </div>
    </div>
  `;
}

// ── EXPORT PDF ────────────────────────────────────────────────
function exportClientPDF() {
    const { c, hist } = getClientFiadoData();
    if (!c) return;

    // Create a hidden print-only element
    let root = document.getElementById('pdfRoot');
    if (!root) { root = document.createElement('div'); root.id = 'pdfRoot'; document.body.appendChild(root); }
    root.style.cssText = 'display:none;position:fixed;inset:0;background:#fff;z-index:99999;overflow:auto;padding:24px';
    root.innerHTML = buildFiadoHTML(c, hist, true);
    root.style.display = 'block';

    // Title for PDF
    const origTitle = document.title;
    document.title = `Fiado - ${c.name} - ${new Date().toLocaleDateString('es-PE')}`;

    setTimeout(() => {
        window.print();
        setTimeout(() => {
            root.style.display = 'none';
            document.title = origTitle;
        }, 500);
    }, 200);

    toast(`PDF generado para ${c.name}`, '📄');
}

// ── SEND WHATSAPP ─────────────────────────────────────────────
function sendWhatsApp() {
    const { c, hist } = getClientFiadoData();
    if (!c) return;

    const pending = hist.filter(f => f.status !== 'pagado');
    const total = pending.reduce((s, f) => s + (f.total || 0), 0);
    const bizName = document.getElementById('bizName')?.value || 'Mi Bodega';
    const currency = document.getElementById('currency')?.value || 'S/';
    const today = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });

    // Build WhatsApp message text
    let msg = `📦 *${bizName}*\n`;
    msg += `📋 *Estado de cuenta — ${today}*\n`;
    msg += `${'─'.repeat(30)}\n\n`;
    msg += `👤 *Cliente:* ${c.name}\n`;
    msg += `📞 *Teléfono:* ${c.phone || '—'}\n\n`;

    if (pending.length > 0) {
        msg += `🧾 *Fiados pendientes:*\n`;
        pending.forEach((f, i) => {
            const prods = (f.products || []).map(p => `  • ${p.qty}x ${p.name} — ${currency}${(p.price || 0).toFixed(2)}`).join('\n');
            msg += `\n*${i + 1}.* ${dateStr(f.date)}\n${prods}\n  💰 Subtotal: *${currency}${(f.total || 0).toFixed(2)}*\n`;
        });
        msg += `\n${'─'.repeat(30)}\n`;
        msg += `💰 *Total a cancelar: ${currency}${total.toFixed(2)}*\n`;
        msg += `📊 Límite de crédito: ${currency}${(c.limit || 0).toFixed(2)}\n`;
    } else {
        msg += `✅ *¡Sin deudas pendientes!*\n`;
        msg += `Gracias por mantener tu cuenta al día 🙏\n`;
    }

    msg += `\n_Mensaje generado por Nexora Bodega_`;

    // Clean phone: remove spaces and dashes
    let phone = (c.phone || '').replace(/[\s\-\(\)]/g, '');
    // Add Peru country code if local number
    if (phone.startsWith('9') && phone.length === 9) phone = '51' + phone;
    if (phone.startsWith('0')) phone = '51' + phone.slice(1);

    const waUrl = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    window.open(waUrl, '_blank');
    toast(`Abriendo WhatsApp para ${c.name}`, '💬');
}

