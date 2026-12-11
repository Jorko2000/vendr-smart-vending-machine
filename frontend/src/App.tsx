import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity, ArrowUpRight, Check, ChevronDown, CircleAlert, Coins, CupSoda, Edit3,
  Info, Leaf, Plus, RotateCcw, ShieldCheck,
  ShoppingBag, Sparkles, Trash2, Wallet, X,
} from 'lucide-react';
import { api, formatEuro } from './lib/api';
import { validateProductDraft, type ProductDraft } from './lib/productRules';
import { useProductStore } from './store/productStore';
import type { CoinAmount, Product, PurchaseReceipt } from './types';
import './styles/global.css';

const COINS = [
  { cents: 1, label: '1¢' }, { cents: 2, label: '2¢' }, { cents: 5, label: '5¢' },
  { cents: 10, label: '10¢' }, { cents: 20, label: '20¢' }, { cents: 50, label: '50¢' },
  { cents: 100, label: '€1' }, { cents: 200, label: '€2' },
];

const EMPTY_DRAFT: ProductDraft = {
  name: '', sku: '', description: '', category: 'Coffee', price: '', stock: '8', emoji: '✨',
};

function coinSummary(coins: CoinAmount[]): string {
  if (!coins.length) return 'No coins';
  return coins.map((coin) => `${coin.count} × ${coin.label}`).join(' · ');
}

