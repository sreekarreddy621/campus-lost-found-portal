const API = '/api';
let token = localStorage.getItem('campusToken') || '';
let currentUser = JSON.parse(localStorage.getItem('campusUser') || 'null');
let authMode = 'login';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(API + path, { ...options, headers });
  const data = await response.json().catch(() => ({ message: 'Unexpected server response' }));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

function syncAuth() {
  $('#loginBtn').classList.toggle('hidden', Boolean(token));
  $('#logoutBtn').classList.toggle('hidden', !token);
  $('#dashboard').classList.toggle('hidden', !token);
  $('#admin').classList.toggle('hidden', currentUser?.role !== 'admin');
}
function showAuth() { authMode = 'login'; renderAuthMode(); $('#authModal').classList.remove('hidden'); }
function renderAuthMode() {
  const registering = authMode === 'register';
  $('#authTitle').textContent = registering ? 'Create account' : 'Log in';
  $('#authSubmit').textContent = registering ? 'Create account' : 'Log in';
  $('#nameWrap').classList.toggle('hidden', !registering);
  $('#nameWrap input').required = registering;
  $('#authForm [name="password"]').autocomplete = registering ? 'new-password' : 'current-password';
  $('#toggleAuth').textContent = registering ? 'Already registered? Login' : 'New here? Create an account';
  $('#authMessage').textContent = '';
}
function logout() {
  token = ''; currentUser = null;
  localStorage.removeItem('campusToken'); localStorage.removeItem('campusUser');
  syncAuth(); loadDashboard();
}

$('#loginBtn').onclick = showAuth;
$('#logoutBtn').onclick = logout;
$('#closeModal').onclick = () => $('#authModal').classList.add('hidden');
$('#authBackdrop').onclick = () => $('#authModal').classList.add('hidden');
$('#toggleAuth').onclick = () => { authMode = authMode === 'login' ? 'register' : 'login'; renderAuthMode(); };
$('#reportTop').onclick = () => document.querySelector('#report').scrollIntoView({ behavior: 'smooth' });
$('#authForm').onsubmit = async event => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    const data = await api('/auth/' + authMode, { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
    token = data.token; currentUser = data.user;
    localStorage.setItem('campusToken', token); localStorage.setItem('campusUser', JSON.stringify(currentUser));
    $('#authModal').classList.add('hidden'); syncAuth(); await loadDashboard();
  } catch (error) { $('#authMessage').textContent = error.message; }
};

function card(item) {
  const emoji = { Electronics: '💻', Bags: '🎒', 'Books & Notes': '📚', 'ID Cards': '🪪', Keys: '🔑', Clothing: '🧥', Accessories: '⌚', Other: '📦' }[item.category] || '📦';
  return `<article class="item-card"><div class="item-image">${item.image ? `<img src="${esc(item.image)}" alt="${esc(item.title)}">` : emoji}</div><div class="item-content"><span class="pill ${esc(item.type)}">${esc(item.type)} item</span><h3>${esc(item.title)}</h3><p>${esc(item.description.slice(0, 110))}${item.description.length > 110 ? '…' : ''}</p><div class="item-meta"><span>⌖ ${esc(item.location)}</span><span>◷ ${new Date(item.date).toLocaleDateString()}</span></div><button class="btn btn-primary" onclick="openClaim('${esc(item._id)}')">${item.type === 'found' ? 'This is mine' : 'I found this item'}</button></div></article>`;
}
async function loadItems() {
  const params = new URLSearchParams({ q: $('#searchInput').value, type: $('#typeFilter').value, category: $('#categoryFilter').value, location: $('#locationFilter').value });
  try {
    const data = await api('/items?' + params);
    $('#itemsGrid').innerHTML = data.items.length ? data.items.map(card).join('') : '<div class="empty">No matching listings yet. Try changing your filters.</div>';
    $('#statItems').textContent = data.items.length;
  } catch (error) { $('#itemsGrid').innerHTML = `<div class="empty">${esc(error.message)}</div>`; }
}
let searchTimer;
['searchInput', 'typeFilter', 'categoryFilter', 'locationFilter'].forEach(id => $('#' + id).addEventListener(id === 'searchInput' || id === 'locationFilter' ? 'input' : 'change', () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadItems, 250); }));

