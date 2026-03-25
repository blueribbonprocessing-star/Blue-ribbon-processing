/* =============================================
   Blue Ribbon Processing — Cart Logic
   ============================================= */

// --- Stripe Publishable Key ---
// Replace with your actual Stripe publishable key from https://dashboard.stripe.com/apikeys
const STRIPE_PUBLISHABLE_KEY = 'pk_test_YOUR_PUBLISHABLE_KEY_HERE';

// --- Free Shipping Threshold ---
const FREE_SHIPPING_THRESHOLD = 150;

/* =============================================
   CART DATA (localStorage)
   ============================================= */

function getCart() {
  try {
    return JSON.parse(localStorage.getItem('brp_cart') || '[]');
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem('brp_cart', JSON.stringify(cart));
}

function addToCart(id, name, price, qty = 1) {
  const cart = getCart();
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ id, name, price, qty });
  }
  saveCart(cart);
  updateCartBadge();
  showToast(`${name} added to cart`);
}

function updateCartItem(id, qty) {
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  if (qty <= 0) {
    removeFromCart(id);
    return;
  }
  item.qty = qty;
  saveCart(cart);
}

function removeFromCart(id) {
  const cart = getCart().filter(i => i.id !== id);
  saveCart(cart);
  updateCartBadge();
}

function clearCart() {
  localStorage.removeItem('brp_cart');
  updateCartBadge();
}

function getCartTotal() {
  return getCart().reduce((sum, item) => sum + item.price * item.qty, 0);
}

function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

/* =============================================
   UI — CART BADGE
   ============================================= */

function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = count;
    el.classList.toggle('hidden', count === 0);
  });
}

/* =============================================
   UI — TOAST NOTIFICATION
   ============================================= */

let toastTimeout;

function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.innerHTML = '<span class="toast-icon">🛒</span><span class="toast-msg"></span>';
    document.body.appendChild(toast);
  }
  toast.querySelector('.toast-msg').textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* =============================================
   STRIPE CHECKOUT
   ============================================= */

async function redirectToCheckout() {
  const cart = getCart();
  if (cart.length === 0) {
    showToast('Your cart is empty');
    return;
  }

  const btn = document.getElementById('checkout-btn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Redirecting to payment...';
  }

  try {
    const response = await fetch('/.netlify/functions/create-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Checkout failed');
    }

    const data = await response.json();

    // Load Stripe.js and redirect
    const stripe = window.Stripe ? window.Stripe(STRIPE_PUBLISHABLE_KEY) : null;
    if (stripe) {
      await stripe.redirectToCheckout({ sessionId: data.sessionId });
    } else {
      // Fallback: direct URL redirect
      window.location.href = data.url;
    }
  } catch (err) {
    console.error('Checkout error:', err);
    showToast('Checkout failed. Please try again.');
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = 'Proceed to Checkout';
    }
  }
}

/* =============================================
   CART PAGE RENDERER
   ============================================= */

