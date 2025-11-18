// app.js
// Shared utilities + public home page logic
// - Toast system
// - Public listings (index.html)
// - Basic nav auth label

(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  /* ==========================
     Toast System
     ========================== */

  function showToast(message, type = "success", title) {
    const container = $("#toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type === "error" ? "error" : ""}`;

    const iconSpan = document.createElement("span");
    iconSpan.className = "toast-icon";

    if (type === "error") {
      iconSpan.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>';
    } else {
      iconSpan.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
    }

    const content = document.createElement("div");
    content.className = "toast-content";

    const titleEl = document.createElement("div");
    titleEl.className = "toast-title";
    titleEl.textContent = title || (type === "error" ? "Error" : "Success");

    const messageEl = document.createElement("div");
    messageEl.className = "toast-message";
    messageEl.textContent = message;

    content.appendChild(titleEl);
    content.appendChild(messageEl);

    toast.appendChild(iconSpan);
    toast.appendChild(content);

    container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(20px)";
      setTimeout(() => toast.remove(), 250);
    }, 3000);
  }

  // Expose globally so dashboard/login can use
  window.KR = window.KR || {};
  window.KR.showToast = showToast;

  /* ==========================
     Helper: Format price
     ========================== */

  function formatPrice(value) {
    if (isNaN(value) || value === null || value === "") return "–";
    return `₹${Number(value).toLocaleString("en-IN")}/day`;
  }

  window.KR.formatPrice = formatPrice;

  /* ==========================
     Auth Nav Label
     ========================== */

  function initNavAuth() {
    const link = $("#nav-auth-link");
    if (!link) return;

    const name = localStorage.getItem("userName");
    if (name) {
      link.textContent = "My Dashboard";
      link.href = "dashboard.html";
    } else {
      link.textContent = "Login";
      link.href = "login.html";
    }
  }

  /* ==========================
     Public Listings (index)
     ========================== */

  let allItems = [];
  let filteredItems = [];

  function initPublicHome() {
    const listingsGrid = $("#listingsGrid");
    if (!listingsGrid) return; // Not on index.html

    const skeleton = $("#listingsSkeleton");
    const noResults = $("#noResults");
    const searchInput = $("#searchInput");
    const categorySelect = $("#categorySelect");
    const categoryCarousel = $("#categoryCarousel");
    const scrollToListingsBtn = $("#scrollToListings");
    const heroTotalItems = $("#hero-total-items");
    const footerYear = $("#footerYear");

    if (footerYear) {
      footerYear.textContent = new Date().getFullYear();
    }

    if (scrollToListingsBtn) {
      scrollToListingsBtn.addEventListener("click", () => {
        const section = document.querySelector(".listings-section");
        if (section) section.scrollIntoView({ behavior: "smooth" });
      });
    }

    function setLoading(isLoading) {
      if (skeleton) skeleton.style.display = isLoading ? "grid" : "none";
      if (listingsGrid) listingsGrid.style.display = isLoading ? "none" : "grid";
      if (noResults) noResults.style.display = "none";
    }

    async function fetchListings() {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}?action=list`);
        if (!res.ok) throw new Error("Failed to fetch listings");
        const data = await res.json();

        // Expecting array of rows with:
        // name, category, price, contact, ownerName, location, image, description, timestamp, id (optional)
        allItems = Array.isArray(data) ? data : [];
        filteredItems = allItems.slice();

        if (heroTotalItems) heroTotalItems.textContent = allItems.length || "0";

        renderListings();
      } catch (err) {
        console.error(err);
        window.KR.showToast("Unable to load listings. Please try again.", "error");
      } finally {
        setLoading(false);
      }
    }

    function matchesFilter(item, query, category) {
      const q = query.trim().toLowerCase();
      const cat = category.toLowerCase();

      let matchCategory =
        cat === "all" ||
        (item.category && String(item.category).toLowerCase() === cat);

      let text =
        (item.name || "") +
        " " +
        (item.description || "") +
        " " +
        (item.location || "") +
        " " +
        (item.ownerName || "");

      let matchSearch =
        !q || text.toLowerCase().includes(q) || String(item.price || "").includes(q);

      return matchCategory && matchSearch;
    }

    function renderListings() {
      listingsGrid.innerHTML = "";

      const query = searchInput ? searchInput.value : "";
      const selCategory = categorySelect ? categorySelect.value : "all";

      filteredItems = allItems.filter((item) =>
        matchesFilter(item, query, selCategory)
      );

      if (!filteredItems.length) {
        listingsGrid.style.display = "none";
        if (noResults) noResults.style.display = "block";
        return;
      }

      listingsGrid.style.display = "grid";
      if (noResults) noResults.style.display = "none";

      filteredItems.forEach((item) => {
        const card = document.createElement("article");
        card.className = "listing-card";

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
        const owner = document.createElement("div");
        owner.innerHTML = `<i class="fa-solid fa-user"></i> ${
          item.ownerName || "Owner"
        }`;
        meta.appendChild(price);
        meta.appendChild(owner);

        const ownerLine = document.createElement("div");
        ownerLine.className = "owner-line";
        ownerLine.textContent = item.description || "No description provided.";

        const actions = document.createElement("div");
        actions.className = "listing-actions";

        const phone = (item.contact || "").toString().trim();
        const waLink = `https://wa.me/${phone}?text=${encodeURIComponent(
          `Namaste! I saw your "${item.name || "farm tool"}" on KrishiRent and I am interested in renting it.`
        )}`;

        const callBtn = document.createElement("a");
        callBtn.href = phone ? `tel:${phone}` : "#";
        callBtn.className = "btn-call";
        callBtn.innerHTML =
          '<i class="fa-solid fa-phone"></i><span>Call</span>';
        if (!phone) callBtn.setAttribute("aria-disabled", "true");

        const waBtn = document.createElement("a");
        waBtn.href = phone ? waLink : "#";
        waBtn.target = "_blank";
        waBtn.rel = "noopener noreferrer";
        waBtn.className = "btn-whatsapp";
        waBtn.innerHTML =
          '<i class="fa-brands fa-whatsapp"></i><span>WhatsApp</span>';
        if (!phone) waBtn.setAttribute("aria-disabled", "true");

        actions.appendChild(waBtn);
        actions.appendChild(callBtn);

        content.appendChild(title);
        content.appendChild(meta);
        content.appendChild(ownerLine);
        content.appendChild(actions);

        card.appendChild(imgWrapper);
        card.appendChild(content);

        listingsGrid.appendChild(card);
      });
    }

    // Events
    if (searchInput) {
      searchInput.addEventListener("input", () => renderListings());
    }
    if (categorySelect) {
      categorySelect.addEventListener("change", () => {
        // Sync carousel pill active state
        const targetCat = categorySelect.value;
        $$("#categoryCarousel .category-pill").forEach((pill) => {
          const cat = pill.getAttribute("data-category");
          pill.classList.toggle("active", cat === targetCat);
        });
        renderListings();
      });
    }
    if (categoryCarousel) {
      categoryCarousel.addEventListener("click", (e) => {
        const pill = e.target.closest(".category-pill");
        if (!pill) return;
        const cat = pill.getAttribute("data-category");
        $$("#categoryCarousel .category-pill").forEach((p) =>
          p.classList.toggle("active", p === pill)
        );
        if (categorySelect) categorySelect.value = cat;
        renderListings();
      });
    }

    // Initial load
    fetchListings();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavAuth();
    initPublicHome();
  });
})();
