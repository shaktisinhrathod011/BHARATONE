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

const $ = id => document.getElementById(id);
const message = $("message");

let currentUser = null;
let editingBusinessId = null;
let allBusinesses = [];

function showMessage(text) {
  message.textContent = text;
}

function showSection(section) {
  $("authSection").hidden = section !== "auth";
  $("profileSection").hidden = section !== "profile";
  $("dashboardSection").hidden = section !== "dashboard";
  $("businessSection").hidden = section !== "business";
}

function validMobile(number) {
  return /^[0-9]{10}$/.test(number);
}

// SIGN UP
$("signupBtn").onclick = async () => {
  try {
    const name = $("name").value.trim();
    const email = $("email").value.trim();
    const password = $("password").value;

    if (!name || !email || password.length < 6) {
      throw new Error("Enter name, valid email and password (6+ characters).");
    }

    const result = await createUserWithEmailAndPassword(auth, email, password);

    await updateProfile(result.user, { displayName: name });

    await setDoc(doc(db, "users", result.user.uid), {
      name,
      email,
      createdAt: serverTimestamp()
    });

    showMessage("Account created successfully!");
  } catch (error) {
    showMessage(error.message);
  }
};

// LOGIN
$("loginBtn").onclick = async () => {
  try {
    const email = $("loginEmail").value.trim();
    const password = $("loginPassword").value;

    if (!email || !password) {
      throw new Error("Enter email and password.");
    }

    await signInWithEmailAndPassword(auth, email, password);
    showMessage("Login successful!");
  } catch (error) {
    showMessage(error.message);
  }
};

// SAVE PROFILE
$("saveProfileBtn").onclick = async () => {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("Please login again.");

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

    await setDoc(doc(db, "users", user.uid), {
      name,
      email: user.email,
      mobile,
      state,
      district,
      city,
      userType,
      profileCompleted: true,
      updatedAt: serverTimestamp()
    }, { merge: true });

    await updateProfile(user, { displayName: name });

    $("welcomeName").textContent = "Welcome, " + name;
    showSection("dashboard");
    showMessage("Profile saved successfully!");
  } catch (error) {
    showMessage(error.message);
  }
};

// LOGOUT
$("logoutBtn").onclick = async () => {
  try {
    await signOut(auth);
    showMessage("Logged out successfully.");
  } catch (error) {
    showMessage(error.message);
  }
};

// LOGIN STATE
onAuthStateChanged(auth, async user => {
  currentUser = user;

  if (!user) {
    showSection("auth");
    return;
  }

  try {
    const snap = await getDoc(doc(db, "users", user.uid));

    if (snap.exists() && snap.data().profileCompleted === true) {
      $("welcomeName").textContent =
        "Welcome, " + (snap.data().name || user.email);
      showSection("dashboard");
    } else {
      $("profileName").value = user.displayName || "";
      showSection("profile");
    }
  } catch (error) {
    showMessage(error.message);
    showSection("profile");
  }
});

// CATEGORY BUTTONS
document.querySelectorAll(".category").forEach(button => {
  button.onclick = async () => {
    if (button.dataset.category === "Business Directory") {
      showSection("business");
      await loadBusinesses();
    } else {
      $("categoryMessage").textContent =
        button.dataset.category + " section will be available soon!";
    }
  };
});

// BACK TO DASHBOARD
$("backDashboardBtn").onclick = () => {
  showSection("dashboard");
};

// BUSINESS FORM RESET
function resetBusinessForm() {
  editingBusinessId = null;
  $("businessName").value = "";
  $("businessCategory").value = "";
  $("businessCity").value = "";
  $("businessMobile").value = "";
  $("businessDescription").value = "";
  $("businessFormTitle").textContent = "Add Your Business";
  $("addBusinessBtn").textContent = "Add Business";
  $("cancelEditBtn").hidden = true;
}

$("cancelEditBtn").onclick = resetBusinessForm;

// ADD OR UPDATE BUSINESS
$("addBusinessBtn").onclick = async () => {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("Please login first.");

    const name = $("businessName").value.trim();
    const category = $("businessCategory").value.trim();
    const city = $("businessCity").value.trim();
    const mobile = $("businessMobile").value.trim();
    const description = $("businessDescription").value.trim();

    if (!name || !category || !city || !mobile) {
      throw new Error("Please fill all required fields.");
    }

    if (!validMobile(mobile)) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    const businessData = {
      name,
      category,
      city,
      mobile,
      description,
      updatedAt: serverTimestamp()
    };

    if (editingBusinessId) {
      await updateDoc(
        doc(db, "businesses", editingBusinessId),
        businessData
      );
      showMessage("Business updated successfully!");
    } else {
      await addDoc(collection(db, "businesses"), {
        ...businessData,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        isPremium: false
      });
      showMessage("Business added successfully!");
    }

    resetBusinessForm();
    await loadBusinesses();

  } catch (error) {
    showMessage(error.message);
  }
};

