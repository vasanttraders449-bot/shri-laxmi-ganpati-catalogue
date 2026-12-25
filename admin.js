(function () {
  "use strict";

  const store = window.CatalogueStore;

  let products = [];
  let editingProduct = null;
  let pendingDeleteProduct = null;
  let quickPhotoTarget = null;
  let selectedModalFile = null;
  let clearExistingImage = false;

  // DOM
  const modeBadge = document.getElementById("modeBadge");
  const logoutBtn = document.getElementById("logoutBtn");
  const authScreen = document.getElementById("authScreen");
  const loginForm = document.getElementById("loginForm");
  const loginEmail = document.getElementById("loginEmail");
  const loginPassword = document.getElementById("loginPassword");
  const togglePasswordBtn = document.getElementById("togglePasswordBtn");
  const eyeIconOpen = document.getElementById("eyeIconOpen");
  const eyeIconClosed = document.getElementById("eyeIconClosed");
  const loginError = document.getElementById("loginError");
  const loginSubmitBtn = document.getElementById("loginSubmitBtn");
  const localModePanel = document.getElementById("localModePanel");
  const enterLocalModeBtn = document.getElementById("enterLocalModeBtn");

  const adminMain = document.getElementById("adminMain");
  const localInfoBanner = document.getElementById("localInfoBanner");
  const exportProductsBtn = document.getElementById("exportProductsBtn");
  const resetLocalBtn = document.getElementById("resetLocalBtn");

  const statTotal = document.getElementById("statTotal");
  const statWithPhoto = document.getElementById("statWithPhoto");
  const statWithoutPhoto = document.getElementById("statWithoutPhoto");
  const statAvgPrice = document.getElementById("statAvgPrice");

  const adminSearch = document.getElementById("adminSearch");
  const adminCategoryFilter = document.getElementById("adminCategoryFilter");
  const addProductBtn = document.getElementById("addProductBtn");
  const adminList = document.getElementById("adminList");
  const adminEmpty = document.getElementById("adminEmpty");
  const adminResetFilterBtn = document.getElementById("adminResetFilterBtn");
  const quickPhotoInput = document.getElementById("quickPhotoInput");

  // Add/Edit Modal
  const productModal = document.getElementById("productModal");
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const cancelModalBtn = document.getElementById("cancelModalBtn");
  const modalTitle = document.getElementById("modalTitle");
  const productForm = document.getElementById("productForm");
  const fieldItemNo = document.getElementById("fieldItemNo");
  const fieldPrice = document.getElementById("fieldPrice");
  const fieldName = document.getElementById("fieldName");
  const fieldCategory = document.getElementById("fieldCategory");
  const fieldSubCategory = document.getElementById("fieldSubCategory");
  const fieldUnit = document.getElementById("fieldUnit");
  const fieldImageFile = document.getElementById("fieldImageFile");
  const uploaderPreview = document.getElementById("uploaderPreview");
  const removeImageBtn = document.getElementById("removeImageBtn");
  const productFormError = document.getElementById("productFormError");
  const saveProductBtn = document.getElementById("saveProductBtn");

  // Delete Modal
  const deleteModal = document.getElementById("deleteModal");
  const deleteBackdrop = document.getElementById("deleteBackdrop");
  const deleteCloseBtn = document.getElementById("deleteCloseBtn");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const deleteMsg = document.getElementById("deleteMsg");

  const adminToast = document.getElementById("adminToast");

  function padId(id) {
    return String(id).padStart(2, "0");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function showToast(msg) {
    adminToast.textContent = msg;
    adminToast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      adminToast.hidden = true;
    }, 2600);
  }

  function updateStats() {
    const total = products.length;
    const withPhoto = products.filter((p) => Boolean(p.image)).length;
    const avg =
      total > 0
        ? Math.round(products.reduce((sum, p) => sum + Number(p.price || 0), 0) / total)
        : 0;

    statTotal.textContent = String(total);
    statWithPhoto.textContent = String(withPhoto);
    statWithoutPhoto.textContent = String(total - withPhoto);
    statAvgPrice.textContent = `₹${avg}`;
  }

  function getFiltered() {
    const q = adminSearch.value.trim().toLowerCase().replace(/^#/, "");
    const cat = adminCategoryFilter.value;
    return products.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (!q) return true;
      const hay = `${p.id} ${padId(p.id)} ${p.name} ${p.subCategory} ${p.price}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderList() {
    updateStats();
    const list = getFiltered();

    if (list.length === 0) {
      adminList.innerHTML = "";
      adminEmpty.hidden = false;
      return;
    }

    adminEmpty.hidden = true;
    adminList.innerHTML = list
      .map((product) => {
        const hasImg = Boolean(product.image);
        const thumb = hasImg
          ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />`
          : `<span class="admin-thumb-placeholder">No Photo</span>`;

        return `
          <article class="admin-item" data-id="${product.id}">
            <div class="admin-thumb-wrap">
              <span class="admin-thumb-num">#${padId(product.id)}</span>
              ${thumb}
            </div>

            <div class="admin-info">
              <span class="admin-cat-badge badge--${product.category}">${escapeHtml(product.subCategory)}</span>
              <h3 class="admin-item-name">${escapeHtml(product.name)}</h3>
              <p class="admin-item-photo-status ${hasImg ? "has-photo" : ""}">
                ${hasImg ? "Photo uploaded" : "Photo pending"}
              </p>
            </div>

            <div class="admin-price-editor">
              <div class="price-input-group">
                <span class="price-prefix">₹</span>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value="${product.price}"
                  class="inline-price-input"
                  data-price-id="${product.id}"
                  aria-label="Rate for ${escapeHtml(product.name)}"
                />
                <span class="price-suffix">/${escapeHtml(product.unit || "kg")}</span>
              </div>
              <button
                type="button"
                class="btn-secondary btn-sm"
                data-action="save-price"
                data-id="${product.id}"
              >
                Save ₹
              </button>
            </div>

            <div class="admin-actions">
              <button
                type="button"
                class="btn-secondary btn-sm"
                data-action="upload-photo"
                data-id="${product.id}"
              >
                ${hasImg ? "Change Photo" : "Upload Photo"}
              </button>
              <button
                type="button"
                class="btn-secondary btn-sm"
                data-action="edit"
                data-id="${product.id}"
              >
                Edit
              </button>
              <button
                type="button"
                class="btn-danger-outline btn-sm"
                data-action="delete"
                data-id="${product.id}"
              >
                Delete
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  async function loadProductsAndRender() {
    const res = await store.getProducts();
    products = res.products;
    if (res.warning) showToast(res.warning);
    renderList();
  }

  async function showDashboard() {
    authScreen.hidden = true;
    adminMain.hidden = false;
    logoutBtn.hidden = !store.isSupabaseActive;
    localInfoBanner.hidden = store.isSupabaseActive;
    await loadProductsAndRender();
  }

  function showAuthScreen() {
    adminMain.hidden = true;
    authScreen.hidden = false;
    logoutBtn.hidden = true;
    if (store.isSupabaseActive) {
      loginForm.hidden = false;
      localModePanel.hidden = true;
    } else {
      loginForm.hidden = true;
      localModePanel.hidden = false;
    }
  }

  // Modal helpers
  function openProductModal(product) {
    editingProduct = product || null;
    selectedModalFile = null;
    clearExistingImage = false;
    fieldImageFile.value = "";
    productFormError.hidden = true;

    if (editingProduct) {
      modalTitle.textContent = `Edit Product #${padId(editingProduct.id)}`;
      fieldItemNo.value = editingProduct.id;
      fieldName.value = editingProduct.name;
      fieldPrice.value = editingProduct.price;
      fieldCategory.value = editingProduct.category;
      fieldSubCategory.value = editingProduct.subCategory;
      fieldUnit.value = editingProduct.unit || "kg";
      saveProductBtn.textContent = "Update Product";

      if (editingProduct.image) {
        uploaderPreview.innerHTML = `<img src="${escapeHtml(editingProduct.image)}" alt="" />`;
        removeImageBtn.hidden = false;
      } else {
        uploaderPreview.innerHTML = `<span>No image selected</span>`;
        removeImageBtn.hidden = true;
      }
    } else {
      const nextId =
        products.length > 0 ? Math.max(...products.map((p) => Number(p.id))) + 1 : 1;
      modalTitle.textContent = "Add New Product";
      fieldItemNo.value = nextId;
      fieldName.value = "";
      fieldPrice.value = "";
      fieldCategory.value = "red-chilli";
      fieldSubCategory.value = "Red Chilli";
      fieldUnit.value = "kg";
      uploaderPreview.innerHTML = `<span>No image selected</span>`;
      removeImageBtn.hidden = true;
      saveProductBtn.textContent = "Add Product";
    }

    productModal.hidden = false;
    fieldName.focus();
  }

  function closeProductModal() {
    productModal.hidden = true;
    editingProduct = null;
    selectedModalFile = null;
    clearExistingImage = false;
  }

  function openDeleteModal(product) {
    pendingDeleteProduct = product;
    deleteMsg.textContent = `Are you sure you want to delete Item #${padId(product.id)} — "${product.name}" (₹${product.price}/${product.unit})?`;
    deleteModal.hidden = false;
  }

  function closeDeleteModal() {
    deleteModal.hidden = true;
    pendingDeleteProduct = null;
  }

  // Sync sub-category default when category changes
  fieldCategory.addEventListener("change", () => {
    if (fieldCategory.value === "red-chilli") {
      fieldSubCategory.value = "Red Chilli";
    } else if (fieldCategory.value === "turmeric") {
      fieldSubCategory.value = "Turmeric";
    } else if (
      fieldSubCategory.value === "Red Chilli" ||
      fieldSubCategory.value === "Turmeric"
    ) {
      fieldSubCategory.value = "Cumin";
    }
  });

  // Preview image inside Add/Edit modal
  fieldImageFile.addEventListener("change", () => {
    const file = fieldImageFile.files && fieldImageFile.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      productFormError.textContent = "Please choose a valid image file (JPG, PNG, or WEBP).";
      productFormError.hidden = false;
      return;
    }
    selectedModalFile = file;
    clearExistingImage = false;
    const objectUrl = URL.createObjectURL(file);
    uploaderPreview.innerHTML = `<img src="${objectUrl}" alt="Preview" />`;
    removeImageBtn.hidden = false;
    productFormError.hidden = true;
  });

  removeImageBtn.addEventListener("click", () => {
    selectedModalFile = null;
    clearExistingImage = true;
    fieldImageFile.value = "";
    uploaderPreview.innerHTML = `<span>No image selected</span>`;
    removeImageBtn.hidden = true;
  });

  // Save Add/Edit form
  productForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    productFormError.hidden = true;
    saveProductBtn.disabled = true;

    const itemNo = Number(fieldItemNo.value);
    const price = Number(fieldPrice.value);
    const name = fieldName.value.trim();
    const category = fieldCategory.value;
    const subCategory = fieldSubCategory.value;
    const unit = fieldUnit.value.trim() || "kg";

    if (!name || price <= 0 || itemNo <= 0) {
      productFormError.textContent = "Please enter a valid item number, name, and price.";
      productFormError.hidden = false;
      saveProductBtn.disabled = false;
      return;
    }

    try {
      let image = editingProduct ? editingProduct.image : null;
      let imagePath = editingProduct ? editingProduct.imagePath : null;
      const oldPath = editingProduct ? editingProduct.imagePath : null;

      if (selectedModalFile) {
        const uploaded = await store.uploadImage(selectedModalFile, itemNo);
        image = uploaded.url;
        imagePath = uploaded.path;
      } else if (clearExistingImage) {
        image = null;
        imagePath = null;
      }

      if (editingProduct) {
        await store.updateProduct(editingProduct, {
          id: itemNo,
          name,
          price,
          unit,
          category,
          subCategory,
          image,
          imagePath,
        });
        if ((selectedModalFile || clearExistingImage) && oldPath && oldPath !== imagePath) {
          await store.removeImagePath(oldPath);
        }
        showToast(`Updated #${padId(itemNo)} ${name}`);
      } else {
        await store.addProduct({
          id: itemNo,
          name,
          price,
          unit,
          category,
          subCategory,
          image,
          imagePath,
        });
        showToast(`Added #${padId(itemNo)} ${name}`);
      }

      closeProductModal();
      await loadProductsAndRender();
    } catch (err) {
      productFormError.textContent = err.message || "Could not save product.";
      productFormError.hidden = false;
    } finally {
      saveProductBtn.disabled = false;
    }
  });

  // Delete confirm
  confirmDeleteBtn.addEventListener("click", async () => {
    if (!pendingDeleteProduct) return;
    confirmDeleteBtn.disabled = true;
    try {
      const removed = pendingDeleteProduct;
      await store.deleteProduct(removed);
      closeDeleteModal();
      await loadProductsAndRender();
      showToast(`Deleted #${padId(removed.id)} ${removed.name}`);
    } catch (err) {
      showToast(err.message || "Delete failed");
    } finally {
      confirmDeleteBtn.disabled = false;
    }
  });

  // Inline card actions
  adminList.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const id = Number(btn.dataset.id);
    const product = products.find((p) => Number(p.id) === id);
    if (!product) return;

    if (action === "save-price") {
      const input = adminList.querySelector(`.inline-price-input[data-price-id="${id}"]`);
      const nextPrice = Number(input ? input.value : 0);
      if (!nextPrice || nextPrice <= 0) {
        showToast("Enter a valid positive price");
        return;
      }
      btn.disabled = true;
      try {
        await store.updateProduct(product, { price: nextPrice });
        await loadProductsAndRender();
        showToast(`Price updated: #${padId(id)} → ₹${nextPrice}/${product.unit}`);
      } catch (err) {
        showToast(err.message || "Price update failed");
      } finally {
        btn.disabled = false;
      }
    } else if (action === "upload-photo") {
      quickPhotoTarget = product;
      quickPhotoInput.value = "";
      quickPhotoInput.click();
    } else if (action === "edit") {
      openProductModal(product);
    } else if (action === "delete") {
      openDeleteModal(product);
    }
  });

  // Direct Upload / Change Photo
  quickPhotoInput.addEventListener("change", async () => {
    const file = quickPhotoInput.files && quickPhotoInput.files[0];
    if (!file || !quickPhotoTarget) return;
    const target = quickPhotoTarget;
    quickPhotoTarget = null;

    showToast(`Uploading photo for #${padId(target.id)}...`);
    try {
      const uploaded = await store.uploadImage(file, target.id);
      const oldPath = target.imagePath;
      await store.updateProduct(target, {
        image: uploaded.url,
        imagePath: uploaded.path,
      });
      if (oldPath && oldPath !== uploaded.path) {
        await store.removeImagePath(oldPath);
      }
      await loadProductsAndRender();
      showToast(`Photo updated for #${padId(target.id)}`);
    } catch (err) {
      showToast(err.message || "Photo upload failed");
    }
  });

  // Export updated products.js backup
  exportProductsBtn.addEventListener("click", () => {
    const cleanList = products.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      unit: p.unit || "kg",
      category: p.category,
      subCategory: p.subCategory,
      image: p.image && !p.image.startsWith("data:") ? p.image : null,
    }));

    const content = `/**\n * Exported from SLG Admin Panel\n */\nconst BUSINESS_INFO = ${JSON.stringify(BUSINESS_INFO, null, 2)};\n\nconst CATEGORIES = ${JSON.stringify(CATEGORIES, null, 2)};\n\nconst PRODUCTS = ${JSON.stringify(cleanList, null, 2)};\n`;
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products.js";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Exported products.js");
  });

  resetLocalBtn.addEventListener("click", () => {
    if (!confirm("Reset local preview edits back to the original 32 products?")) return;
    products = store.resetLocalDemo();
    renderList();
    showToast("Local demo data reset to 32 items");
  });

  // Auth Events
  if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener("click", () => {
      const wasShowing = loginPassword.type === "text";
      const nowShowing = !wasShowing;
      loginPassword.type = nowShowing ? "text" : "password";
      togglePasswordBtn.setAttribute("aria-pressed", String(nowShowing));
      togglePasswordBtn.setAttribute("aria-label", nowShowing ? "Hide password" : "Show password");
      if (eyeIconOpen) eyeIconOpen.toggleAttribute("hidden", nowShowing);
      if (eyeIconClosed) eyeIconClosed.toggleAttribute("hidden", !nowShowing);
    });
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    loginSubmitBtn.disabled = true;
    const { session, error } = await store.signIn(
      loginEmail.value.trim(),
      loginPassword.value
    );
    loginSubmitBtn.disabled = false;
    if (error || !session) {
      loginError.textContent = (error && error.message) || "Invalid login credentials.";
      loginError.hidden = false;
      return;
    }
    await showDashboard();
  });

  enterLocalModeBtn.addEventListener("click", () => {
    showDashboard();
  });

  logoutBtn.addEventListener("click", async () => {
    await store.signOut();
    showAuthScreen();
  });

  // Toolbar & Modal wiring
  adminSearch.addEventListener("input", renderList);
  adminCategoryFilter.addEventListener("change", renderList);
  adminResetFilterBtn.addEventListener("click", () => {
    adminSearch.value = "";
    adminCategoryFilter.value = "all";
    renderList();
  });
  addProductBtn.addEventListener("click", () => openProductModal(null));
  modalBackdrop.addEventListener("click", closeProductModal);
  modalCloseBtn.addEventListener("click", closeProductModal);
  cancelModalBtn.addEventListener("click", closeProductModal);
  deleteBackdrop.addEventListener("click", closeDeleteModal);
  deleteCloseBtn.addEventListener("click", closeDeleteModal);
  cancelDeleteBtn.addEventListener("click", closeDeleteModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!productModal.hidden) closeProductModal();
      if (!deleteModal.hidden) closeDeleteModal();
    }
  });

  // Boot
  async function init() {
    modeBadge.textContent = store.getModeLabel();
    modeBadge.classList.toggle("is-live", store.isSupabaseActive);

    if (store.isSupabaseActive) {
      const session = await store.getSession();
      if (session) {
        await showDashboard();
      } else {
        showAuthScreen();
      }
    } else {
      if (store.initError && store.initError !== "config-missing") {
        const callout = localModePanel.querySelector(".setup-callout");
        if (callout) {
          callout.innerHTML = `<strong>Supabase connection issue</strong><p>${escapeHtml(store.initError)}</p>`;
        }
      }
      showAuthScreen();
    }
  }

  init();
})();