window.openClaim = id => {
  if (!token) return showAuth();
  $('#claimForm').elements.itemId.value = id;
  $('#claimMessage').textContent = '';
  $('#claimModal').classList.remove('hidden');
};
$('#closeClaim').onclick = () => $('#claimModal').classList.add('hidden');
$('#claimBackdrop').onclick = () => $('#claimModal').classList.add('hidden');
$('#claimForm').onsubmit = async event => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    await api('/claims', { method: 'POST', body: JSON.stringify({ itemId: form.get('itemId'), message: form.get('message') }) });
    $('#claimMessage').textContent = 'Claim submitted successfully.'; event.target.reset(); await loadDashboard();
  } catch (error) { $('#claimMessage').textContent = error.message; }
};

$('#itemForm').onsubmit = async event => {
  event.preventDefault();
  if (!token) return showAuth();
  const form = new FormData(event.target);
  const matchData = { title: form.get('title'), category: form.get('category'), location: form.get('location') };
  try {
    const duplicates = await api('/items/duplicates', { method: 'POST', body: JSON.stringify(matchData) });
    if (duplicates.matches.length) {
      const matches = duplicates.matches.map(item => `• ${item.title} — ${item.category}, ${item.location}`).join('\n');
      if (!window.confirm(`Similar open listing${duplicates.matches.length > 1 ? 's' : ''} found:\n\n${matches}\n\nSubmit this report anyway?`)) return;
    }
    await api('/items', { method: 'POST', body: form });
    $('#formMessage').textContent = 'Your report has been submitted.'; event.target.reset();
    await Promise.all([loadItems(), loadDashboard()]);
  } catch (error) { $('#formMessage').textContent = error.message; }
};

window.updateMyItem = async (id, status) => {
  try { await api('/items/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }); await loadDashboard(); await loadItems(); }
  catch (error) { window.alert(error.message); }
};
window.editMyItemTitle = async (id, oldTitle) => {
  const title = window.prompt('Update the item name:', oldTitle);
  if (!title || title.trim() === oldTitle) return;
  try { await api('/items/' + id, { method: 'PATCH', body: JSON.stringify({ title: title.trim() }) }); await loadDashboard(); await loadItems(); }
  catch (error) { window.alert(error.message); }
};
$('#myItems').addEventListener('click', event => {
  const button = event.target.closest('[data-edit-title]');
  if (button) window.editMyItemTitle(button.dataset.id, button.dataset.title);
});
window.deleteItem = async (id) => {
  if (!window.confirm('Delete this listing and its claims? This cannot be undone.')) return;
  try { await api('/items/' + id, { method: 'DELETE' }); await Promise.all([loadDashboard(), loadItems()]); }
  catch (error) { window.alert(error.message); }
};
window.reviewClaim = async (id, status) => {
  try { await api('/claims/' + id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) }); await loadDashboard(); }
  catch (error) { window.alert(error.message); }
};
window.adminSetItemStatus = async (id, status) => {
  try { await api('/admin/items/' + id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) }); await loadAdmin(); await loadItems(); }
  catch (error) { window.alert(error.message); }
};
window.adminDeleteItem = async id => {
  if (!window.confirm('Delete this listing and all related claims? This cannot be undone.')) return;
  try { await api('/admin/items/' + id, { method: 'DELETE' }); await loadAdmin(); await loadItems(); }
  catch (error) { window.alert(error.message); }
};

