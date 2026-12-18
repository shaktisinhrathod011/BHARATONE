
import {
  initializeApp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA6Q4z1BC8IMewNq-XFLx7WNwGeCgF2Kl4",
  authDomain: "bharatone-360.firebaseapp.com",
  projectId: "bharatone-360",
  storageBucket: "bharatone-360.firebasestorage.app",
  messagingSenderId: "694066981821",
  appId: "1:694066981821:web:193709ac4924141fb8c0d4",
  measurementId: "G-Z4MDS7CLKG"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = id => document.getElementById(id);

function say(message) {
  alert(message);
}

function safeText(tag, value, className = "") {
  const el = document.createElement(tag);
  el.textContent = value || "";
  if (className) el.className = className;
  return el;
}

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function validMobile(value) {
  return /^[6-9]\d{9}$/.test(value);
}

function contactActions(mobile) {
  const wrap = document.createElement("div");
  wrap.className = "card-actions";

  if (validMobile(mobile || "")) {
    const call = safeText("a", "Call");
    call.href = "tel:" + mobile;

    const whatsapp = safeText("a", "WhatsApp");
    whatsapp.href = "https://wa.me/91" + mobile;
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener";

    wrap.append(call, whatsapp);
  }

  return wrap;
}

let activeCategory = "";
let generalListings = [];
let editingListingId = null;

onAuthStateChanged(auth, user => {
  console.log(
    user ? "BHARATONE user logged in" : "User not logged in"
  );
});
function openGeneralCategory(category) {
  activeCategory = category;
  editingListingId = null;

  let section = $("generalCategorySection");

  if (!section) {
    section = document.createElement("section");
    section.id = "generalCategorySection";
    document.querySelector("main").appendChild(section);
  }

  [
    "authSection",
    "profileSection",
    "dashboardSection",
    "businessSection",
    "propertySection"
  ].forEach(id => {
    const el = $(id);
    if (el) el.hidden = true;
  });

  section.hidden = false;

  section.innerHTML = `
    <div class="section-heading">
      <h2 id="generalTitle"></h2>
      <p>Connect with people across India.</p>
    </div>

    <div class="auth-box">
      <h3 id="generalFormTitle">Add New Post</h3>

      <input id="gTitle" placeholder="Title / Name">
      <input id="gType" placeholder="Type / Category">
      <input id="gPrice" type="number" min="0" placeholder="Price ₹">
      <input id="gState" placeholder="State">
      <input id="gDistrict" placeholder="District">
      <input id="gCity" placeholder="City / Village">
      <input id="gMobile" type="tel" maxlength="10"
        placeholder="10-digit Mobile Number">
      <input id="gImage" type="url" placeholder="Photo URL">
      <textarea id="gDescription" placeholder="Full Details"></textarea>

      <button id="gSaveBtn">Publish Post</button>
      <button id="gCancelBtn" hidden>Cancel Edit</button>
      <button id="gBackBtn">Back to Dashboard</button>
    </div>

    <div class="filter-panel">
      <input id="gSearch" placeholder="Search posts...">
    </div>

    <h2>Available Posts</h2>
    <div id="generalListingGrid" class="listing-grid">
      Loading...
    </div>
  `;

  $("generalTitle").textContent = "📌 " + category;

  $("gSaveBtn").onclick = saveGeneralListing;
  $("gCancelBtn").onclick = resetGeneralForm;

  $("gBackBtn").onclick = () => {
    section.hidden = true;
    if ($("dashboardSection")) {
      $("dashboardSection").hidden = false;
    }
  };

  $("gSearch").oninput = renderGeneralListings;

  loadGeneralListings();
}

async function saveGeneralListing() {
  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    const data = {
      category: activeCategory,
      title: $("gTitle").value.trim(),
      type: $("gType").value.trim(),
      price: Number($("gPrice").value) || 0,
      state: $("gState").value.trim(),
      district: $("gDistrict").value.trim(),
      city: $("gCity").value.trim(),
      mobile: $("gMobile").value.trim(),
      imageUrl: safeImageUrl($("gImage").value.trim()),
      description: $("gDescription").value.trim()
    };

    if (!data.title || !data.city || !data.mobile) {
      throw new Error("Title, City and Mobile are required.");
    }

    if (!validMobile(data.mobile)) {
      throw new Error("Enter valid 10-digit mobile number.");
    }

    if (editingListingId) {
      const old = generalListings.find(
        item => item.id === editingListingId
      );

      if (!old || old.ownerId !== user.uid) {
        throw new Error("You can edit only your own post.");
      }

      await updateDoc(
        doc(db, "listings", editingListingId),
        data
      );

      say("Post updated!");
    } else {
      await addDoc(collection(db, "listings"), {
        ...data,
        ownerId: user.uid,
        ownerName: user.displayName || user.email,
        createdAt: serverTimestamp()
      });

      say("Post published!");
    }

    resetGeneralForm();
    await loadGeneralListings();

  } catch (error) {
    say(error.message);
  }
}
async function loadGeneralListings() {
  const grid = $("generalListingGrid");
  grid.textContent = "Loading posts...";

  try {
    const snap = await getDocs(collection(db, "listings"));

    generalListings = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(item => item.category === activeCategory);

    renderGeneralListings();

  } catch (error) {
    grid.textContent = "Error: " + error.message;
  }
}