// SEARCH AND CATEGORY FILTER
$("businessSearch").oninput = renderBusinesses;
$("categoryFilter").onchange = renderBusinesses;

// LOAD BUSINESSES
async function loadBusinesses() {
  $("businessList").textContent = "Loading businesses...";

  try {
    const snapshot = await getDocs(collection(db, "businesses"));

    allBusinesses = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    updateCategoryOptions();
    renderBusinesses();

  } catch (error) {
    $("businessList").textContent =
      "Error loading businesses: " + error.message;
  }
}

// CATEGORY FILTER OPTIONS
function updateCategoryOptions() {
  const select = $("categoryFilter");
  const previous = select.value;

  const categories = [...new Set(
    allBusinesses
      .map(b => b.category)
      .filter(Boolean)
  )].sort();

  select.innerHTML = '<option value="">All Categories</option>';

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    select.appendChild(option);
  });

  if (categories.includes(previous)) {
    select.value = previous;
  }
}

// RENDER BUSINESS CARDS
function renderBusinesses() {
  const list = $("businessList");
  const search = $("businessSearch").value.trim().toLowerCase();
  const category = $("categoryFilter").value;

  const filtered = allBusinesses.filter(b => {
    const matchesSearch =
      (b.name || "").toLowerCase().includes(search) ||
      (b.city || "").toLowerCase().includes(search);

    const matchesCategory =
      !category || b.category === category;

    return matchesSearch && matchesCategory;
  });

  list.innerHTML = "";
  $("businessCount").textContent =
    filtered.length + " business(es) found";

  if (filtered.length === 0) {
    list.textContent = "No matching businesses found.";
    return;
  }

  // Premium listings first
  filtered.sort((a, b) =>
    Number(Boolean(b.isPremium)) - Number(Boolean(a.isPremium))
  );

  filtered.forEach(b => {
    const card = document.createElement("div");
    card.className = "business-card";

    if (b.isPremium === true) {
      const premium = document.createElement("span");
      premium.className = "premium-label";
      premium.textContent = "★ PREMIUM BUSINESS";
      card.appendChild(premium);
    }

    const title = document.createElement("h3");
    title.textContent = b.name || "Business";
    card.appendChild(title);

    const details = document.createElement("p");
    details.textContent = (b.category || "") + " • " + (b.city || "");
    card.appendChild(details);

    const description = document.createElement("p");
    description.textContent = b.description || "";
    card.appendChild(description);

    const actions = document.createElement("div");
    actions.className = "business-actions";

    const call = document.createElement("a");
    call.textContent = "📞 Call Now";
    call.href = "tel:" + (b.mobile || "");
    actions.appendChild(call);

    const whatsapp = document.createElement("a");
    whatsapp.textContent = "WhatsApp";
    whatsapp.className = "whatsapp";
    whatsapp.href =
      "https://wa.me/91" + (b.mobile || "").replace(/\D/g, "");
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener";
    actions.appendChild(whatsapp);

    if (currentUser && b.ownerId === currentUser.uid) {
      const edit = document.createElement("button");
      edit.textContent = "✏️ Edit";
      edit.className = "edit";
      edit.onclick = () => editBusiness(b);
      actions.appendChild(edit);

      const remove = document.createElement("button");
      remove.textContent = "🗑️ Delete";
      remove.className = "delete";
      remove.onclick = () => deleteBusiness(b.id);
      actions.appendChild(remove);
    }

    card.appendChild(actions);
    list.appendChild(card);
  });
}

// EDIT BUSINESS
function editBusiness(b) {
  if (!currentUser || b.ownerId !== currentUser.uid) {
    showMessage("You can only edit your own business.");
    return;
  }

  editingBusinessId = b.id;

  $("businessName").value = b.name || "";
  $("businessCategory").value = b.category || "";
  $("businessCity").value = b.city || "";
  $("businessMobile").value = b.mobile || "";
  $("businessDescription").value = b.description || "";

  $("businessFormTitle").textContent = "Edit Your Business";
  $("addBusinessBtn").textContent = "Update Business";
  $("cancelEditBtn").hidden = false;

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// DELETE BUSINESS
async function deleteBusiness(id) {
  const business = allBusinesses.find(b => b.id === id);

  if (!business || !currentUser ||
      business.ownerId !== currentUser.uid) {
    showMessage("You can only delete your own business.");
    return;
  }

  if (!confirm("Are you sure you want to delete this business?")) {
    return;
  }

  try {
    await deleteDoc(doc(db, "businesses", id));
    showMessage("Business deleted successfully!");
    await loadBusinesses();
  } catch (error) {
    showMessage(error.message);
  }
  }