async function loadDashboard() {
  if (!token) {
    $('#myItems').textContent = 'Log in to see your listings.';
    $('#myClaims').textContent = 'Log in to see your claims.';
    $('#receivedClaims').textContent = 'Log in to review claims on your listings.';
    return;
  }
  try {
    const [items, claims, received] = await Promise.all([api('/items/mine'), api('/claims/mine'), api('/claims/received')]);
    $('#myItems').innerHTML = items.items.length ? items.items.map(item => `<div class="dashboard-row"><div><strong>${esc(item.title)}</strong><br><small>${esc(item.status)} · ${esc(item.location)}</small></div><div class="row-actions"><button class="text-button" data-edit-title data-id="${esc(item._id)}" data-title="${esc(item.title)}">Edit</button><button class="text-button" onclick="updateMyItem('${esc(item._id)}','${item.type === 'found' ? 'returned' : 'closed'}')">Close</button><button class="text-button" onclick="deleteItem('${esc(item._id)}')">Delete</button></div></div>`).join('') : 'No listings yet.';
    const claimRows = claims.claims.map(claim => `<div class="dashboard-row"><strong>${esc(claim.item?.title || 'Removed item')}</strong><span>${esc(claim.status)}</span></div>`).join('');
    $('#myClaims').innerHTML = claimRows || 'No claims yet.';
    $('#receivedClaims').innerHTML = received.claims.length ? received.claims.map(claim => `<div class="dashboard-row"><div><strong>${esc(claim.item?.title || 'Removed item')}</strong><br><small>${esc(claim.claimant?.name || 'Student')} · ${esc(claim.status)}</small><p>${esc(claim.message)}</p></div>${claim.status === 'pending' ? `<div class="row-actions"><button class="text-button" onclick="reviewClaim('${esc(claim._id)}','approved')">Approve</button><button class="text-button" onclick="reviewClaim('${esc(claim._id)}','rejected')">Reject</button></div>` : ''}</div>`).join('') : 'No claims received.';
    if (currentUser?.role === 'admin') await loadAdmin();
  } catch (error) {
    if (error.message.toLowerCase().includes('token')) logout();
  }
}
async function loadAdmin() {
  try {
    const [stats, items, claims] = await Promise.all([api('/admin/stats'), api('/admin/items'), api('/admin/claims')]);
    $('#adminStats').innerHTML = Object.entries(stats.stats).map(([key, value]) => `<div><strong>${value}</strong><span>${esc(key)}</span></div>`).join('');
    $('#adminItems').innerHTML = items.items.map(item => `<div class="dashboard-row"><div><strong>${esc(item.title)}</strong><br><small>${esc(item.type)} · ${esc(item.reportedBy?.name || 'Unknown')} · ${esc(item.location)}</small></div><div class="row-actions"><select aria-label="Listing status" onchange="adminSetItemStatus('${esc(item._id)}',this.value)">${['open', 'claimed', 'returned', 'closed'].map(status => `<option value="${status}" ${item.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select><button class="text-button" onclick="adminDeleteItem('${esc(item._id)}')">Delete</button></div></div>`).join('') || 'No listings yet.';
    $('#adminClaims').innerHTML = claims.claims.map(claim => `<div class="dashboard-row"><div><strong>${esc(claim.item?.title || 'Item')} · ${esc(claim.claimant?.name || 'Student')}</strong><br><small>${esc(claim.status)}</small><p>${esc(claim.message)}</p></div>${claim.status === 'pending' ? `<div class="row-actions"><button class="text-button" onclick="reviewClaim('${esc(claim._id)}','approved')">Approve</button><button class="text-button" onclick="reviewClaim('${esc(claim._id)}','rejected')">Reject</button></div>` : ''}</div>`).join('') || 'No claims yet.';
  } catch (error) { console.error(error); }
}
async function loadStats() {
  try {
    const data = await api('/items?limit=50');
    $('#statItems').textContent = data.items.length;
    $('#statLost').textContent = data.items.filter(item => item.type === 'lost').length;
    $('#statFound').textContent = data.items.filter(item => item.type === 'found').length;
  } catch (error) { console.warn(error); }
}

syncAuth(); loadItems(); loadStats(); loadDashboard();
