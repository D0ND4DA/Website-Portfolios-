// Products, product details and the bag. Swap PIECES for the real line.
const PIECES = [
  { id: 'crew-navy', name: 'Crest crewneck', shade: 'Navy', price: 68, kind: 'crew', color: '#2a3a5c', ink: INK.cream, text: 'The full crest across the chest in cream and teal, with the wordmark underneath.' },
  { id: 'hoodie-cream', name: 'Crest hoodie', shade: 'Cream', price: 82, kind: 'hoodie', color: '#efe4c8', ink: INK.navy, text: 'Front pocket, teal drawcords, and the crest sitting just above the pocket seam.' },
  { id: 'tee-teal', name: 'Yard tee', shade: 'Deep teal', price: 38, kind: 'tee', color: '#17736f', ink: INK.cream, text: 'The warm-weather version. Same crest, short sleeves.' },
  { id: 'crew-brick', name: 'Homecoming crewneck', shade: 'Brick', price: 68, kind: 'crew', color: '#a04f40', ink: INK.cream, text: 'Matched to the brick on the Yard. Made for October.' },
];
const $ = (id) => document.getElementById(id);
for (const p of PIECES) { p.art = drawGarment(p); p.src = p.art.toDataURL('image/png'); }

$('rail').innerHTML = PIECES.map((p, i) =>
  `<li><img src="${p.src}" alt="${p.shade} ${p.name.toLowerCase()} with the HU crest"><h3>${p.name}</h3>` +
  `<p>${p.shade}, $${p.price}</p><button type="button" data-piece="${i}" aria-label="Choose a size, ${p.name}">Choose a size</button></li>`).join('');
$('sizes').innerHTML = ['S', 'M', 'L', 'XL', '2XL'].map((s) =>
  `<label><input type="radio" name="size" id="size-${s}" value="${s}"${s === 'L' ? ' checked' : ''}><span>${s}</span></label>`).join('');

const SIZES = ['S', 'M', 'L', 'XL', '2XL'];
let bag = [], open = null;
try { bag = JSON.parse(localStorage.getItem('hu-bag') || '[]').filter((b) => PIECES.some((p) => p.id === b.id) && SIZES.includes(b.size)); } catch { bag = []; }

function drawBag() {
  $('bagCount').textContent = bag.length;
  const find = (b) => PIECES.find((p) => p.id === b.id);
  $('lines').innerHTML = bag.length
    ? bag.map((b, i) => { const p = find(b); return `<li><span>${p.name}, ${p.shade}<br>Size ${b.size}, $${p.price}</span><button type="button" data-drop="${i}" aria-label="Remove ${p.name}">Remove</button></li>`; }).join('')
    : '<li>Nothing in here yet. Pick something up from the Yard.</li>';
  $('total').textContent = bag.length ? `Total $${bag.reduce((s, b) => s + find(b).price, 0)}` : '';
  try { localStorage.setItem('hu-bag', JSON.stringify(bag)); } catch { /* bag lasts for this visit only */ }
}
function showPiece(i) {
  const p = (open = PIECES[i]);
  $('pImg').src = p.src; $('pImg').alt = `${p.shade} ${p.name.toLowerCase()}`;
  $('pName').textContent = p.name; $('pPrice').textContent = `${p.shade}, $${p.price}`; $('pText').textContent = p.text;
  $('said').textContent = ''; $('piece').showModal();
}
$('add').onclick = () => {
  const size = document.querySelector('[name=size]:checked').value;
  bag.push({ id: open.id, size }); drawBag();
  $('said').textContent = `Added to bag, size ${size}.`;
};
$('bagOpen').onclick = () => $('bag').showModal();
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-piece],[data-drop]');
  if (t?.dataset.piece) showPiece(+t.dataset.piece);
  if (t?.dataset.drop) { bag.splice(+t.dataset.drop, 1); drawBag(); }
  if (e.target.tagName === 'DIALOG') e.target.close();
});
drawBag();
