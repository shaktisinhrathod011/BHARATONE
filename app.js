import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
  addDoc,
  collection,
  getDocs,
  updateDoc,
  deleteDoc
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

const $ = id => {
  const element = document.getElementById(id);
  if (!element) {
    console.error("Missing HTML element:", id);
  }
  return element;
};

let editingBusinessId = null;
let editingPropertyId = null;
let businessesCache = [];
let propertiesCache = [];

function say(text) {
  const message = $("message");
  if (message) message.textContent = text || "";
}

function showSection(section) {
  [
    "authSection",
    "profileSection",
    "dashboardSection",
    "businessSection",
    "propertySection"
  ].forEach(id => {
    const element = $(id);
    if (element) element.hidden = id !== section;
  });
}

function validMobile(value) {
  return /^[0-9]{10}$/.test(value);
}

function safeText(tag, value, className) {
  const el = document.createElement(tag);
  el.textContent = value ?? "";
  if (className) el.className = className;
  return el;
}

function safeImageUrl(value) {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

function makeActionLink(label, href, className) {
  const a = document.createElement("a");
  a.textContent = label;
  a.href = href;
  a.className = className;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

function contactActions(mobile) {
  const wrap = document.createElement("div");
  wrap.className = "card-actions";

  const number = String(mobile || "").replace(/\D/g, "");

  if (number.length === 10) {
    wrap.append(
      makeActionLink("Call Now", `tel:${number}`, "call-link"),
      makeActionLink(
        "WhatsApp",
        `https://wa.me/91${number}`,
        "wa-link"
      )
    );
  }

  return wrap;
}

function ownerActions(id, ownerId, type) {
  const wrap = document.createElement("div");
  wrap.className = "card-actions";

  if (auth.currentUser?.uid !== ownerId) return wrap;

  const edit = document.createElement("button");
  edit.textContent = "Edit";
  edit.className = "edit-btn";

  edit.onclick = () => {
    if (type === "property") {
      startPropertyEdit(id);
    } else {
      startBusinessEdit(id);
    }
  };

  const del = document.createElement("button");
  del.textContent = "Delete";
  del.className = "delete-btn";

  del.onclick = () => {
    if (type === "property") {
      removeProperty(id);
    } else {
      removeBusiness(id);
    }
  };

  wrap.append(edit, del);
  return wrap;
}

// SIGN UP
$("signupBtn").onclick = async () => {
  try {
    const name = $("name").value.trim();
    const email = $("email").value.trim();
    const password = $("password").value;

    if (!name || !email || password.length < 6) {
      throw new Error(
        "Enter name, valid email and password (6+ characters)."
      );
    }

    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    await updateProfile(result.user, {
      displayName: name
    });

    await setDoc(doc(db, "users", result.user.uid), {
      name,
      email,
      createdAt: serverTimestamp()
    });

    say("Account created successfully!");
  } catch (e) {
    say(e.message);
  }
};

// LOGIN
$("loginBtn").onclick = async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      $("loginEmail").value.trim(),
      $("loginPassword").value
    );
  } catch (e) {
    say(e.message);
  }
};

// SAVE PROFILE
$("saveProfileBtn").onclick = async () => {
  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login again.");
    }

    const name = $("profileName").value.trim();
    const mobile = $("mobile").value.trim();
    const state = $("state").value;
    const district = $("district").value.trim();
    const city = $("city").value.trim();
    const userType = $("userType").value;

    if (!name || !mobile || !state || !district || !city || !userType) {
      throw new Error("Please fill all profile details.");
    }

    if (!validMobile(mobile)) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    await setDoc(
      doc(db, "users", user.uid),
      {
        name,
        email: user.email,
        mobile,
        state,
        district,
        city,
        userType,
        profileCompleted: true,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );

    await updateProfile(user, {
      displayName: name
    });

    $("welcomeName").textContent = "Welcome, " + name;

    showSection("dashboardSection");

    say("Profile saved successfully!");
  } catch (e) {
    say(e.message);
  }
};

// LOGOUT
$("logoutBtn").onclick = async () => {
  try {
    await signOut(auth);
    say("Logged out successfully.");
  } catch (e) {
    say(e.message);
  }
};