function App() {
  const queryClient = useQueryClient();
  const products = useProductStore((state) => state.products);
  const loaded = useProductStore((state) => state.loaded);
  const setProducts = useProductStore((state) => state.setProducts);
  const addProduct = useProductStore((state) => state.addProduct);
  const updateProduct = useProductStore((state) => state.updateProduct);
  const removeProduct = useProductStore((state) => state.removeProduct);
  const decrementStock = useProductStore((state) => state.decrementStock);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [category, setCategory] = useState('All items');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [isManaging, setIsManaging] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [receipt, setReceipt] = useState<PurchaseReceipt | null>(null);
  const [busy, setBusy] = useState(false);

  const catalogueQuery = useQuery({ queryKey: ['catalogue'], queryFn: api.products, retry: 1 });
  const machineQuery = useQuery({ queryKey: ['machine'], queryFn: api.machineState, refetchInterval: 12_000 });
  const machine = machineQuery.data;
  const machineStatus = machineQuery.isError ? 'MACHINE OFFLINE' : machineQuery.isSuccess ? 'MACHINE ONLINE' : 'CONNECTING';
  const machineStatusClass = machineQuery.isError ? 'offline' : machineQuery.isSuccess ? 'online' : 'connecting';
  const selectedProduct = products.find((product) => product.id === selectedId) ?? null;
  const categories = useMemo(() => ['All items', ...new Set(products.map((product) => product.category))], [products]);
  const visibleProducts = products.filter((product) => category === 'All items' || product.category === category);
  const totalUnits = products.reduce((sum, product) => sum + product.stock, 0);
  const availableProducts = products.filter((product) => product.stock > 0).length;

  useEffect(() => {
    if (catalogueQuery.data && !loaded) setProducts(catalogueQuery.data);
  }, [catalogueQuery.data, loaded, setProducts]);

  async function insertCoin(cents: number) {
    setBusy(true); setFeedback(null);
    try {
      const result = await api.insertCoin(cents);
      queryClient.setQueryData(['machine'], result.machine);
      setFeedback({ kind: 'success', message: result.message });
    } catch (error) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Coin could not be accepted.' });
    } finally { setBusy(false); }
  }

  async function buyProduct() {
    if (!selectedProduct || !machine || selectedProduct.stock < 1) return;
    setBusy(true); setFeedback(null);
    try {
      const result = await api.purchase(selectedProduct);
      queryClient.setQueryData(['machine'], result.machine);
      decrementStock(selectedProduct.id);
      setReceipt(result);
      setFeedback({ kind: 'success', message: `${result.productName} dispensed successfully.` });
    } catch (error) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Purchase could not be completed.' });
    } finally { setBusy(false); }
  }

  async function resetSession() {
    setBusy(true); setFeedback(null);
    try {
      const result = await api.reset();
      queryClient.setQueryData(['machine'], result.machine);
      setFeedback({ kind: 'success', message: result.message + (result.coins.length ? ` Returned: ${coinSummary(result.coins)}.` : '') });
    } catch (error) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'Could not reset the session.' });
    } finally { setBusy(false); }
  }

  function openCreate() {
    setEditingId(null); setDraft(EMPTY_DRAFT); setFormError(''); setIsManaging(true);
  }
  function openEdit(product: Product) {
    setEditingId(product.id);
    setDraft({
      name: product.name, sku: product.sku, description: product.description, category: product.category,
      price: (product.priceCents / 100).toFixed(2), stock: String(product.stock), emoji: product.emoji,
    });
    setFormError(''); setIsManaging(true);
  }
  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateProductDraft(draft, products, editingId ?? undefined);
    if (validation) { setFormError(validation); return; }
    const existing = editingId ? products.find((product) => product.id === editingId) : undefined;
    const product: Product = {
      id: existing?.id ?? `local-${crypto.randomUUID()}`,
      sku: draft.sku.trim().toUpperCase(), name: draft.name.trim(), description: draft.description.trim(),
      category: draft.category.trim(), priceCents: Math.round(Number(draft.price.replace(',', '.')) * 100),
      stock: Number(draft.stock), emoji: draft.emoji.trim() || '✨', accent: existing?.accent ?? 'mint',
    };
    if (existing) updateProduct(product); else addProduct(product);
    setIsManaging(false); setFeedback({ kind: 'success', message: existing ? 'Product updated in application state.' : 'Product added to application state.' });
  }
  function deleteProduct(product: Product) {
    if (!window.confirm(`Remove ${product.name} from this application session?`)) return;
    removeProduct(product.id);
    if (selectedId === product.id) setSelectedId(null);
    setFeedback({ kind: 'success', message: `${product.name} removed from application state.` });
  }

  const canBuy = Boolean(selectedProduct && machine && selectedProduct.stock > 0 && machine.balanceCents >= selectedProduct.priceCents && !busy);

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="VENDR home">
          <span className="brand-mark"><CupSoda size={23} strokeWidth={2.2} /></span>
          <span>VENDR<span className="brand-dot">.</span><small>SMART REFRESHMENT</small></span>
        </a>
        <div className="topbar-right">
          <div className={`system-status ${machineStatusClass}`} role="status"><span className="status-dot" /> {machineStatus}</div>
          <a className="ops-link" href={window.VENDR_CONFIG?.adminAppUrl ?? 'http://localhost:4300'} target="_blank" rel="noreferrer">Ops console <ArrowUpRight size={14} /></a>
          <button className="manage-trigger" onClick={openCreate}><Plus size={16} /> Add product</button>
        </div>
      </header>

      <main id="top" className="page-content">
        <section className="intro-row">
          <div>
            <div className="eyebrow"><Sparkles size={14} /> A LITTLE BETTER BREAK</div>
            <h1>Good things.<br /><span>On demand.</span></h1>
            <p className="intro-copy">Thoughtfully picked essentials, ready when you are.</p>
          </div>
          <div className="intro-stats">
            <div className="intro-stat"><span>PRODUCT TYPES</span><strong>{String(availableProducts).padStart(2, '0')}</strong></div>
            <div className="stat-separator" />
            <div className="intro-stat"><span>UNITS AVAILABLE</span><strong>{String(totalUnits).padStart(2, '0')}</strong></div>
            <div className="stat-separator" />
            <div className="intro-stat"><span>PAYMENT</span><strong>EUR <small>●</small></strong></div>
          </div>
        </section>

        <div className="workspace-grid">
          <section className="catalogue-panel">
            <div className="section-heading">
              <div><span className="section-kicker">THE SELECTION</span><h2>Find your something.</h2></div>
              <button className="text-button" onClick={openCreate}>Add product <Plus size={14} /></button>
            </div>
            <div className="filter-row" role="group" aria-label="Filter products by category">
              {categories.map((item) => <button key={item} className={`filter-chip ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}
            </div>

            {catalogueQuery.isLoading && !loaded && <div className="loading-panel"><div className="spinner" /> Loading fresh picks from the catalogue…</div>}
            {catalogueQuery.isError && !loaded && <div className="error-panel"><CircleAlert size={20} /><div><strong>Catalogue unavailable</strong><p>{catalogueQuery.error.message}</p><button className="text-button" onClick={() => catalogueQuery.refetch()}>Try again</button></div></div>}
            {loaded && <div className="product-grid">
              {visibleProducts.map((product) => {
                const selected = selectedId === product.id;
                return <article key={product.id} className={`product-card ${selected ? 'selected' : ''} ${product.stock === 0 ? 'sold-out' : ''}`}>
                  <button className="product-select" onClick={() => setSelectedId(selected ? null : product.id)} disabled={product.stock === 0} aria-pressed={selected} aria-label={`Select ${product.name}`}>
                    <div className={`product-visual tone-${product.accent}`}>
                      <span className="product-emoji">{product.emoji}</span>
                      <span className="product-category">{product.category}</span>
                      {selected && <span className="selected-check"><Check size={14} /></span>}
                    </div>
                    <div className="product-info">
                      <div className="product-name-line"><h3>{product.name}</h3><span className="product-price">{formatEuro(product.priceCents)}</span></div>
                      <p>{product.description}</p>
                      <div className="product-meta"><span>{product.sku}</span><span className={product.stock <= 2 ? 'low-stock' : ''}>{product.stock === 0 ? 'Sold out' : `${product.stock} in stock`}</span></div>
                    </div>
                  </button>
                  <div className="card-actions">
                    <button className="mini-action" onClick={() => openEdit(product)} aria-label={`Edit ${product.name}`}><Edit3 size={14} /> Edit</button>
                    <button className="mini-action danger-action" onClick={() => deleteProduct(product)} aria-label={`Delete ${product.name}`}><Trash2 size={14} /></button>
                  </div>
                </article>;
              })}
              {visibleProducts.length === 0 && <div className="empty-state">No products in this category yet.</div>}
            </div>}
            <div className="catalogue-footnote"><ShieldCheck size={15} /> Product changes are session-only and are never written back to the mock catalogue.</div>
          </section>

          <aside className="machine-panel">
            <div className="machine-topline"><span className="machine-label"><Activity size={14} /> VENDING UNIT 01</span><span className="machine-live">LIVE</span></div>
            <div className="machine-display">
              <div className="display-top"><span>AVAILABLE CREDIT</span><span>EUR / €</span></div>
              <div className="credit-value">{formatEuro(machine?.balanceCents ?? 0)}</div>
              <div className="credit-track"><span style={{ width: `${Math.min(100, ((machine?.balanceCents ?? 0) / (machine?.maxCreditCents || 2000)) * 100)}%` }} /></div>
              <div className="display-bottom"><span>MAX CREDIT {formatEuro(machine?.maxCreditCents ?? 2000)}</span><span>{machine?.balanceCents ? 'READY TO BUY' : 'INSERT COINS'}</span></div>
            </div>

            <div className="machine-section">
              <div className="machine-section-title"><span>01 / SELECT ITEM</span><ChevronDown size={15} /></div>
              {selectedProduct ? <div className="selected-product-row">
                <span className={`selected-product-icon tone-${selectedProduct.accent}`}>{selectedProduct.emoji}</span>
                <div className="selected-product-copy"><strong>{selectedProduct.name}</strong><small>{selectedProduct.stock} units remaining</small></div>
                <strong className="selected-price">{formatEuro(selectedProduct.priceCents)}</strong>
              </div> : <div className="selection-placeholder"><ShoppingBag size={18} /><span>Choose an item from the selection</span></div>}
            </div>

            <div className="machine-section coin-section">
              <div className="machine-section-title"><span>02 / INSERT COINS</span><span className="accepted-label">8 DENOMINATIONS</span></div>
              <div className="coin-grid">
                {COINS.map((coin) => <button key={coin.cents} className="coin-button" disabled={busy || !machine || machine.balanceCents + coin.cents > machine.maxCreditCents} onClick={() => insertCoin(coin.cents)}>
                  <span className="coin-face">{coin.label}</span><span className="coin-add">+</span>
                </button>)}
              </div>
              <div className="coin-hint"><Info size={13} /> EUR coins only · €0.01 to €2.00</div>
            </div>

            <div className="machine-total-row"><span>ITEM TOTAL</span><strong>{selectedProduct ? formatEuro(selectedProduct.priceCents) : '—'}</strong></div>
            <div className="machine-actions">
              <button className="buy-button" disabled={!canBuy} onClick={buyProduct}>
                {busy ? <span className="button-spinner" /> : <><ShoppingBag size={17} /> Dispense item</>}
                <span>{selectedProduct ? formatEuro(selectedProduct.priceCents) : 'SELECT'}</span>
              </button>
              <button className="return-button" disabled={busy || !machine?.balanceCents} onClick={resetSession}><RotateCcw size={15} /> Return coins</button>
            </div>
            {feedback && <div className={`feedback ${feedback.kind}`} role="status">{feedback.kind === 'success' ? <Check size={15} /> : <CircleAlert size={15} />}<span>{feedback.message}</span><button aria-label="Dismiss message" onClick={() => setFeedback(null)}><X size={14} /></button></div>}
            <div className="machine-security"><ShieldCheck size={15} /><span>Secure transaction · Exact change guaranteed or purchase declined</span></div>
          </aside>
        </div>

        <section className="bottom-strip">
          <div className="bottom-note"><span className="note-icon"><Wallet size={19} /></span><div><strong>No surprises at checkout.</strong><p>Only accepted EUR coins. Unspent credit is returned on demand.</p></div></div>
          <div className="bottom-note"><span className="note-icon"><Coins size={19} /></span><div><strong>Fair change, every time.</strong><p>Change is calculated from the machine’s actual coin reserve.</p></div></div>
          <div className="bottom-note"><span className="note-icon"><Leaf size={19} /></span><div><strong>Take a mindful break.</strong><p>Small refreshment. Back to big ideas.</p></div></div>
        </section>
      </main>

      <footer className="footer"><span>VENDR<span className="brand-dot">.</span> <small>DXC FULL-STACK ENGINEERING DEMO</small></span><span>REACT · SPRING BOOT · PYTHON · ANGULAR</span></footer>

      {isManaging && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsManaging(false); }}>
        <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
          <div className="modal-heading"><div><span className="section-kicker">LOCAL INVENTORY</span><h2 id="product-modal-title">{editingId ? 'Edit product' : 'Add a product'}</h2><p>Changes apply to this app session only.</p></div><button className="icon-button" onClick={() => setIsManaging(false)} aria-label="Close product form"><X size={20} /></button></div>
          <form onSubmit={saveProduct} className="product-form">
            <div className="form-two"><label>Product name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Oat Latte" maxLength={60} /></label><label>SKU<input value={draft.sku} onChange={(e) => setDraft({ ...draft, sku: e.target.value })} placeholder="DRK-009" maxLength={20} /></label></div>
            <label>Description<textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="A short product description" rows={2} maxLength={140} /></label>
            <div className="form-three"><label>Price (€)<input type="number" min="0.01" step="0.01" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="2.50" /></label><label>Stock (0–15)<input type="number" min="0" max="15" step="1" value={draft.stock} onChange={(e) => setDraft({ ...draft, stock: e.target.value })} /></label><label>Emoji<input value={draft.emoji} onChange={(e) => setDraft({ ...draft, emoji: e.target.value })} maxLength={4} /></label></div>
            <label>Category<select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}><option>Coffee</option><option>Tea</option><option>Drinks</option><option>Snacks</option><option>Healthy</option><option>Other</option></select></label>
            {formError && <p className="form-error"><CircleAlert size={14} /> {formError}</p>}
            <div className="form-footer"><span><Info size={14} /> Price must be unique per product type.</span><button type="submit" className="save-button"><Check size={16} /> {editingId ? 'Save changes' : 'Add product'}</button></div>
          </form>
        </section>
      </div>}

      {receipt && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setReceipt(null); }}>
        <section className="receipt-modal" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
          <button className="icon-button receipt-close" onClick={() => setReceipt(null)} aria-label="Close receipt"><X size={20} /></button>
          <div className="receipt-check"><Check size={28} /></div><span className="section-kicker">TRANSACTION COMPLETE</span><h2 id="receipt-title">Enjoy your break.</h2>
          <div className="receipt-product"><span>{products.find((p) => p.id === receipt.productId)?.emoji ?? '🎁'}</span><div><strong>{receipt.productName}</strong><small>{new Date(receipt.purchasedAt).toLocaleString()}</small></div><b>{formatEuro(receipt.priceCents)}</b></div>
          <div className="receipt-line"><span>Amount inserted</span><strong>{formatEuro(receipt.paidCents)}</strong></div><div className="receipt-line"><span>Change returned</span><strong>{formatEuro(receipt.changeCents)}</strong></div>
          <div className="change-detail"><span>CHANGE COMPOSITION</span><p>{coinSummary(receipt.dispensedChange)}</p></div>
          <div className="receipt-id">REF {receipt.transactionId.slice(0, 14).toUpperCase()}</div>
          <button className="save-button receipt-done" onClick={() => setReceipt(null)}>Done <Check size={16} /></button>
        </section>
      </div>}
    </div>
  );
}

export default App;
