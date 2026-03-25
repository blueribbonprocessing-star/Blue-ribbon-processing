/* =============================================
   Admin Mode — Inline Text & Style Editing
   Activate: add ?admin=true to any page URL
   ============================================= */

(function () {
  'use strict';

  var STORAGE_KEY = 'brp_admin_edits';
  var FONT_OPTIONS = [
    'Inter', 'Georgia', 'Arial', 'Verdana', 'Helvetica Neue',
    'Times New Roman', 'Courier New', 'Trebuchet MS', 'Palatino',
    'Garamond', 'Roboto', 'Open Sans', 'Lato', 'Montserrat',
    'Playfair Display', 'Merriweather', 'Raleway', 'Oswald',
    'Poppins', 'Source Sans Pro'
  ];

  var isAdmin = false;
  var selectedEl = null;

  // ---- Utility ----

  function getPageKey() {
    return window.location.pathname.replace(/\/$/, '') || '/index';
  }

  function loadEdits() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function saveEdits(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function showToast(msg) {
    var toast = document.querySelector('.admin-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  // Build a unique CSS selector path for an element
  function getElementPath(el) {
    var parts = [];
    while (el && el !== document.body && el !== document.documentElement) {
      var tag = el.tagName.toLowerCase();
      if (el.id) {
        parts.unshift(tag + '#' + el.id);
        break;
      }
      var parent = el.parentElement;
      if (parent) {
        var siblings = Array.prototype.filter.call(parent.children, function (c) {
          return c.tagName === el.tagName;
        });
        if (siblings.length > 1) {
          var idx = siblings.indexOf(el) + 1;
          tag += ':nth-of-type(' + idx + ')';
        }
      }
      parts.unshift(tag);
      el = parent;
    }
    return parts.join(' > ');
  }

  // ---- Mark editable elements ----

  var EDITABLE_SELECTORS = [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'p', 'span', 'a', 'li', 'strong', 'em',
    '.hero-badge', '.section-label', '.product-card-name',
    '.product-card-price', '.product-card-weight',
    '.feature-text strong', '.feature-text span',
    '.footer-brand p', '.footer-col h4',
    '.stat-number', '.stat-label',
    '.announcement-bar', '.nav-logo-text',
    'blockquote', '.btn', 'label', 'legend',
    'td', 'th', 'figcaption', 'dt', 'dd'
  ];

  function markEditableElements() {
    var selector = EDITABLE_SELECTORS.join(',');
    var elements = document.querySelectorAll(selector);
    elements.forEach(function (el) {
      // Skip admin UI elements, scripts, and elements that only contain other block elements
      if (el.closest('.admin-toolbar, .admin-toggle-btn, .admin-toast, .admin-mode-badge')) return;
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
      // Only mark leaf-level text elements (has direct text content)
      var hasDirectText = Array.prototype.some.call(el.childNodes, function (n) {
        return n.nodeType === 3 && n.textContent.trim().length > 0;
      });
      var hasInlineChildren = el.querySelector('em, strong, span, a, br');
      if (hasDirectText || hasInlineChildren || el.children.length === 0) {
        el.setAttribute('data-admin-editable', '');
        el.setAttribute('data-admin-path', getElementPath(el));
      }
    });
  }

  function unmarkEditableElements() {
    document.querySelectorAll('[data-admin-editable]').forEach(function (el) {
      el.removeAttribute('contenteditable');
      el.removeAttribute('data-admin-editable');
      el.removeAttribute('data-admin-path');
    });
  }

  // ---- Apply saved edits on page load ----

  function applySavedEdits() {
    var allEdits = loadEdits();
    var pageEdits = allEdits[getPageKey()];
    if (!pageEdits) return;
    Object.keys(pageEdits).forEach(function (path) {
      try {
        var el = document.querySelector(path);
        if (!el) return;
        var edit = pageEdits[path];
        if (edit.text !== undefined) el.innerHTML = edit.text;
        if (edit.fontFamily) el.style.fontFamily = edit.fontFamily;
        if (edit.fontSize) el.style.fontSize = edit.fontSize + 'px';
        if (edit.fontWeight) el.style.fontWeight = edit.fontWeight;
        if (edit.color) el.style.color = edit.color;
        if (edit.textAlign) el.style.textAlign = edit.textAlign;
        if (edit.letterSpacing) el.style.letterSpacing = edit.letterSpacing + 'px';
        if (edit.lineHeight) el.style.lineHeight = edit.lineHeight;
      } catch (e) {
        // selector may not match, skip
      }
    });
  }

  // ---- Save current element edits ----

  function saveElementEdit(el) {
    var path = el.getAttribute('data-admin-path');
    if (!path) return;
    var allEdits = loadEdits();
    var pageKey = getPageKey();
    if (!allEdits[pageKey]) allEdits[pageKey] = {};

    allEdits[pageKey][path] = {
      text: el.innerHTML,
      fontFamily: el.style.fontFamily || '',
      fontSize: el.style.fontSize ? parseInt(el.style.fontSize) : '',
      fontWeight: el.style.fontWeight || '',
      color: el.style.color || '',
      textAlign: el.style.textAlign || '',
      letterSpacing: el.style.letterSpacing ? parseFloat(el.style.letterSpacing) : '',
      lineHeight: el.style.lineHeight || ''
    };

    saveEdits(allEdits);
  }

  // ---- Build Admin UI ----

  function createToolbar() {
    // Toolbar
    var toolbar = document.createElement('div');
    toolbar.className = 'admin-toolbar';
    toolbar.innerHTML = ''
      + '<div class="admin-toolbar-group">'
      + '  <label>Font</label>'
      + '  <select id="admin-font">' + FONT_OPTIONS.map(function (f) { return '<option value="' + f + '">' + f + '</option>'; }).join('') + '</select>'
      + '</div>'
      + '<div class="admin-toolbar-group">'
      + '  <label>Size</label>'
      + '  <input type="number" id="admin-size" min="8" max="120" value="16" step="1">'
      + '</div>'
      + '<div class="admin-toolbar-group">'
      + '  <label>Weight</label>'
      + '  <select id="admin-weight">'
      + '    <option value="400">Normal</option>'
      + '    <option value="500">Medium</option>'
      + '    <option value="600">Semi-Bold</option>'
      + '    <option value="700">Bold</option>'
      + '    <option value="800">Extra Bold</option>'
      + '  </select>'
      + '</div>'
      + '<div class="admin-toolbar-group">'
      + '  <label>Color</label>'
      + '  <input type="color" id="admin-color" value="#e8ecf0">'
      + '</div>'
      + '<div class="admin-toolbar-group">'
      + '  <label>Align</label>'
      + '  <button class="admin-toolbar-btn" data-align="left" title="Left">&#x2190;</button>'
      + '  <button class="admin-toolbar-btn" data-align="center" title="Center">&#x2194;</button>'
      + '  <button class="admin-toolbar-btn" data-align="right" title="Right">&#x2192;</button>'
      + '</div>'
      + '<div class="admin-toolbar-group">'
      + '  <label>Spacing</label>'
      + '  <input type="number" id="admin-spacing" min="-5" max="20" value="0" step="0.5" title="Letter spacing (px)">'
      + '</div>'
      + '<div class="admin-toolbar-group" style="margin-left:auto">'
      + '  <button class="admin-toolbar-btn save-btn" id="admin-save">Save All</button>'
      + '  <button class="admin-toolbar-btn reset-btn" id="admin-reset">Reset Page</button>'
      + '</div>';

    // Text editor panel (second row)
    var textPanel = document.createElement('div');
    textPanel.className = 'admin-text-panel';
    textPanel.innerHTML = ''
      + '<div class="admin-text-panel-label">'
      + '  <span id="admin-text-hint">Click any text element to select it</span>'
      + '</div>'
      + '<div class="admin-text-panel-editor">'
      + '  <textarea id="admin-text-input" placeholder="Select a text element to edit its content..." rows="2" disabled></textarea>'
      + '  <button class="admin-toolbar-btn apply-btn" id="admin-text-apply" disabled>Apply</button>'
      + '</div>';

    toolbar.appendChild(textPanel);

    document.body.appendChild(toolbar);

    // Toggle button
    var toggle = document.createElement('button');
    toggle.className = 'admin-toggle-btn';
    toggle.innerHTML = '&#9998;';
    toggle.title = 'Toggle Admin Mode';
    document.body.appendChild(toggle);

    // Badge
    var badge = document.createElement('div');
    badge.className = 'admin-mode-badge';
    badge.textContent = 'Admin Mode';
    document.body.appendChild(badge);

    // Toast
    var toast = document.createElement('div');
    toast.className = 'admin-toast';
    document.body.appendChild(toast);

    return { toolbar: toolbar, toggle: toggle, badge: badge };
  }

  // ---- Sync toolbar controls to selected element ----

  function syncToolbarToElement(el) {
    if (!el) return;
    var computed = window.getComputedStyle(el);

    var fontSelect = document.getElementById('admin-font');
    var sizeInput = document.getElementById('admin-size');
    var weightSelect = document.getElementById('admin-weight');
    var colorInput = document.getElementById('admin-color');
    var spacingInput = document.getElementById('admin-spacing');

    // Font family
    var currentFont = (el.style.fontFamily || computed.fontFamily || '').replace(/['"]/g, '').split(',')[0].trim();
    for (var i = 0; i < fontSelect.options.length; i++) {
      if (fontSelect.options[i].value === currentFont) {
        fontSelect.value = currentFont;
        break;
      }
    }

    // Font size
    sizeInput.value = Math.round(parseFloat(computed.fontSize)) || 16;

    // Font weight
    weightSelect.value = computed.fontWeight || '400';

    // Color
    var rgb = computed.color;
    colorInput.value = rgbToHex(rgb);

    // Letter spacing
    var ls = parseFloat(computed.letterSpacing);
    spacingInput.value = isNaN(ls) ? 0 : Math.round(ls * 10) / 10;

    // Text editor panel
    var textInput = document.getElementById('admin-text-input');
    var textApply = document.getElementById('admin-text-apply');
    var textHint = document.getElementById('admin-text-hint');
    if (textInput) {
      textInput.value = el.innerText || el.textContent || '';
      textInput.disabled = false;
      textApply.disabled = false;
      var tag = el.tagName.toLowerCase();
      var cls = el.className ? '.' + el.className.split(' ')[0] : '';
      textHint.textContent = 'Editing: <' + tag + cls + '>';
    }
  }

  function rgbToHex(rgb) {
    if (!rgb || rgb === 'transparent') return '#e8ecf0';
    var match = rgb.match(/(\d+)/g);
    if (!match || match.length < 3) return '#e8ecf0';
    return '#' + match.slice(0, 3).map(function (x) {
      return ('0' + parseInt(x).toString(16)).slice(-2);
    }).join('');
  }

  // ---- Admin Mode Toggle ----

  function enterAdminMode(ui) {
    isAdmin = true;
    document.body.classList.add('admin-mode');
    ui.toolbar.classList.add('visible');
    ui.badge.classList.add('visible');
    ui.toggle.classList.add('active');
    markEditableElements();
    document.querySelectorAll('[data-admin-editable]').forEach(function (el) {
      el.setAttribute('contenteditable', 'true');
    });
    showToast('Admin mode enabled — click any text to edit');
  }

  function exitAdminMode(ui) {
    isAdmin = false;
    document.body.classList.remove('admin-mode');
    ui.toolbar.classList.remove('visible');
    ui.badge.classList.remove('visible');
    ui.toggle.classList.remove('active');
    selectedEl = null;
    // Save all editable elements
    document.querySelectorAll('[data-admin-editable]').forEach(function (el) {
      saveElementEdit(el);
    });
    unmarkEditableElements();
    showToast('Changes saved');
  }

  // ---- Init ----

  function init() {
    // Always apply saved edits regardless of admin mode
    applySavedEdits();

    // Only show admin toggle if ?admin=true in URL
    var params = new URLSearchParams(window.location.search);
    if (!params.has('admin')) return;

    // Load Google Fonts for font options
    loadGoogleFonts();

    var ui = createToolbar();

    // Toggle button
    ui.toggle.addEventListener('click', function () {
      if (isAdmin) {
        exitAdminMode(ui);
      } else {
        enterAdminMode(ui);
      }
    });

    // Auto-enter admin mode
    enterAdminMode(ui);

    // Element selection
    document.addEventListener('click', function (e) {
      if (!isAdmin) return;
      var el = e.target.closest('[data-admin-editable]');
      if (!el) return;
      if (e.target.closest('.admin-toolbar, .admin-toggle-btn')) return;
      selectedEl = el;
      syncToolbarToElement(el);
    });

    // Toolbar controls
    document.getElementById('admin-font').addEventListener('change', function () {
      if (!selectedEl) return;
      selectedEl.style.fontFamily = this.value + ', sans-serif';
      saveElementEdit(selectedEl);
    });

    document.getElementById('admin-size').addEventListener('input', function () {
      if (!selectedEl) return;
      selectedEl.style.fontSize = this.value + 'px';
      saveElementEdit(selectedEl);
    });

    document.getElementById('admin-weight').addEventListener('change', function () {
      if (!selectedEl) return;
      selectedEl.style.fontWeight = this.value;
      saveElementEdit(selectedEl);
    });

    document.getElementById('admin-color').addEventListener('input', function () {
      if (!selectedEl) return;
      selectedEl.style.color = this.value;
      saveElementEdit(selectedEl);
    });

    document.getElementById('admin-spacing').addEventListener('input', function () {
      if (!selectedEl) return;
      selectedEl.style.letterSpacing = this.value + 'px';
      saveElementEdit(selectedEl);
    });

    // Text replacement - Apply button
    document.getElementById('admin-text-apply').addEventListener('click', function () {
      if (!selectedEl) return;
      var textInput = document.getElementById('admin-text-input');
      selectedEl.textContent = textInput.value;
      saveElementEdit(selectedEl);
      showToast('Text updated!');
    });

    // Text replacement - also apply on Enter (Shift+Enter for newline)
    document.getElementById('admin-text-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        document.getElementById('admin-text-apply').click();
      }
    });

    // Prevent text input clicks from deselecting elements
    document.getElementById('admin-text-input').addEventListener('click', function (e) {
      e.stopPropagation();
    });

    // Alignment buttons
    document.querySelectorAll('[data-align]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!selectedEl) return;
        selectedEl.style.textAlign = btn.getAttribute('data-align');
        saveElementEdit(selectedEl);
      });
    });

    // Save All button
    document.getElementById('admin-save').addEventListener('click', function () {
      document.querySelectorAll('[data-admin-editable]').forEach(function (el) {
        saveElementEdit(el);
      });
      showToast('All changes saved!');
    });

    // Reset Page button
    document.getElementById('admin-reset').addEventListener('click', function () {
      if (!confirm('Reset all edits on this page? This cannot be undone.')) return;
      var allEdits = loadEdits();
      delete allEdits[getPageKey()];
      saveEdits(allEdits);
      showToast('Page reset — reloading...');
      setTimeout(function () { window.location.reload(); }, 800);
    });

    // Auto-save on blur
    document.addEventListener('focusout', function (e) {
      if (!isAdmin) return;
      var el = e.target.closest('[data-admin-editable]');
      if (el) saveElementEdit(el);
    });

    // Keyboard shortcut: Escape to exit admin mode
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isAdmin) {
        exitAdminMode(ui);
      }
    });
  }

  // Load extra Google Fonts for the font picker
  function loadGoogleFonts() {
    var extraFonts = ['Roboto', 'Open+Sans', 'Lato', 'Montserrat', 'Playfair+Display',
      'Merriweather', 'Raleway', 'Oswald', 'Poppins', 'Source+Sans+Pro'];
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' +
      extraFonts.map(function (f) { return f + ':wght@400;600;700'; }).join('&family=') +
      '&display=swap';
    document.head.appendChild(link);
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