// LOGIN STATE
onAuthStateChanged(auth, async user => {
  if (!user) {
    showSection("authSection");
    return;
  }

  try {
    const snap = await getDoc(doc(db, "users", user.uid));

    if (
      snap.exists() &&
      snap.data().profileCompleted === true
    ) {
      $("welcomeName").textContent =
        "Welcome, " + (snap.data().name || user.email);

      showSection("dashboardSection");
    } else {
      $("profileName").value = user.displayName || "";
      showSection("profileSection");
    }
  } catch (e) {
    say(e.message);
    showSection("profileSection");
  }
});

// CATEGORY NAVIGATION
document.querySelectorAll(".category").forEach(button => {
  button.onclick = async () => {
    const category = button.dataset.category;

    if (category === "Business Directory") {
      showSection("businessSection");
      say("");
      await loadBusinesses();

    } else if (category === "Property") {
      showSection("propertySection");
      say("");
      await loadProperties();

    } else {
      const msg = $("categoryMessage");
      if (msg) {
        msg.textContent =
          category + " section will be available soon!";
      }
    }
  };
});

// BACK TO DASHBOARD
$("backDashboardBtn").onclick = () => {
  resetBusinessForm();
  showSection("dashboardSection");
};

$("backPropertyBtn").onclick = () => {
  resetPropertyForm();
  showSection("dashboardSection");
};

// BUSINESS DIRECTORY
$("addBusinessBtn").onclick = async () => {
  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    const data = {
      name: $("businessName").value.trim(),
      category: $("businessCategory").value.trim(),
      city: $("businessCity").value.trim(),
      mobile: $("businessMobile").value.trim(),
      description: $("businessDescription").value.trim()
    };

    if (
      !data.name ||
      !data.category ||
      !data.city ||
      !data.mobile
    ) {
      throw new Error(
        "Fill business name, category, city and contact number."
      );
    }

    if (!validMobile(data.mobile)) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    if (editingBusinessId) {
      const old = businessesCache.find(
        x => x.id === editingBusinessId
      );

      if (!old || old.ownerId !== user.uid) {
        throw new Error("You can edit only your own business.");
      }

      await updateDoc(
        doc(db, "businesses", editingBusinessId),
        data
      );

      say("Business updated successfully!");

    } else {
      await addDoc(collection(db, "businesses"), {
        ...data,
        ownerId: user.uid,
        createdAt: serverTimestamp()
      });

      say("Business added successfully!");
    }

    resetBusinessForm();
    await loadBusinesses();

  } catch (e) {
    say(e.message);
  }
};

$("cancelBusinessEditBtn").onclick = resetBusinessForm;
$("businessSearch").oninput = renderBusinesses;

function resetBusinessForm() {
  editingBusinessId = null;

  [
    "businessName",
    "businessCategory",
    "businessCity",
    "businessMobile",
    "businessDescription"
  ].forEach(id => {
    $(id).value = "";
  });

  $("addBusinessBtn").textContent = "Add Business";
  $("cancelBusinessEditBtn").hidden = true;
}

async function loadBusinesses() {
  const list = $("businessList");
  list.textContent = "Loading businesses...";

  try {
    const snap = await getDocs(collection(db, "businesses"));

    businessesCache = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    renderBusinesses();

  } catch (e) {
    list.textContent = "Error loading businesses: " + e.message;
  }
}

function renderBusinesses() {
  const list = $("businessList");
  list.replaceChildren();

  const q = $("businessSearch").value.trim().toLowerCase();

  const rows = businessesCache.filter(b =>
    [b.name, b.category, b.city].some(v =>
      String(v || "").toLowerCase().includes(q)
    )
  );

  if (!rows.length) {
    list.append(
      safeText("p", "No matching businesses found.")
    );
    return;
  }

  rows.forEach(b => {
    const card = document.createElement("article");
    card.className = "business-card";

    card.append(
      safeText("h3", b.name),
      safeText("span", b.category, "pill"),
      safeText("p", "📍 " + (b.city || "")),
      safeText("p", b.description || "")
    );

    card.append(
      contactActions(b.mobile),
      ownerActions(b.id, b.ownerId, "business")
    );

    list.append(card);
  });
}

