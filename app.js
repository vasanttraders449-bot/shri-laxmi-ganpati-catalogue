(function () {
  "use strict";

  let catalogProducts = [...PRODUCTS];

  const state = {
    category: "all",
    query: "",
    sort: "default",
  };

  // DOM References
  const productGrid = document.getElementById("productGrid");
  const emptyState = document.getElementById("emptyState");
  const resultsCount = document.getElementById("resultsCount");
  const catalogueHeading = document.getElementById("catalogueHeading");
  const searchInput = document.getElementById("searchInput");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const sortSelect = document.getElementById("sortSelect");
  const categoryTabs = document.getElementById("categoryTabs");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const priceTableBody = document.getElementById("priceTableBody");
  const tableItemCount = document.getElementById("tableItemCount");
  const priceListHeading = document.getElementById("priceListHeading");
  const copyPriceListBtn = document.getElementById("copyPriceListBtn");
  const copyBtnLabel = document.getElementById("copyBtnLabel");
  const printPriceListBtn = document.getElementById("printPriceListBtn");
  const currentYear = document.getElementById("currentYear");
  const toast = document.getElementById("toast");

  // Lightbox References
  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxNum = document.getElementById("lightboxNum");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxPrice = document.getElementById("lightboxPrice");
  const lightboxWhatsApp = document.getElementById("lightboxWhatsApp");

  // Minimal geometric monochrome SVG icons (no AI art, no humans/animals)
  const ICONS = {
    whatsapp: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12.01 2C6.49 2 2 6.48 2 12c0 1.96.57 3.79 1.55 5.34L2.5 21.5l4.32-1.13A9.96 9.96 0 0 0 12.01 22C17.52 22 22 17.52 22 12S17.52 2 12.01 2Zm0 18.17c-1.66 0-3.21-.49-4.5-1.35l-.32-.2-2.56.67.68-2.5-.21-.34A8.13 8.13 0 0 1 3.83 12c0-4.51 3.67-8.17 8.18-8.17 4.5 0 8.17 3.66 8.17 8.17 0 4.51-3.67 8.17-8.17 8.17Zm4.48-6.12c-.25-.12-1.45-.72-1.68-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.37-1.7-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.22.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.16 1.74 2.65 4.21 3.72.59.25 1.05.41 1.4.52.59.19 1.13.16 1.55.1.47-.07 1.45-.59 1.66-1.17.2-.57.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z"/></svg>`,
    "red-chilli": `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M31 12c0-3 2.5-5 5-5"/><path d="M29 14c-4.5 1-8 5-10 10.5C17 30 14 34 9.5 38.5c6-.5 12-3 16.5-8 4.2-4.6 7-10.2 6.8-14.2-.1-1.6-1.8-2.8-3.8-2.3Z"/><path d="M28.5 14c1.2-.8 3.6-.3 4.3 2"/></svg>`,
    turmeric: `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 31c4-4 8-8 14-12 3.5-2.3 7.5-3.2 10-1.2 2.4 1.9 1.5 5.4-1.8 8-5.2 4-11 7.2-16 9.5-3.2 1.5-6.2.5-7.1-1.3-.5-1.1-.1-2.2.9-3Z"/><path d="M21 23.5c-2.8-4-2-8.2.8-9.5 2.5-1.1 5 1 5.5 4.8"/><path d="M27.5 28.2c2.2 2.4 5 3.1 6.7 1.8 1.7-1.3 1.4-4-.7-5.8"/></svg>`,
    "whole-spices": `<svg viewBox="0 0 48 48" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="17" cy="28" r="5"/><circle cx="31" cy="29" r="4.5"/><circle cx="24" cy="17" r="4.5"/><path d="M15.5 26.5c.8-.8 2.2-.8 3 0"/><path d="M29.8 27.6c.7-.7 1.8-.7 2.5 0"/><path d="M22.8 15.6c.7-.7 1.8-.7 2.5 0"/></svg>`,
  };

  function padId(id) {
    return String(id).padStart(2, "0");
  }

  function formatPriceText(product) {
    return `₹${product.price} / ${product.unit}`;
  }

  function getWhatsAppUrl(product) {
    const message = `Hi, I am interested in ${product.name} at ${formatPriceText(product)}`;
    return `https://wa.me/${BUSINESS_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function resolveProductImage(product) {
    if (product.image) return product.image;
    if (BUSINESS_INFO.autoLoadImages) {
      return `images/${padId(product.id)}.${BUSINESS_INFO.imageExtension}`;
    }
    return null;
  }

  function getCategoryLabel(categoryId) {
    const found = CATEGORIES.find((cat) => cat.id === categoryId);
    return found ? found.label : "All Varieties";
  }

  function updateDynamicCounts() {
    const counts = {
      all: catalogProducts.length,
      "red-chilli": catalogProducts.filter((p) => p.category === "red-chilli").length,
      turmeric: catalogProducts.filter((p) => p.category === "turmeric").length,
      "whole-spices": catalogProducts.filter((p) => p.category === "whole-spices").length,
    };

    Object.entries(counts).forEach(([key, val]) => {
      document.querySelectorAll(`[data-count-${key}]`).forEach((el) => {
        el.textContent = String(val);
      });
      document.querySelectorAll(`[data-count-paren-${key}]`).forEach((el) => {
        el.textContent = `(${val})`;
      });
    });

    if (priceListHeading) {
      priceListHeading.textContent = `Complete Price List (All ${counts.all} Items)`;
    }
    if (tableItemCount) {
      tableItemCount.textContent = String(counts.all);
    }
  }

  function getFilteredProducts() {
    const q = state.query.trim().toLowerCase();
    const numericQuery = q.replace(/^#/, "");

    let list = catalogProducts.filter((product) => {
      if (state.category !== "all" && state.category !== "price-list") {
        if (product.category !== state.category) return false;
      }

      if (!q) return true;

      const haystack = `${product.id} ${padId(product.id)} ${product.name} ${product.subCategory} ${getCategoryLabel(product.category)} ${product.price}`.toLowerCase();
      return (
        haystack.includes(q) ||
        (numericQuery !== "" && padId(product.id) === numericQuery)
      );
    });

    switch (state.sort) {
      case "price-asc":
        list = [...list].sort((a, b) => a.price - b.price || a.id - b.id);
        break;
      case "price-desc":
        list = [...list].sort((a, b) => b.price - a.price || a.id - b.id);
        break;
      case "name-asc":
        list = [...list].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
        break;
      default:
        list = [...list].sort((a, b) => a.id - b.id);
        break;
    }

    return list;
  }

  function buildPlaceholderHTML(product) {
    const icon = ICONS[product.category] || ICONS["whole-spices"];
    return `
      <div class="card-placeholder card-placeholder--${product.category}">
        <span class="placeholder-emblem">${icon}</span>
        <span class="placeholder-label">${escapeHtml(product.subCategory)}</span>
        <span class="placeholder-sub">Item #${padId(product.id)} &middot; Guntur</span>
      </div>
    `;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderProducts() {
    const filtered = getFilteredProducts();
    if (state.category === "all" || state.category === "price-list") {
      catalogueHeading.textContent = "All Varieties";
    } else {
      catalogueHeading.textContent = getCategoryLabel(state.category);
    }

    resultsCount.textContent = `Showing ${filtered.length} of ${catalogProducts.length} items`;

    if (filtered.length === 0) {
      productGrid.innerHTML = "";
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    productGrid.innerHTML = filtered
      .map((product) => {
        const imgSrc = resolveProductImage(product);
        const waUrl = getWhatsAppUrl(product);
        const mediaClass = imgSrc ? "card-media card-media-photo" : "card-media";

        const mediaInner = imgSrc
          ? `<img
               src="${escapeHtml(imgSrc)}"
               alt="${escapeHtml(product.name)}"
               class="card-img"
               loading="lazy"
               decoding="async"
               data-product-id="${product.id}"
             />`
          : buildPlaceholderHTML(product);

        return `
          <article class="product-card" data-id="${product.id}" data-category="${product.category}">
            <div class="${mediaClass}" ${imgSrc ? `data-lightbox-id="${product.id}" role="button" tabindex="0" aria-label="Zoom image of ${escapeHtml(product.name)}"` : ""}>
              <span class="card-num-badge">#${padId(product.id)}</span>
              ${mediaInner}
            </div>
            <div class="card-body">
              <span class="card-cat-tag cat-tag--${product.category}">${escapeHtml(product.subCategory)}</span>
              <h3 class="card-title">${escapeHtml(product.name)}</h3>
              <div class="card-price-row">
                <span class="card-price">₹${product.price}</span>
                <span class="card-unit">/ ${escapeHtml(product.unit)}</span>
              </div>
              <a
                href="${waUrl}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-whatsapp"
                aria-label="WhatsApp inquiry for ${escapeHtml(product.name)} at ${escapeHtml(formatPriceText(product))}"
              >
                ${ICONS.whatsapp}
                <span>WhatsApp Inquiry</span>
              </a>
            </div>
          </article>
        `;
      })
      .join("");

    productGrid.querySelectorAll(".card-img").forEach((img) => {
      img.addEventListener("error", () => {
        const productId = Number(img.getAttribute("data-product-id"));
        const product = catalogProducts.find((p) => p.id === productId);
        const media = img.closest(".card-media");
        if (!product || !media) return;
        media.classList.remove("card-media-photo");
        media.removeAttribute("data-lightbox-id");
        media.removeAttribute("role");
        media.removeAttribute("tabindex");
        media.innerHTML = `<span class="card-num-badge">#${padId(product.id)}</span>${buildPlaceholderHTML(product)}`;
      });
    });
  }

  function renderPriceTable() {
    const groups = [
      { id: "red-chilli", title: "Red Chilli Varieties" },
      { id: "turmeric", title: "Turmeric Varieties" },
      { id: "whole-spices", title: "Cumin, Coriander & Black Pepper" },
    ];

    const rows = [];
    groups.forEach((group) => {
      const items = catalogProducts
        .filter((p) => p.category === group.id)
        .sort((a, b) => a.id - b.id);
      if (items.length === 0) return;

      rows.push(
        `<tr class="group-row"><td colspan="5">${escapeHtml(group.title)} (${items.length})</td></tr>`
      );
      items.forEach((product) => {
        const waUrl = getWhatsAppUrl(product);
        rows.push(`
          <tr>
            <td class="col-num">${padId(product.id)}</td>
            <td class="col-name">${escapeHtml(product.name)}</td>
            <td class="col-cat">
              <span class="table-cat-pill cat-tag--${product.category}">${escapeHtml(product.subCategory)}</span>
            </td>
            <td class="col-price">₹${product.price} <span>/ ${escapeHtml(product.unit)}</span></td>
            <td class="col-action">
              <a
                href="${waUrl}"
                target="_blank"
                rel="noopener noreferrer"
                class="table-wa-link"
                aria-label="Inquire on WhatsApp about ${escapeHtml(product.name)}"
              >
                ${ICONS.whatsapp}
                <span>Inquire</span>
              </a>
            </td>
          </tr>
        `);
      });
    });

    priceTableBody.innerHTML = rows.join("");
  }

  function setActiveCategory(category, shouldScroll) {
    state.category = category;

    categoryTabs.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.category === category;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
      if (isActive && typeof btn.scrollIntoView === "function") {
        btn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
      }
    });

    if (category === "price-list") {
      const target = document.getElementById("price-list");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    renderProducts();

    if (shouldScroll) {
      const catalogueEl = document.getElementById("catalogue");
      if (catalogueEl) catalogueEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  let toastTimer = null;
  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  }

  function buildPlainPriceListText() {
    const lines = [
      `${BUSINESS_INFO.name}`,
      `${BUSINESS_INFO.tagline}`,
      `Location: ${BUSINESS_INFO.address}`,
      `Phone / WhatsApp: ${BUSINESS_INFO.phoneDisplay}`,
      `Email: ${BUSINESS_INFO.email}`,
      "",
      "--- COMPLETE PRICE LIST (₹ per kg) ---",
    ];

    const groups = [
      { id: "red-chilli", title: "Red Chilli Varieties" },
      { id: "turmeric", title: "Turmeric Varieties" },
      { id: "whole-spices", title: "Cumin, Coriander & Black Pepper" },
    ];

    groups.forEach((group) => {
      const items = catalogProducts
        .filter((p) => p.category === group.id)
        .sort((a, b) => a.id - b.id);
      if (items.length === 0) return;
      lines.push("", `${group.title} (${items.length})`);
      items.forEach((p) => {
        lines.push(`${p.id}. ${p.name} — ₹${p.price} / ${p.unit}`);
      });
    });

    return lines.join("\n");
  }

  function openLightbox(product) {
    const imgSrc = resolveProductImage(product);
    if (!imgSrc) return;
    lightboxImg.src = imgSrc;
    lightboxImg.alt = product.name;
    lightboxNum.textContent = `Item #${padId(product.id)} · ${product.subCategory}`;
    lightboxTitle.textContent = product.name;
    lightboxPrice.textContent = formatPriceText(product);
    lightboxWhatsApp.href = getWhatsAppUrl(product);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.src = "";
    document.body.style.overflow = "";
  }

  // Event Listeners
  categoryTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    setActiveCategory(btn.dataset.category, false);
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveCategory(btn.dataset.jump, true);
    });
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    searchClearBtn.hidden = state.query.length === 0;
    if (state.category === "price-list") {
      setActiveCategory("all", false);
    } else {
      renderProducts();
    }
  });

  searchClearBtn.addEventListener("click", () => {
    state.query = "";
    searchInput.value = "";
    searchClearBtn.hidden = true;
    searchInput.focus();
    renderProducts();
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    renderProducts();
  });

  resetFiltersBtn.addEventListener("click", () => {
    state.query = "";
    state.sort = "default";
    searchInput.value = "";
    sortSelect.value = "default";
    searchClearBtn.hidden = true;
    setActiveCategory("all", false);
  });

  productGrid.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-lightbox-id]");
    if (!trigger) return;
    const product = catalogProducts.find((p) => p.id === Number(trigger.dataset.lightboxId));
    if (product) openLightbox(product);
  });

  productGrid.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const trigger = e.target.closest("[data-lightbox-id]");
    if (!trigger) return;
    e.preventDefault();
    const product = catalogProducts.find((p) => p.id === Number(trigger.dataset.lightboxId));
    if (product) openLightbox(product);
  });

  lightboxBackdrop.addEventListener("click", closeLightbox);
  lightboxClose.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
  });

  copyPriceListBtn.addEventListener("click", async () => {
    const text = buildPlainPriceListText();
    try {
      await navigator.clipboard.writeText(text);
      copyBtnLabel.textContent = "Copied!";
      showToast("Complete price list copied to clipboard");
      setTimeout(() => {
        copyBtnLabel.textContent = "Copy List";
      }, 2200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        copyBtnLabel.textContent = "Copied!";
        showToast("Complete price list copied to clipboard");
        setTimeout(() => {
          copyBtnLabel.textContent = "Copy List";
        }, 2200);
      } catch {
        showToast("Could not copy automatically");
      }
      document.body.removeChild(textarea);
    }
  });

  printPriceListBtn.addEventListener("click", () => {
    window.print();
  });

  if (currentYear) {
    currentYear.textContent = String(new Date().getFullYear());
  }

  async function init() {
    if (window.CatalogueStore) {
      const res = await window.CatalogueStore.getProducts();
      catalogProducts = res.products;
    }
    updateDynamicCounts();
    renderProducts();
    renderPriceTable();
  }

  init();
})();
