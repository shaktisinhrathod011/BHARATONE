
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
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where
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
const listingsRef = collection(db, "listings");

let user = null;
let activeCategory = "";
let editingId = null;
let listings = [];

const categories = [
  ["Property Marketplace", "🏠", "Buy, sell and rent property"],
  ["Jobs & Careers", "💼", "Find jobs and hire talent"],
  ["Vehicles", "🚗", "Cars, bikes and commercial vehicles"],
  ["Local Services", "🛠️", "Find local professionals"],
  ["Business Directory", "🏢", "Discover businesses"],
  ["Shopping", "🛍️", "Products and shopping"],
  ["Agriculture", "🌾", "Farm produce and services"],
  ["Transport", "🚚", "Transport and logistics"],
  ["Education", "🎓", "Courses, tutors and institutes"],
  ["Travel & Hotels", "✈️", "Trips, stays and travel"],
  ["Food & Catering", "🍽️", "Food and catering"],
  ["Events & Wedding", "💍", "Events and wedding services"],
  ["Health Directory", "🏥", "Clinics and health directory"],
  ["Rentals", "🏘️", "Rent equipment and other items"],
  ["Digital Services", "💻", "Online and IT services"]
];

function message(id, text, error = false) {
  $(id).textContent = text || "";
  $(id).style.color = error ? "#a33b31" : "#087443";
}

function showSection(id) {
  [
    "authSection",
    "profileSection",
    "dashboardSection",
    "listingSection"
  ].forEach(section => {
    $(section).hidden = section !== id;
  });
}

function validMobile(value) {
  return /^[0-9]{10}$/.test(value);
}

function createElement(tag, text = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

/* LOGIN / SIGNUP TABS */

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    const signup = button.dataset.tab === "signup";

    $("loginForm").hidden = signup;
    $("signupForm").hidden = !signup;

    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    message("authMessage", "");
  });
});

/* LOGIN */

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    await signInWithEmailAndPassword(
      auth,
      $("loginEmail").value.trim(),
      $("loginPassword").value
    );
  } catch (error) {
    message("authMessage", error.message, true);
  }
});

/* SIGNUP */

$("signupForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    const name = $("signupName").value.trim();
    const email = $("signupEmail").value.trim();

    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      $("signupPassword").value
    );

    await updateProfile(result.user, {
      displayName: name
    });

    await setDoc(doc(db, "users", result.user.uid), {
      name,
      email,
      profileCompleted: false,
      createdAt: serverTimestamp()
    });

  } catch (error) {
    message("authMessage", error.message, true);
  }
});

/* PROFILE */

$("profileForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    const mobile = $("profileMobile").value.trim();

    if (!validMobile(mobile)) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    const profile = {
      name: $("profileName").value.trim(),
      mobile,
      state: $("profileState").value.trim(),
      district: $("profileDistrict").value.trim(),
      city: $("profileCity").value.trim(),
      userType: $("profileType").value,
      profileCompleted: true,
      email: user.email
    };

    await setDoc(
      doc(db, "users", user.uid),
      {
        ...profile,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );

    await updateProfile(user, {
      displayName: profile.name
    });

    dashboard(profile.name);

  } catch (error) {
    message("profileMessage", error.message, true);
  }
});

/* LOGOUT */

$("logoutBtn").addEventListener("click", () => {
  signOut(auth);
});

/* DASHBOARD */

function dashboard(name) {
  $("welcomeTitle").textContent =
    "Welcome, " + (name || "to BHARATONE");

  $("userBadge").textContent = name || user.email;
  $("userBadge").hidden = false;
  $("logoutBtn").hidden = false;

  showSection("dashboardSection");
}

/* CATEGORY DISPLAY */

function displayCategories() {
  const grid = $("categoryGrid");

  categories.forEach(([name, icon, description]) => {
    const button = createElement("button", "", "cat");
    const emoji = createElement("span", icon, "ico");
    const details = document.createElement("span");

    details.append(
      createElement("strong", name),
      createElement("small", description)
    );

    button.append(emoji, details);

    button.addEventListener("click", () => {
      openCategory(name);
    });

    grid.append(button);
  });
}

displayCategories();

/* AUTHENTICATION STATE */