function startBusinessEdit(id) {
  const b = businessesCache.find(x => x.id === id);

  if (!b || b.ownerId !== auth.currentUser?.uid) {
    return;
  }

  editingBusinessId = id;

  $("businessName").value = b.name || "";
  $("businessCategory").value = b.category || "";
  $("businessCity").value = b.city || "";
  $("businessMobile").value = b.mobile || "";
  $("businessDescription").value = b.description || "";

  $("addBusinessBtn").textContent = "Update Business";
  $("cancelBusinessEditBtn").hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

async function removeBusiness(id) {
  const b = businessesCache.find(x => x.id === id);

  if (!b || b.ownerId !== auth.currentUser?.uid) {
    return;
  }

  if (!confirm("Delete this business listing?")) {
    return;
  }

  try {
    await deleteDoc(doc(db, "businesses", id));

    say("Business deleted.");

    await loadBusinesses();

  } catch (e) {
    say(e.message);
  }
}

// PROPERTY MARKETPLACE
$("savePropertyBtn").onclick = async () => {
  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please login first.");
    }

    const data = {
      title: $("propertyTitle").value.trim(),
      type: $("propertyType").value,
      purpose: $("propertyPurpose").value,
      price: Number($("propertyPrice").value),
      area: $("propertyArea").value.trim(),
      state: $("propertyState").value.trim(),
      district: $("propertyDistrict").value.trim(),
      city: $("propertyCity").value.trim(),
      mobile: $("propertyMobile").value.trim(),
      imageUrl: $("propertyImage").value.trim(),
      description: $("propertyDescription").value.trim()
    };

    if (
      !data.title ||
      !data.type ||
      !data.purpose ||
      !data.price ||
      data.price < 0 ||
      !data.area ||
      !data.state ||
      !data.district ||
      !data.city ||
      !data.mobile
    ) {
      throw new Error(
        "Please complete all required property details and enter a price."
      );
    }

    if (!validMobile(data.mobile)) {
      throw new Error("Enter a valid 10-digit contact number.");
    }

    if (data.imageUrl && !safeImageUrl(data.imageUrl)) {
      throw new Error(
        "Photo URL must start with http:// or https://."
      );
    }

    if (editingPropertyId) {
      const old = propertiesCache.find(
        x => x.id === editingPropertyId
      );

      if (!old || old.ownerId !== user.uid) {
        throw new Error("You can edit only your own property.");
      }

      await updateDoc(
        doc(db, "properties", editingPropertyId),
        data
      );

      say("Property updated successfully!");

    } else {
      await addDoc(collection(db, "properties"), {
        ...data,
        ownerId: user.uid,
        isPremium: false,
        createdAt: serverTimestamp()
      });

      say("Property published successfully!");
    }

    resetPropertyForm();
    await loadProperties();

  } catch (e) {
    say(e.message);
  }
};

$("cancelPropertyEditBtn").onclick = resetPropertyForm;

[
  "propertySearch",
  "filterPropertyType",
  "filterPropertyPurpose",
  "filterPropertyCity"
].forEach(id => {
  $(id).addEventListener(
    id === "propertySearch" || id === "filterPropertyCity"
      ? "input"
      : "change",
    renderProperties
  );
});

$("clearPropertyFilters").onclick = () => {
  $("propertySearch").value = "";
  $("filterPropertyType").value = "";
  $("filterPropertyPurpose").value = "";
  $("filterPropertyCity").value = "";

  renderProperties();
};

function resetPropertyForm() {
  editingPropertyId = null;

  [
    "propertyTitle",
    "propertyPrice",
    "propertyArea",
    "propertyState",
    "propertyDistrict",
    "propertyCity",
    "propertyMobile",
    "propertyImage",
    "propertyDescription"
  ].forEach(id => {
    $(id).value = "";
  });

  $("propertyType").value = "";
  $("propertyPurpose").value = "";

  $("propertyFormTitle").textContent = "Add Your Property";
  $("savePropertyBtn").textContent = "Publish Property";
  $("cancelPropertyEditBtn").hidden = true;
}