function renderGeneralListings() {
  const grid = $("generalListingGrid");
  if (!grid) return;

  grid.replaceChildren();

  const q = $("gSearch").value.trim().toLowerCase();

  const rows = generalListings.filter(item =>
    [
      item.title,
      item.type,
      item.city,
      item.district,
      item.state,
      item.description
    ].some(value =>
      String(value || "").toLowerCase().includes(q)
    )
  );

  if (!rows.length) {
    grid.textContent = "No posts found. Be the first to publish!";
    return;
  }

  rows.forEach(item => {
    const card = document.createElement("article");
    card.className = "business-card";

    card.append(
      safeText("h3", item.title),
      safeText("p", "Type: " + (item.type || "Not specified")),
      safeText(
        "p",
        [item.city, item.district, item.state]
          .filter(Boolean).join(", ")
      ),
      safeText(
        "p",
        item.price
          ? "₹ " + item.price.toLocaleString("en-IN")
          : "Price on request",
        "price"
      ),
      safeText("p", item.description || "")
    );

    const imageUrl = safeImageUrl(item.imageUrl || "");

    if (imageUrl) {
      const img = document.createElement("img");
      img.src = imageUrl;
      img.alt = item.title;
      img.loading = "lazy";
      img.className = "general-listing-image";
      card.prepend(img);
    }

    card.append(contactActions(item.mobile));

    if (auth.currentUser?.uid === item.ownerId) {
      const actions = document.createElement("div");
      actions.className = "card-actions";

      const edit = safeText("button", "Edit");
      edit.onclick = () => editGeneralListing(item);

      const del = safeText("button", "Delete");
      del.onclick = () => deleteGeneralListing(item);

      actions.append(edit, del);
      card.append(actions);
    }

    grid.append(card);
  });
}

function editGeneralListing(item) {
  editingListingId = item.id;

  $("gTitle").value = item.title || "";
  $("gType").value = item.type || "";
  $("gPrice").value = item.price || "";
  $("gState").value = item.state || "";
  $("gDistrict").value = item.district || "";
  $("gCity").value = item.city || "";
  $("gMobile").value = item.mobile || "";
  $("gImage").value = item.imageUrl || "";
  $("gDescription").value = item.description || "";

  $("generalFormTitle").textContent = "Edit Post";
  $("gSaveBtn").textContent = "Update Post";
  $("gCancelBtn").hidden = false;

  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteGeneralListing(item) {
  if (item.ownerId !== auth.currentUser?.uid) {
    say("You can delete only your own post.");
    return;
  }

  if (!confirm("Are you sure you want to delete this post?")) {
    return;
  }

  try {
    await deleteDoc(doc(db, "listings", item.id));
    say("Post deleted!");
    await loadGeneralListings();
  } catch (error) {
    say(error.message);
  }
}

function resetGeneralForm() {
  editingListingId = null;

  [
    "gTitle", "gType", "gPrice", "gState",
    "gDistrict", "gCity", "gMobile",
    "gImage", "gDescription"
  ].forEach(id => {
    $(id).value = "";
  });

  $("generalFormTitle").textContent = "Add New Post";
  $("gSaveBtn").textContent = "Publish Post";
  $("gCancelBtn").hidden = true;
}

// CATEGORY BUTTON CONNECTION
document.querySelectorAll(".category").forEach(button => {
  button.addEventListener("click", () => {
    const category = button.dataset.category;
    openGeneralCategory(category);
  });
});