onAuthStateChanged(auth, async currentUser => {
  user = currentUser;

  if (!currentUser) {
    $("userBadge").hidden = true;
    $("logoutBtn").hidden = true;
    showSection("authSection");
    return;
  }

  try {
    const profileSnapshot = await getDoc(
      doc(db, "users", currentUser.uid)
    );

    if (
      profileSnapshot.exists() &&
      profileSnapshot.data().profileCompleted
    ) {
      dashboard(
        profileSnapshot.data().name ||
        currentUser.displayName ||
        currentUser.email
      );
    } else {
      $("profileName").value =
        currentUser.displayName || "";
      showSection("profileSection");
    }

  } catch (error) {
    showSection("profileSection");
    message("profileMessage", error.message, true);
  }
});

/* OPEN CATEGORY */

function openCategory(category) {
  activeCategory = category;
  editingId = null;

  $("activeCategoryTitle").textContent = category;

  const selected = categories.find(item => item[0] === category);

  $("activeCategoryDesc").textContent =
    selected ? selected[2] : "";

  $("searchInput").value = "";
  $("listingFormPanel").hidden = true;

  showSection("listingSection");
  loadListings();
}

$("backBtn").addEventListener("click", () => {
  showSection("dashboardSection");
});

$("newListingBtn").addEventListener("click", () => {
  openListingForm();
});

$("emptyAddBtn").addEventListener("click", () => {
  openListingForm();
});

$("closeFormBtn").addEventListener("click", closeListingForm);
$("cancelFormBtn").addEventListener("click", closeListingForm);

$("searchInput").addEventListener("input", renderListings);
$("cityFilter").addEventListener("change", renderListings);
$("sortFilter").addEventListener("change", renderListings);

/* ADD / EDIT FORM */

function openListingForm(item = null) {
  editingId = item ? item.id : null;

  $("formTitle").textContent =
    editingId ? "Edit Listing" : "Add a Listing";

  $("saveListingBtn").textContent =
    editingId ? "Save Changes" : "Publish Listing";

  $("itemTitle").value = item?.title || "";
  $("itemType").value = item?.type || "For Sale";
  $("itemPrice").value = item?.price ?? "";
  $("itemState").value = item?.state || "";
  $("itemCity").value = item?.city || "";
  $("itemMobile").value = item?.mobile || "";
  $("itemImage").value = item?.imageUrl || "";
  $("itemDescription").value = item?.description || "";

  $("listingFormPanel").hidden = false;
  message("formMessage", "");

  $("listingFormPanel").scrollIntoView({
    behavior: "smooth"
  });
}

function closeListingForm() {
  editingId = null;
  $("listingForm").reset();
  $("listingFormPanel").hidden = true;
  message("formMessage", "");
}

/* SAVE LISTING */

$("listingForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    const mobile = $("itemMobile").value.trim();
    const imageInput = $("itemImage").value.trim();

    if (!validMobile(mobile)) {
      throw new Error("Enter a valid 10-digit contact number.");
    }

    let imageUrl = "";

    if (imageInput) {
      const url = new URL(imageInput);

      if (!["https:", "http:"].includes(url.protocol)) {
        throw new Error("Image URL must start with http or https.");
      }

      imageUrl = url.href;
    }

    const data = {
      category: activeCategory,
      title: $("itemTitle").value.trim(),
      type: $("itemType").value,
      price: $("itemPrice").value === ""
        ? null
        : Number($("itemPrice").value),
      state: $("itemState").value.trim(),
      city: $("itemCity").value.trim(),
      mobile,
      imageUrl,
      description: $("itemDescription").value.trim(),
      ownerId: user.uid,
      ownerName: user.displayName || user.email,
      updatedAt: serverTimestamp()
    };

    if (!data.title || !data.state || !data.city) {
      throw new Error("Please enter title, state and city.");
    }

    if (editingId) {
      const oldItem = listings.find(
        item => item.id === editingId
      );

      if (!oldItem || oldItem.ownerId !== user.uid) {
        throw new Error("You can edit only your own listing.");
      }

      await updateDoc(
        doc(db, "listings", editingId),
        data
      );

    } else {
      await addDoc(listingsRef, {
        ...data,
        createdAt: serverTimestamp()
      });
    }

    closeListingForm();
    await loadListings();

  } catch (error) {
    message("formMessage", error.message, true);
  }
});