function renderCartPage() {
  const container = document.getElementById('cart-items-container');
  const emptyMsg  = document.getElementById('cart-empty');
  const cartTable = document.getElementById('cart-table');
  const summaryEl = document.getElementById('cart-summary');

  if (!container) return;

  const cart  = getCart();
  const total = getCartTotal();

  if (cart.length === 0) {
    if (emptyMsg)  emptyMsg.style.display  = 'block';
    if (cartTable) cartTable.style.display = 'none';
    if (summaryEl) summaryEl.style.display = 'none';
    return;
  }

  if (emptyMsg)  emptyMsg.style.display  = 'none';
  if (cartTable) cartTable.style.display = '';
  if (summaryEl) summaryEl.style.display = '';

  // Populate table rows
  container.innerHTML = cart.map(item => `
    <tr data-id="${item.id}">
      <td>
        <div class="cart-item-name">${item.name}</div>
      </td>
      <td class="cart-item-price">$${item.price.toFixed(2)}</td>
      <td>
        <div class="qty-control" style="width:fit-content">
          <button onclick="changeQty('${item.id}', -1)">−</button>
          <input type="number" min="1" value="${item.qty}"
            onchange="setQty('${item.id}', this.value)"
            style="width:48px">
          <button onclick="changeQty('${item.id}', 1)">+</button>
        </div>
      </td>
      <td class="cart-item-total">$${(item.price * item.qty).toFixed(2)}</td>
      <td>
        <button class="remove-item" onclick="removeItem('${item.id}')" title="Remove">✕</button>
      </td>
    </tr>
  `).join('');

  // Summary totals
  const shipping  = total >= FREE_SHIPPING_THRESHOLD ? 0 : 'calculated at checkout';
  const shippingFree = total >= FREE_SHIPPING_THRESHOLD;
  const amountLeft = FREE_SHIPPING_THRESHOLD - total;

  document.getElementById('summary-subtotal').textContent = `$${total.toFixed(2)}`;

  const shippingEl = document.getElementById('summary-shipping');
  if (shippingFree) {
    shippingEl.textContent = 'FREE';
    shippingEl.className = 'summary-shipping-value shipping-free';
  } else {
    shippingEl.textContent = 'Calculated at checkout';
    shippingEl.className = 'summary-shipping-value';
  }

  document.getElementById('summary-total').textContent = `$${total.toFixed(2)}`;

  // Free shipping progress bar
  const progressFill = document.getElementById('shipping-progress-fill');
  const shippingMsg  = document.getElementById('shipping-msg');
  if (progressFill && shippingMsg) {
    const pct = Math.min((total / FREE_SHIPPING_THRESHOLD) * 100, 100);
    progressFill.style.width = pct + '%';
    if (shippingFree) {
      shippingMsg.textContent = '🎉 You qualify for free shipping!';
      shippingMsg.style.color = '#27AE60';
    } else {
      shippingMsg.textContent = `Add $${amountLeft.toFixed(2)} more for free shipping`;
      shippingMsg.style.color = '';
    }
  }
}

function changeQty(id, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  const newQty = item.qty + delta;
  if (newQty <= 0) {
    removeItem(id);
  } else {
    updateCartItem(id, newQty);
    renderCartPage();
  }
}

function setQty(id, val) {
  const qty = parseInt(val, 10);
  if (!isNaN(qty) && qty > 0) {
    updateCartItem(id, qty);
    renderCartPage();
  }
}

function removeItem(id) {
  removeFromCart(id);
  renderCartPage();
}

/* =============================================
   ADD-TO-CART BUTTON HANDLER (product pages)
   ============================================= */

function handleAddToCart(btn) {
  const card = btn.closest('.product-card');
  if (!card) return;

  const id    = card.dataset.productId;
  const name  = card.dataset.productName;
  const price = parseFloat(card.dataset.productPrice);
  const qtyInput = card.querySelector('.qty-input');
  const qty  = qtyInput ? parseInt(qtyInput.value, 10) : 1;

  if (!id || isNaN(price)) return;

  addToCart(id, name, price, qty);

  // Brief visual feedback
  btn.textContent = '✓ Added!';
  btn.classList.add('added');
  setTimeout(() => {
    btn.textContent = 'Add to Cart';
    btn.classList.remove('added');
  }, 1600);
}

/* =============================================
   INIT ON PAGE LOAD
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();

  // Mark active nav link
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href === path || (path === '' && href === 'index.html') ||
        (path === 'index.html' && href === 'index.html')) {
      a.classList.add('active');
    }
  });

  // Mobile nav toggle
  const toggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });
  }

  // Render cart if on cart page
  if (document.getElementById('cart-items-container')) {
    renderCartPage();
  }

  // Clear cart on success page
  if (document.getElementById('success-page')) {
    clearCart();
  }

  // Checkout button
  const checkoutBtn = document.getElementById('checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', redirectToCheckout);
  }
});
