/**
 * Unified Catalogue Data Store (Supabase Live Mode + Local Fallback Mode)
 */
(function () {
  "use strict";

  const LOCAL_STORAGE_KEY = "slgi_catalogue_products_v4";
  const cfg = window.SUPABASE_CONFIG || {};
  const cleanUrl = typeof cfg.url === "string" ? cfg.url.trim().replace(/\/+$/, "") : "";
  const cleanKey = typeof cfg.anonKey === "string" ? cfg.anonKey.trim() : "";
  const isPlaceholderKey = /yahan_|paste_here|your_anon/i.test(cleanKey);
  const isValidKey =
    cleanKey.length > 20 &&
    !isPlaceholderKey &&
    (cleanKey.startsWith("sb_publishable_") || cleanKey.startsWith("eyJ") || cleanKey.length >= 30);
  const isConfigured = /^https?:\/\/[^/\s]+/i.test(cleanUrl) && isValidKey;

  let client = null;
  let initError = null;
  if (!isConfigured) {
    initError = "config-missing";
  } else if (!window.supabase || typeof window.supabase.createClient !== "function") {
    initError = "Supabase SDK failed to load from CDN (check internet or ad-blocker).";
    console.error("[CatalogueStore]", initError);
  } else {
    try {
      client = window.supabase.createClient(cleanUrl, cleanKey);
    } catch (err) {
      initError = err && err.message ? err.message : "Failed to initialize Supabase client.";
      console.error("[CatalogueStore] createClient failed:", err);
    }
  }

  const isSupabaseActive = Boolean(client);
  const bucketName = cfg.bucket || "product-images";

  function padId(id) {
    return String(id).padStart(2, "0");
  }

  function normalizeFromDb(row) {
    return {
      dbId: row.id,
      id: Number(row.item_no),
      name: row.name,
      price: Number(row.price),
      unit: row.unit || "kg",
      category: row.category,
      subCategory: row.sub_category || "Spices",
      image: row.image_url || null,
      imagePath: row.image_path || null,
    };
  }

  function normalizeFromSeed(item) {
    const autoImg =
      !item.image && BUSINESS_INFO.autoLoadImages
        ? `images/${padId(item.id)}.${BUSINESS_INFO.imageExtension}`
        : null;
    return {
      dbId: null,
      id: Number(item.id),
      name: item.name,
      price: Number(item.price),
      unit: item.unit || "kg",
      category: item.category,
      subCategory: item.subCategory || "Spices",
      image: item.image || autoImg,
      imagePath: null,
    };
  }

  function readLocalProducts() {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.sort((a, b) => Number(a.id) - Number(b.id));
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return PRODUCTS.map(normalizeFromSeed).sort((a, b) => a.id - b.id);
  }

  function writeLocalProducts(list) {
    const sorted = [...list].sort((a, b) => Number(a.id) - Number(b.id));
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sorted));
    return sorted;
  }

  function compressImageToDataUrl(file, maxWidth = 900, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
          resolve(canvas.toDataURL(mime, quality));
        };
        img.onerror = () => reject(new Error("Could not process image file."));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("Could not read image file."));
      reader.readAsDataURL(file);
    });
  }

  function getSafeExt(file) {
    const name = (file.name || "").toLowerCase();
    const match = name.match(/\.(jpe?g|png|webp|gif)$/);
    if (match) return match[1] === "jpeg" ? "jpg" : match[1];
    if (file.type === "image/png") return "png";
    if (file.type === "image/webp") return "webp";
    return "jpg";
  }

  window.CatalogueStore = {
    isSupabaseActive,
    initError,
    supabaseUrl: cleanUrl,
    bucketName,
    client,

    getModeLabel() {
      return isSupabaseActive ? "Supabase Live" : "Local Preview Mode";
    },

    async getProducts() {
      if (isSupabaseActive) {
        try {
          const { data, error } = await client
            .from("products")
            .select("*")
            .order("item_no", { ascending: true });
          if (error) throw error;
          if (Array.isArray(data)) {
            return {
              products: data.map(normalizeFromDb),
              source: "supabase",
              warning: null,
            };
          }
        } catch (err) {
          console.error("Supabase load failed, falling back to local data:", err);
          return {
            products: readLocalProducts(),
            source: "local-fallback",
            warning: err.message || "Could not reach Supabase; showing cached catalogue.",
          };
        }
      }
      return {
        products: readLocalProducts(),
        source: "local",
        warning: null,
      };
    },

    async getSession() {
      if (!isSupabaseActive) return null;
      const { data } = await client.auth.getSession();
      return data ? data.session : null;
    },

    async signIn(email, password) {
      if (!isSupabaseActive) {
        return { session: { user: { email: "local-demo@admin" } }, error: null };
      }
      try {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) {
          console.error("[CatalogueStore] signIn error:", error);
          const msg = error.message || "Invalid login credentials.";
          const isFetchErr = /failed to fetch|load failed|networkerror/i.test(msg);
          if (isFetchErr) {
            return {
              session: null,
              error: {
                ...error,
                message: `${msg} (target: ${cleanUrl}/auth/v1/token — check DNS, internet, VPN/ad-blocker, or refresh cache).`,
              },
            };
          }
          return { session: null, error };
        }
        return { session: data ? data.session : null, error: null };
      } catch (err) {
        console.error("[CatalogueStore] signIn exception:", err);
        const errName = err && err.name ? `${err.name}: ` : "";
        const errMsg = err && err.message ? err.message : String(err);
        return {
          session: null,
          error: {
            message: `${errName}${errMsg} (target: ${cleanUrl}/auth/v1/token — check internet, DNS, VPN/ad-blocker, or clear browser cache).`,
          },
        };
      }
    },

    async signOut() {
      if (!isSupabaseActive) return;
      await client.auth.signOut();
    },

    async uploadImage(file, itemNo) {
      if (!file) return { url: null, path: null };
      if (!file.type.startsWith("image/")) {
        throw new Error("Please select a valid image file (JPG, PNG, or WEBP).");
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image must be 5 MB or smaller.");
      }

      if (isSupabaseActive) {
        const ext = getSafeExt(file);
        const path = `products/${padId(itemNo)}-${Date.now()}.${ext}`;
        const { error: uploadErr } = await client.storage
          .from(bucketName)
          .upload(path, file, { cacheControl: "31536000", upsert: true });
        if (uploadErr) throw uploadErr;

        const { data: pubData } = client.storage.from(bucketName).getPublicUrl(path);
        return { url: pubData.publicUrl, path };
      }

      // Local demo mode: compress to data URL so it fits inside localStorage
      const dataUrl = await compressImageToDataUrl(file);
      return { url: dataUrl, path: null };
    },

    async removeImagePath(imagePath) {
      if (!isSupabaseActive || !imagePath) return;
      try {
        await client.storage.from(bucketName).remove([imagePath]);
      } catch (err) {
        console.warn("Could not delete old image from storage:", err);
      }
    },

    async addProduct(payload) {
      const itemNo = Number(payload.id);
      const record = {
        item_no: itemNo,
        name: payload.name.trim(),
        price: Number(payload.price),
        unit: (payload.unit || "kg").trim(),
        category: payload.category,
        sub_category: payload.subCategory.trim(),
        image_url: payload.image || null,
        image_path: payload.imagePath || null,
      };

      if (isSupabaseActive) {
        const { data, error } = await client
          .from("products")
          .insert([record])
          .select()
          .single();
        if (error) throw error;
        return normalizeFromDb(data);
      }

      const list = readLocalProducts();
      if (list.some((p) => Number(p.id) === itemNo)) {
        throw new Error(`Item #${padId(itemNo)} already exists. Choose a different item number.`);
      }
      const created = {
        dbId: null,
        id: itemNo,
        name: record.name,
        price: record.price,
        unit: record.unit,
        category: record.category,
        subCategory: record.sub_category,
        image: record.image_url,
        imagePath: null,
      };
      list.push(created);
      writeLocalProducts(list);
      return created;
    },

    async updateProduct(existing, updates) {
      const nextItemNo = Number(updates.id ?? existing.id);
      const record = {
        item_no: nextItemNo,
        name: (updates.name ?? existing.name).trim(),
        price: Number(updates.price ?? existing.price),
        unit: (updates.unit ?? existing.unit ?? "kg").trim(),
        category: updates.category ?? existing.category,
        sub_category: (updates.subCategory ?? existing.subCategory).trim(),
        image_url: updates.image !== undefined ? updates.image : existing.image,
        image_path: updates.imagePath !== undefined ? updates.imagePath : existing.imagePath,
      };

      if (isSupabaseActive) {
        let query = client.from("products").update(record);
        query = existing.dbId
          ? query.eq("id", existing.dbId)
          : query.eq("item_no", existing.id);
        const { data, error } = await query.select().single();
        if (error) throw error;
        return normalizeFromDb(data);
      }

      const list = readLocalProducts();
      if (
        nextItemNo !== existing.id &&
        list.some((p) => Number(p.id) === nextItemNo)
      ) {
        throw new Error(`Item #${padId(nextItemNo)} already exists.`);
      }
      const idx = list.findIndex((p) => Number(p.id) === Number(existing.id));
      if (idx === -1) throw new Error("Product not found.");
      const updated = {
        ...list[idx],
        id: nextItemNo,
        name: record.name,
        price: record.price,
        unit: record.unit,
        category: record.category,
        subCategory: record.sub_category,
        image: record.image_url,
        imagePath: record.image_path,
      };
      list[idx] = updated;
      writeLocalProducts(list);
      return updated;
    },

    async deleteProduct(existing) {
      if (isSupabaseActive) {
        let query = client.from("products").delete();
        query = existing.dbId
          ? query.eq("id", existing.dbId)
          : query.eq("item_no", existing.id);
        const { error } = await query;
        if (error) throw error;
        if (existing.imagePath) {
          await this.removeImagePath(existing.imagePath);
        }
        return;
      }

      const list = readLocalProducts().filter((p) => Number(p.id) !== Number(existing.id));
      writeLocalProducts(list);
    },

    resetLocalDemo() {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      return PRODUCTS.map(normalizeFromSeed).sort((a, b) => a.id - b.id);
    },
  };
})();