/* LOAD LISTINGS */

async function loadListings() {
  $("resultsCount").textContent = "Loading...";

  try {
    const snapshot = await getDocs(
      query(
        listingsRef,
        where("category", "==", activeCategory)
      )
    );

    listings = snapshot.docs.map(document => ({
      id: document.id,
      ...document.data()
    }));

    const cities = [
      ...new Set(
        listings
          .map(item => item.city)
          .filter(Boolean)
      )
    ].sort();

    const citySelect = $("cityFilter");
    const oldCity = citySelect.value;

    citySelect.replaceChildren(
      new Option("All Cities", "")
    );

    cities.forEach(city => {
      citySelect.add(new Option(city, city));
    });

    citySelect.value = cities.includes(oldCity)
      ? oldCity
      : "";

    renderListings();

  } catch (error) {
    $("resultsCount").textContent = "Could not load listings";

    message(
      "globalMessage",
      "Firestore error: " + error.message,
      true
    );
  }
}

/* SEARCH / FILTER / SORT */

function renderListings() {
  const grid = $("listingGrid");
  grid.replaceChildren();

  const search = $("searchInput").value
    .trim()
    .toLowerCase();

  const city = $("cityFilter").value;

  let filtered = listings.filter(item => {
    const matchesCity = !city || item.city === city;

    const matchesSearch = [
      item.title,
      item.description,
      item.city,
      item.state,
      item.type
    ].some(value =>
      String(value || "")
        .toLowerCase()
        .includes(search)
    );

    return matchesCity && matchesSearch;
  });

  filtered.sort((a, b) => {
    const first = a.createdAt?.seconds || 0;
    const second = b.createdAt?.seconds || 0;

    return $("sortFilter").value === "oldest"
      ? first - second
      : second - first;
  });

  $("resultsCount").textContent =
    filtered.length +
    " listing" +
    (filtered.length === 1 ? "" : "s");

  $("emptyState").hidden = filtered.length > 0;

  filtered.forEach(item => {
    grid.append(createListingCard(item));
  });
}

/* LISTING CARD */

function createListingCard(item) {
  const card = createElement("article", "", "card");

  if (item.imageUrl) {
    const image = document.createElement("img");

    image.src = item.imageUrl;
    image.alt = item.title;
    image.loading = "lazy";

    image.onerror = () => image.remove();

    card.append(image);
  }

  const body = createElement("div", "", "cardbody");

  body.append(
    createElement("span", item.type || "Listing", "pill"),
    createElement("h3", item.title),
    createElement(
      "div",
      [item.city, item.state].filter(Boolean).join(", "),
      "location"
    )
  );

  if (item.price !== null && item.price !== undefined) {
    body.append(
      createElement(
        "div",
        "₹" + Number(item.price).toLocaleString("en-IN"),
        "price"
      )
    );
  }

  if (item.description) {
    body.append(
      createElement("p", item.description)
    );
  }

  const actions = createElement("div", "", "actions");

  const number = String(item.mobile || "").replace(/\D/g, "");

  if (number.length === 10) {
    const call = createElement("a", "Call", "call");
    call.href = "tel:" + number;

    const whatsapp = createElement("a", "WhatsApp", "wa");
    whatsapp.href = "https://wa.me/91" + number;
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener";

    actions.append(call, whatsapp);
  }

  if (user && item.ownerId === user.uid) {
    const edit = createElement("button", "Edit", "edit");

    edit.addEventListener("click", () => {
      openListingForm(item);
    });

    const remove = createElement("button", "Delete", "del");

    remove.addEventListener("click", () => {
      deleteListing(item);
    });

    actions.append(edit, remove);
  }

  body.append(actions);
  card.append(body);

  return card;
}

/* DELETE LISTING */

async function deleteListing(item) {
  if (!confirm("Delete this listing permanently?")) {
    return;
  }

  try {
    if (item.ownerId !== user.uid) {
      throw new Error("You can delete only your own listing.");
    }

    await deleteDoc(
      doc(db, "listings", item.id)
    );

    await loadListings();

  } catch (error) {
    message("globalMessage", error.message, true);
  }
}