async function loadProperties() {
  const list = $("propertyList");
  list.textContent = "Loading properties...";

  try {
    const snap = await getDocs(collection(db, "properties"));

    propertiesCache = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    propertiesCache.sort((a, b) => {
      const ap = a.isPremium === true ? 1 : 0;
      const bp = b.isPremium === true ? 1 : 0;

      if (ap !== bp) return bp - ap;

      return (
        (b.createdAt?.seconds || 0) -
        (a.createdAt?.seconds || 0)
      );
    });

    renderProperties();

  } catch (e) {
    list.textContent = "Error loading properties: " + e.message;
  }
}

function renderProperties() {
  const list = $("propertyList");
  list.replaceChildren();

  const q = $("propertySearch").value.trim().toLowerCase();
  const type = $("filterPropertyType").value;
  const purpose = $("filterPropertyPurpose").value;
  const city = $("filterPropertyCity").value.trim().toLowerCase();

  const rows = propertiesCache.filter(p => {
    const text = [
      p.title,
      p.city,
      p.district,
      p.state,
      p.description,
      p.area
    ].join(" ").toLowerCase();

    return (
      (!q || text.includes(q)) &&
      (!type || p.type === type) &&
      (!purpose || p.purpose === purpose) &&
      (!city || String(p.city || "").toLowerCase().includes(city))
    );
  });

  $("propertyCount").textContent =
    `${rows.length} listing(s)`;

  if (!rows.length) {
    list.append(
      safeText(
        "p",
        "No properties found. Be the first to publish a listing."
      )
    );
    return;
  }

  rows.forEach(p => {
    const card = document.createElement("article");
    card.className = "property-card";

    const imgUrl = safeImageUrl(p.imageUrl);

    if (imgUrl) {
      const img = document.createElement("img");

      img.src = imgUrl;
      img.alt = p.title || "Property photo";
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.onerror = () => img.remove();

      card.append(img);
    }

    if (p.isPremium === true) {
      card.append(
        safeText("span", "⭐ Featured", "pill")
      );
    }

    card.append(
      safeText("span", p.purpose || "", "pill"),
      safeText("span", p.type || "", "pill"),
      safeText("h3", p.title || "Property"),
      safeText(
        "div",
        "₹ " + Number(p.price || 0).toLocaleString("en-IN"),
        "price"
      ),
      safeText("p", "📐 " + (p.area || "")),
      safeText(
        "p",
        "📍 " +
        [p.city, p.district, p.state].filter(Boolean).join(", ")
      )
    );

    if (p.description) {
      card.append(safeText("p", p.description));
    }

    card.append(
      contactActions(p.mobile),
      ownerActions(p.id, p.ownerId, "property")
    );

    list.append(card);
  });
}

function startPropertyEdit(id) {
  const p = propertiesCache.find(x => x.id === id);

  if (!p || p.ownerId !== auth.currentUser?.uid) {
    return;
  }

  editingPropertyId = id;

  $("propertyTitle").value = p.title || "";
  $("propertyType").value = p.type || "";
  $("propertyPurpose").value = p.purpose || "";
  $("propertyPrice").value = p.price || "";
  $("propertyArea").value = p.area || "";
  $("propertyState").value = p.state || "";
  $("propertyDistrict").value = p.district || "";
  $("propertyCity").value = p.city || "";
  $("propertyMobile").value = p.mobile || "";
  $("propertyImage").value = p.imageUrl || "";
  $("propertyDescription").value = p.description || "";

  $("propertyFormTitle").textContent = "Edit Your Property";
  $("savePropertyBtn").textContent = "Update Property";
  $("cancelPropertyEditBtn").hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

async function removeProperty(id) {
  const p = propertiesCache.find(x => x.id === id);

  if (!p || p.ownerId !== auth.currentUser?.uid) {
    return;
  }

  if (!confirm("Delete this property listing?")) {
    return;
  }

  try {
    await deleteDoc(doc(db, "properties", id));

    say("Property deleted.");

    await loadProperties();

  } catch (e) {
    say(e.message);
  }
  }
