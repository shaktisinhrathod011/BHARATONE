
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
  setDoc,
  getDoc,
  serverTimestamp,
  addDoc,
  collection,
  getDocs,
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

function showSection(section) {
  $("authSection").hidden = section !== "auth";
  $("profileSection").hidden = section !== "profile";
  $("dashboardSection").hidden = section !== "dashboard";
}

$("signupBtn").onclick = async () => {
  try {
    const name = $("name").value.trim();
    const email = $("email").value.trim();
    const password = $("password").value;

    if (!name || !email || password.length < 6) {
      throw new Error("Enter name, valid email and password (6+ characters).");
    }

    const result = await createUserWithEmailAndPassword(
      auth, email, password
    );

    await updateProfile(result.user, { displayName: name });

    await setDoc(doc(db, "users", result.user.uid), {
      name,
      email,
      createdAt: serverTimestamp()
    });

    message.textContent = "Account created successfully!";
  } catch (error) {
    message.textContent = error.message;
  }
};

$("loginBtn").onclick = async () => {
  try {
    const email = $("loginEmail").value.trim();
    const password = $("loginPassword").value;

    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    message.textContent = error.message;
  }
};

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

    if (!/^[0-9]{10}$/.test(mobile)) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    await setDoc(doc(db, "users", user.uid), {
      name, email: user.email, mobile,
      state, district, city, userType,
      profileCompleted: true,
      updatedAt: serverTimestamp()
    }, { merge: true });

    await updateProfile(user, { displayName: name });

    $("welcomeName").textContent = "Welcome, " + name;
    showSection("dashboard");
    message.textContent = "Profile saved successfully!";
  } catch (error) {
    message.textContent = error.message;
  }
};

$("logoutBtn").onclick = async () => {
  try {
    await signOut(auth);
    message.textContent = "Logged out successfully.";
  } catch (error) {
    message.textContent = error.message;
  }
};

onAuthStateChanged(auth, async user => {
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
    message.textContent = error.message;
    showSection("profile");
  }
});

document.querySelectorAll(".category").forEach(button => {
  button.onclick = () => {
    $("categoryMessage").textContent =
      button.dataset.category + " section will be available soon!";
  };
});
const businessSection = $("businessSection");

document.querySelectorAll(".category").forEach(button => {
  button.onclick = async () => {
    if (button.dataset.category === "Business Directory") {
      $("dashboardSection").hidden = true;
      businessSection.hidden = false;
      await loadBusinesses();
    } else {
      $("categoryMessage").textContent =
        button.dataset.category + " section will be available soon!";
    }
  };
});

$("backDashboardBtn").onclick = () => {
  businessSection.hidden = true;
  $("dashboardSection").hidden = false;
};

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

    if (!/^[0-9]{10}$/.test(mobile)) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    await addDoc(collection(db, "businesses"), {
      name,
      category,
      city,
      mobile,
      description,
      ownerId: user.uid,
      createdAt: serverTimestamp()
    });

    $("businessName").value = "";
    $("businessCategory").value = "";
    $("businessCity").value = "";
    $("businessMobile").value = "";
    $("businessDescription").value = "";

    alert("Business added successfully!");
    await loadBusinesses();

  } catch (error) {
    alert(error.message);
  }
};

async function loadBusinesses() {
  const list = $("businessList");
  list.innerHTML = "<p>Loading businesses...</p>";

  try {
    const snapshot = await getDocs(collection(db, "businesses"));

    list.innerHTML = "";

    if (snapshot.empty) {
      list.innerHTML = "<p>No businesses added yet.</p>";
      return;
    }

    snapshot.forEach(item => {
      const b = item.data();
      const card = document.createElement("div");
      card.className = "business-card";

      const title = document.createElement("h3");
      title.textContent = b.name || "";

      const details = document.createElement("p");
      details.textContent =
        (b.category || "") + " • " + (b.city || "");

      const phone = document.createElement("p");
      phone.textContent = "Contact: " + (b.mobile || "");

      const description = document.createElement("p");
      description.textContent = b.description || "";

      card.append(title, details, phone, description);
      list.appendChild(card);
    });

  } catch (error) {
    list.textContent = "Error loading businesses: " + error.message;
  }
}
