// dashboard.js
// - Auth check (localStorage)
// - Fetch all items and filter by owner
// - Add / Edit / Delete items via Google Sheets backend
// - Image is sent as base64 in item.image; Apps Script uploads to Drive

document.addEventListener("DOMContentLoaded", () => {
  const userName = localStorage.getItem("userName");
  const userPhone = localStorage.getItem("userPhone");

  // Auth guard: dashboard is protected
  if (!userName || !userPhone) {
    window.location.href = "login.html";
    return;
  }

  /* Elements */

  const userNameLabel = document.getElementById("userNameLabel");
  const statTotalItems = document.getElementById("statTotalItems");
  const statPhone = document.getElementById("statPhone");
  const statLastSync = document.getElementById("statLastSync");
  const logoutBtn = document.getElementById("logoutBtn");

  const dashboardListings = document.getElementById("dashboardListings");
  const dashboardSkeleton = document.getElementById("dashboardSkeleton");
  const dashboardEmpty = document.getElementById("dashboardEmpty");

  const filterSelect = document.getElementById("dashboardCategoryFilter");

  const addItemBtn = document.getElementById("addItemBtn");
  const emptyAddBtn = document.getElementById("emptyAddBtn");

  const itemModalBackdrop = document.getElementById("itemModalBackdrop");
  const itemModalTitle = document.getElementById("itemModalTitle");
  const itemForm = document.getElementById("itemForm");
  const itemIdInput = document.getElementById("itemId");
  const inputName = document.getElementById("toolName");
  const inputCategory = document.getElementById("toolCategory");
  const inputPrice = document.getElementById("toolPrice");
  const inputLocation = document.getElementById("toolLocation");
  const inputContact = document.getElementById("toolContact");
  const inputDescription = document.getElementById("toolDescription");
  const inputImageFile = document.getElementById("toolImageFile");
  const saveItemBtn = document.getElementById("saveItemBtn");
  const cancelItemBtn = document.getElementById("cancelItemBtn");
  const closeItemModalBtn = document.getElementById("closeItemModal");

  const confirmModalBackdrop = document.getElementById("confirmModalBackdrop");
  const closeConfirmModalBtn = document.getElementById("closeConfirmModal");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

  let items = [];
  let filteredItems = [];
  let deleteTargetId = null;
  let isSaving = false;

  // Convert selected file to Base64 string
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result); // "data:image/...;base64,..."
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }

  // Initialize header labels
  if (userNameLabel) userNameLabel.textContent = userName;
  if (statPhone) statPhone.textContent = userPhone;

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("userName");
      localStorage.removeItem("userPhone");
      window.location.href = "login.html";
    });
  }

  /* Helpers */

  function setLoading(isLoading) {
    if (dashboardSkeleton)
      dashboardSkeleton.style.display = isLoading ? "grid" : "none";
    if (dashboardListings)
      dashboardListings.style.display = isLoading ? "none" : "grid";
    if (dashboardEmpty) dashboardEmpty.style.display = "none";
  }

  function updateStats() {
    if (statTotalItems) statTotalItems.textContent = items.length;
    if (statLastSync)
      statLastSync.textContent = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });
  }

  function openItemModal(mode, item) {
    if (!itemModalBackdrop) return;
    itemModalBackdrop.classList.add("open");

    if (mode === "edit" && item) {
      itemModalTitle.textContent = "Edit Tool";
      itemIdInput.value = item.id || item.timestamp || "";
      inputName.value = item.name || "";
      inputCategory.value = item.category || "";
      inputPrice.value = item.price || "";
      inputLocation.value = item.location || "";
      inputContact.value = item.contact || userPhone;
      inputDescription.value = item.description || "";
      // store current image URL in dataset so we can keep it if user doesn't pick a new file
      itemModalBackdrop.dataset.currentImage = item.image || "";
    } else {
      itemModalTitle.textContent = "Add New Tool";
      itemIdInput.value = "";
      itemForm.reset();
      inputContact.value = userPhone;
      itemModalBackdrop.dataset.currentImage = "";
    }
  }

  function closeItemModal() {
    if (!itemModalBackdrop) return;
    itemModalBackdrop.classList.remove("open");
    isSaving = false;
  }

  function openConfirmModal(id) {
    deleteTargetId = id;
    if (confirmModalBackdrop)
      confirmModalBackdrop.classList.add("open");
  }

  function closeConfirmModal() {
    deleteTargetId = null;
    if (confirmModalBackdrop)
      confirmModalBackdrop.classList.remove("open");
  }

  function matchesFilter(item, categoryValue) {
    const c = categoryValue.toLowerCase();
    if (c === "all") return true;
    return (
      item.category &&
      String(item.category).toLowerCase() === c
    );
  }

  function renderDashboardListings() {
    if (!dashboardListings) return;

    dashboardListings.innerHTML = "";

    const selectedCat = filterSelect ? filterSelect.value : "all";
    filteredItems = items.filter((item) => matchesFilter(item, selectedCat));

    if (!filteredItems.length) {
      dashboardListings.style.display = "none";
      if (dashboardEmpty) dashboardEmpty.style.display = "block";
      return;
    }

    dashboardListings.style.display = "grid";
    if (dashboardEmpty) dashboardEmpty.style.display = "none";

    filteredItems.forEach((item) => {
      const card = document.createElement("article");
      card.className = "listing-card";
      card.dataset.id = item.id || item.timestamp || "";

      const imgWrapper = document.createElement("div");
      imgWrapper.className = "listing-img-wrapper";

      const img = document.createElement("img");
      img.src =
        item.image ||
        "https://images.pexels.com/photos/1595104/pexels-photo-1595104.jpeg?auto=compress&cs=tinysrgb&w=800";
      img.alt = item.name || "Farm tool";

      const catBadge = document.createElement("span");
      catBadge.className = "badge-category";
      catBadge.textContent = item.category || "Tool";

      const locBadge = document.createElement("span");
      locBadge.className = "badge-location";
      locBadge.innerHTML = `<i class="fa-solid fa-location-dot"></i> ${
        item.location || "Unknown"
      }`;

      imgWrapper.appendChild(img);
      imgWrapper.appendChild(catBadge);
      imgWrapper.appendChild(locBadge);

      const content = document.createElement("div");
      content.className = "listing-content";

      const title = document.createElement("h3");
      title.className = "listing-title";
      title.textContent = item.name || "Unnamed tool";

      const meta = document.createElement("div");
      meta.className = "listing-meta";
      const price = document.createElement("div");
      price.innerHTML = `<strong>${window.KR.formatPrice(
        item.price
      )}</strong>`;
      const ts = document.createElement("div");
      ts.innerHTML = `<i class="fa-solid fa-clock"></i> ${
        item.timestamp || ""
      }`;
      meta.appendChild(price);
      meta.appendChild(ts);

      const desc = document.createElement("div");
      desc.className = "owner-line";
      desc.textContent = item.description || "No description";

      const actionsRow = document.createElement("div");
      actionsRow.className = "dashboard-actions";

      const editBtn = document.createElement("button");
      editBtn.className = "btn-small";
      editBtn.innerHTML =
        '<i class="fa-solid fa-pen"></i><span>Edit</span>';
      editBtn.addEventListener("click", () => openItemModal("edit", item));

      const delBtn = document.createElement("button");
      delBtn.className = "btn-small danger";
      delBtn.innerHTML =
        '<i class="fa-solid fa-trash"></i><span>Delete</span>';
      delBtn.addEventListener("click", () =>
        openConfirmModal(item.id || item.timestamp)
      );

      actionsRow.appendChild(editBtn);
      actionsRow.appendChild(delBtn);

      content.appendChild(title);
      content.appendChild(meta);
      content.appendChild(desc);
      content.appendChild(actionsRow);

      card.appendChild(imgWrapper);
      card.appendChild(content);

      dashboardListings.appendChild(card);
    });
  }

  /* Backend calls */

  async function fetchUserItems() {
    try {
      setLoading(true);

      const res = await fetch(`${API_URL}?action=list`);
      if (!res.ok) throw new Error("Failed to fetch items");
      const data = await res.json();

      // Filter items by ownerName & contact (phone)
      const phoneDigits = userPhone.replace(/\D/g, "");
      items = (Array.isArray(data) ? data : []).filter((row) => {
        const ownerName = (row.ownerName || "").trim();
        const contactDigits = String(row.contact || "")
          .trim()
          .replace(/\D/g, "");
        return (
          ownerName.toLowerCase() === userName.toLowerCase() &&
          contactDigits === phoneDigits
        );
      });

      updateStats();
      renderDashboardListings();
    } catch (err) {
      console.error(err);
      window.KR.showToast("Error loading your listings.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function createOrUpdateItem(e) {
    e.preventDefault();
    if (isSaving) return;
    isSaving = true;

    const id = itemIdInput.value;

    const payload = {
      name: inputName.value.trim(),
      category: inputCategory.value,
      price: inputPrice.value,
      contact: inputContact.value.trim() || userPhone,
      ownerName: userName,
      location: inputLocation.value.trim(),
      description: inputDescription.value.trim(),
    };

    if (!payload.name || !payload.category || !payload.location) {
      window.KR.showToast("Please fill all required fields.", "error");
      isSaving = false;
      return;
    }

    try {
      saveItemBtn.disabled = true;
      saveItemBtn.textContent = "Saving...";

      // IMAGE handling: keep old image if editing, or require new for add
      let imageToSend = itemModalBackdrop.dataset.currentImage || "";

      const file = inputImageFile.files[0];
      if (file) {
        imageToSend = await fileToBase64(file); // base64 string
      }

      if (!id && !imageToSend) {
        window.KR.showToast("Please add an image", "error");
        isSaving = false;
        saveItemBtn.disabled = false;
        saveItemBtn.textContent = "Save";
        return;
      }

      payload.image = imageToSend;

      const body = {
        action: id ? "update" : "add",
        item: id ? { id, ...payload } : payload,
      };

      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const result = await res.json();
      if (!result.success) throw new Error(result.error || "Save failed");

      window.KR.showToast(
        `Listing ${id ? "updated" : "created"} successfully.`
      );
      closeItemModal();
      await fetchUserItems();
    } catch (err) {
      console.error(err);
      window.KR.showToast(err.message || "Save error", "error");
    } finally {
      isSaving = false;
      saveItemBtn.disabled = false;
      saveItemBtn.textContent = "Save";
    }
  }

  async function deleteItem() {
    if (!deleteTargetId) return;

    try {
      confirmDeleteBtn.disabled = true;
      confirmDeleteBtn.textContent = "Deleting...";

      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete",
          id: deleteTargetId,
        }),
      });

      if (!res.ok) throw new Error("Request failed");
      const result = await res.json();
      if (!result.success && result.error) {
        throw new Error(result.error);
      }

      window.KR.showToast("Listing deleted.");
      closeConfirmModal();
      await fetchUserItems();
    } catch (err) {
      console.error(err);
      window.KR.showToast("Unable to delete listing.", "error");
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = "Delete";
    }
  }

  /* Event wiring */

  if (addItemBtn) addItemBtn.addEventListener("click", () => openItemModal("add"));
  if (emptyAddBtn) emptyAddBtn.addEventListener("click", () => openItemModal("add"));

  if (cancelItemBtn) cancelItemBtn.addEventListener("click", closeItemModal);
  if (closeItemModalBtn) closeItemModalBtn.addEventListener("click", closeItemModal);

  if (itemModalBackdrop) {
    itemModalBackdrop.addEventListener("click", (e) => {
      if (e.target === itemModalBackdrop) closeItemModal();
    });
  }

  if (confirmModalBackdrop) {
    confirmModalBackdrop.addEventListener("click", (e) => {
      if (e.target === confirmModalBackdrop) closeConfirmModal();
    });
  }
  if (closeConfirmModalBtn)
    closeConfirmModalBtn.addEventListener("click", closeConfirmModal);
  if (cancelDeleteBtn)
    cancelDeleteBtn.addEventListener("click", closeConfirmModal);

  if (confirmDeleteBtn) confirmDeleteBtn.addEventListener("click", deleteItem);

  if (filterSelect) {
    filterSelect.addEventListener("change", () => renderDashboardListings());
  }

  if (itemForm) itemForm.addEventListener("submit", createOrUpdateItem);

  // Initial load
  fetchUserItems();
});
