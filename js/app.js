const TELEFONO_WHATSAPP = "51917350936";
const COSTO_DELIVERY = 15.00;
const MONTO_DELIVERY_GRATIS = 250.00;

// ===== Configuración de Firebase (ayrem-maison) =====
const firebaseConfig = {
  apiKey: "AIzaSyDGtE7ZGJkObfu4_DW_pfRfg8KR4sAqKFY",
  authDomain: "ayrem-maison.firebaseapp.com",
  projectId: "ayrem-maison",
  storageBucket: "ayrem-maison.firebasestorage.app",
  messagingSenderId: "972633520275",
  appId: "1:972633520275:web:7f1663891082dc94b5b566"
};

let auth = null;
let db = null;
if (typeof firebase !== "undefined") {
  firebase.initializeApp(firebaseConfig);
  auth = firebase.auth();
  db = firebase.firestore();
}

let carrito = [];
let metodoSeleccionado = null;
let datosUltimaSolicitud = null;
let comprobanteValidoIA = false;

// Estado de tallas, cantidades y favoritos
let tallasSeleccionadas = {};
let cantidadesSeleccionadas = {};
let favoritos = JSON.parse(localStorage.getItem("ayrem_favs") || "[]");

// Estado del selector de mapa interno
let mapInstance = null;
let mapMarker = null;
let mapTargetInputId = null;
let selectedCoords = null;

// Estado de verificación de login (OTP)
let pendingLoginUser = null;
let generatedOTP = null;

// Datos de los medios de pago
const METODOS_PAGO = {
  tarjeta: {
    esTarjeta: true,
    nombre: "Tarjeta de crédito o débito",
    desc: "Ingresa los datos de tu tarjeta para simular el pago automático.",
    campos: []
  },
  bcp: {
    nombre: "BCP",
    logo: "assets/img/pagos/logo bcp.png",
    desc: "Realiza una transferencia directa a nuestra cuenta BCP.",
    campos: [
      { label: "Número de cuenta BCP Soles", valor: "19134235299008" },
      { label: "Código de cuenta interbancario (CCI)", valor: "00219113423529900854" }
    ]
  },
  interbancaria: {
    nombre: "Otras transferencias interbancarias",
    logo: "assets/img/pagos/icono banco transferencia.png",
    desc: "Transfiere desde Interbank, BBVA, Scotiabank, BanBif u otro banco usando el CCI.",
    campos: [
      { label: "Código de cuenta interbancario (CCI)", valor: "00219113423529900854" }
    ]
  },
  yape: {
    nombre: "Yape",
    logo: "assets/img/pagos/logo yape.png",
    desc: "Realiza tu pago rápido mediante Yape.",
    campos: [
      { label: "Número Yape", valor: "917350936" }
    ]
  },
  plin: {
    nombre: "Plin",
    logo: "assets/img/pagos/logo plin.png",
    desc: "Realiza tu pago rápido mediante Plin.",
    campos: [
      { label: "Número Plin", valor: "917350936" }
    ]
  },
  sip: {
    nombre: "SIP",
    logo: "assets/img/pagos/logo sip.png",
    desc: "Realiza tu pago rápido mediante SIP.",
    campos: [
      { label: "Número SIP", valor: "917350936" }
    ]
  }
};

// Elementos del DOM
const grid = document.getElementById("product-grid");
const cartDrawer = document.getElementById("cart-drawer");
const cartItems = document.getElementById("cart-items");
const cartCount = document.getElementById("cart-count");
const drawerCartCount = document.getElementById("drawer-cart-count");
const cartSubtotal = document.getElementById("cart-subtotal");
const cartTotal = document.getElementById("cart-total");

const fullCartModal = document.getElementById("full-cart-modal");
const fcPanelCart = document.getElementById("fc-panel-cart");
const fcPanelFavs = document.getElementById("fc-panel-favs");
const tabFullCart = document.getElementById("tab-full-cart");
const tabFullFavs = document.getElementById("tab-full-favs");

const checkoutModal = document.getElementById("checkout-modal");
const step1 = document.getElementById("checkout-step-1");
const step2 = document.getElementById("checkout-step-2");
const step3 = document.getElementById("checkout-step-3");

const ind1 = document.getElementById("step-indicator-1");
const ind2 = document.getElementById("step-indicator-2");
const ind3 = document.getElementById("step-indicator-3");
const line1 = document.getElementById("step-line-1");
const line2 = document.getElementById("step-line-2");

const transferInstructionsBox = document.getElementById("transfer-instructions-box");
const transferPaymentFields = document.getElementById("transfer-payment-fields");
const cardPaymentFields = document.getElementById("card-payment-fields");
const paymentInfoAlert = document.getElementById("payment-info-alert");
const operationNumberInput = document.getElementById("operation-number");
const receiptFileInput = document.getElementById("receipt-file");
const cardNumberInput = document.getElementById("card-number");
const cardExpiryInput = document.getElementById("card-expiry");
const cardCvvInput = document.getElementById("card-cvv");

const deliveryCheckbox = document.getElementById("delivery-checkbox");
const deliveryNote = document.getElementById("delivery-note");
const deliveryFields = document.getElementById("delivery-fields");
const deliveryAddressInput = document.getElementById("delivery-address");
const deliveryMapsInput = document.getElementById("delivery-maps");

const aiStatusEl = document.getElementById("ai-validation-status");
const submitPaymentBtn = document.getElementById("submit-payment-btn");

const addressModal = document.getElementById("address-modal");
const mapPickerModal = document.getElementById("map-picker-modal");
const mapCoordsText = document.getElementById("map-coords-text");
const confirmMapBtn = document.getElementById("confirm-map-location");

const favsModal = document.getElementById("favs-modal");
const favsCountEl = document.getElementById("favs-count");
const ordersModal = document.getElementById("orders-modal");
const loginModal = document.getElementById("login-modal");
const loginStep1 = document.getElementById("login-step-1");
const loginForm = document.getElementById("login-form");
const verifyCodeForm = document.getElementById("verify-code-form");
const loginSubtitle = document.getElementById("login-subtitle");
const navAddressText = document.getElementById("nav-address-text");
const navUserText = document.getElementById("nav-user-text");
const logoutBtn = document.getElementById("logout-btn");

// Formateo automático de número de tarjeta y fecha MM/AA
cardNumberInput?.addEventListener("input", (e) => {
  let digits = e.target.value.replace(/\D/g, "").slice(0, 16);
  e.target.value = digits.replace(/(.{4})/g, "$1 ").trim();
});

cardExpiryInput?.addEventListener("input", (e) => {
  let digits = e.target.value.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) {
    e.target.value = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  } else {
    e.target.value = digits;
  }
});

cardCvvInput?.addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4);
});

// ===== Selector de Mapa Interactivo (Leaflet + Google Maps) =====
function colocarPinEnMapa(lat, lng) {
  selectedCoords = { lat, lng };
  if (mapMarker) {
    mapMarker.setLatLng([lat, lng]);
  } else {
    mapMarker = L.marker([lat, lng]).addTo(mapInstance);
  }
  if (mapCoordsText) {
    mapCoordsText.textContent = `Ubicación seleccionada: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
  if (confirmMapBtn) confirmMapBtn.disabled = false;
}

function abrirSelectorMapa(inputId) {
  mapTargetInputId = inputId;
  if (mapPickerModal) mapPickerModal.classList.add("open");

  if (selectedCoords) {
    if (mapCoordsText) {
      mapCoordsText.textContent = `Ubicación seleccionada: ${selectedCoords.lat.toFixed(5)}, ${selectedCoords.lng.toFixed(5)}`;
    }
    if (confirmMapBtn) confirmMapBtn.disabled = false;
  } else {
    if (mapCoordsText) {
      mapCoordsText.textContent = "Haz clic en el mapa para seleccionar tu ubicación.";
    }
    if (confirmMapBtn) confirmMapBtn.disabled = true;
  }

  setTimeout(() => {
    if (!mapInstance) {
      mapInstance = L.map("leaflet-map").setView([-12.0464, -77.0428], 12);
      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        attribution: "&copy; Google Maps",
        maxZoom: 20
      }).addTo(mapInstance);

      mapInstance.on("click", (e) => {
        colocarPinEnMapa(e.latlng.lat, e.latlng.lng);
      });
    } else {
      mapInstance.invalidateSize();
    }
  }, 150);
}

document.getElementById("btn-my-location")?.addEventListener("click", () => {
  if (!navigator.geolocation) {
    if (mapCoordsText) {
      mapCoordsText.textContent = "Tu navegador no permite geolocalización. Haz clic en el mapa.";
    }
    return;
  }
  if (mapCoordsText) mapCoordsText.textContent = "Obteniendo tu ubicación actual...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      mapInstance.setView([latitude, longitude], 16);
      colocarPinEnMapa(latitude, longitude);
    },
    () => {
      if (mapCoordsText) {
        mapCoordsText.textContent = "No se pudo obtener tu ubicación. Haz clic manualmente en el mapa.";
      }
    }
  );
});

document.getElementById("confirm-map-location")?.addEventListener("click", () => {
  if (!selectedCoords || !mapTargetInputId) return;
  const gmapsLink = `https://www.google.com/maps?q=${selectedCoords.lat.toFixed(6)},${selectedCoords.lng.toFixed(6)}`;
  const targetInput = document.getElementById(mapTargetInputId);
  if (targetInput) {
    targetInput.value = gmapsLink;
  }
  if (mapPickerModal) mapPickerModal.classList.remove("open");
});

document.getElementById("close-map-picker")?.addEventListener("click", () => {
  if (mapPickerModal) mapPickerModal.classList.remove("open");
});
document.getElementById("cancel-map-picker")?.addEventListener("click", () => {
  if (mapPickerModal) mapPickerModal.classList.remove("open");
});

// ===== Observador de Scroll Reveal =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
    } else {
      entry.target.classList.remove("is-visible");
    }
  });
}, {
  threshold: 0.12,
  rootMargin: "0px 0px -30px 0px"
});

function inicializarAnimacionesScroll() {
  const heroItems = [
    document.querySelector(".hero-eyebrow"),
    document.querySelector(".hero-title"),
    document.querySelector(".hero-divider"),
    document.querySelector(".hero-tagline"),
    document.querySelector(".hero .btn-primary")
  ];

  heroItems.forEach((el, idx) => {
    if (!el) return;
    el.classList.add("reveal", `reveal-delay-${idx + 1}`);
    revealObserver.observe(el);
  });

  const otrosElementos = document.querySelectorAll(
    ".section-title, .filters, footer .footer-logo, footer .footer-brand-sub, footer .footer-subtitle, footer .social-links"
  );
  otrosElementos.forEach(el => {
    el.classList.add("reveal");
    revealObserver.observe(el);
  });
}

// ===== Funciones de tarjeta: talla, cantidad y favoritos =====
function seleccionarTalla(id, talla, btnEl) {
  tallasSeleccionadas[id] = talla;
  const container = btnEl.closest(".size-row");
  if (container) {
    container.querySelectorAll(".size-btn").forEach(b => b.classList.remove("active"));
  }
  btnEl.classList.add("active");
}

function cambiarCantidadCard(id, delta) {
  const actual = cantidadesSeleccionadas[id] || 1;
  const nuevo = Math.max(1, actual + delta);
  cantidadesSeleccionadas[id] = nuevo;
  const valEl = document.getElementById(`qty-val-${id}`);
  if (valEl) valEl.textContent = nuevo;
}

function actualizarContadorFavoritos() {
  if (favsCountEl) favsCountEl.textContent = favoritos.length;
}

function construirHtmlFavoritos() {
  const prendasFav = favoritos
    .map(id => PRODUCTOS.find(p => p.id === id))
    .filter(Boolean);

  if (prendasFav.length === 0) {
    return `<p class="orders-empty">Aún no has guardado prendas en favoritos. Pulsa el corazón en tus prendas preferidas.</p>`;
  }

  return prendasFav.map(p => `
    <div class="fav-item-card">
      <img src="${p.imagen}" alt="${p.nombre}">
      <div class="fav-item-info">
        <strong>${p.nombre}</strong>
        <span>S/ ${p.precio.toFixed(2)}</span>
      </div>
      <div class="fav-item-actions">
        <button type="button" class="fav-add-btn" onclick="agregarDesdeFavoritos(${p.id})">Agregar</button>
        <button type="button" class="fav-remove-btn" onclick="quitarDeFavoritos(${p.id})" title="Quitar de favoritos">✕</button>
      </div>
    </div>
  `).join("");
}

function renderFavoritosModal() {
  const listEl = document.getElementById("favs-list");
  if (listEl) listEl.innerHTML = construirHtmlFavoritos();
  const fcListEl = document.getElementById("fc-favs-list");
  if (fcListEl) fcListEl.innerHTML = construirHtmlFavoritos();
}

function toggleFavorito(id, btnEl) {
  if (favoritos.includes(id)) {
    favoritos = favoritos.filter(f => f !== id);
    if (btnEl) {
      btnEl.classList.remove("active");
      btnEl.querySelector("svg")?.setAttribute("fill", "none");
    }
  } else {
    favoritos.push(id);
    if (btnEl) {
      btnEl.classList.add("active");
      btnEl.querySelector("svg")?.setAttribute("fill", "currentColor");
    }
  }
  localStorage.setItem("ayrem_favs", JSON.stringify(favoritos));
  actualizarContadorFavoritos();
  renderFavoritosModal();
  if (fullCartModal?.classList.contains("open")) {
    renderCarritoCompleto();
  }
}

function quitarDeFavoritos(id) {
  favoritos = favoritos.filter(f => f !== id);
  localStorage.setItem("ayrem_favs", JSON.stringify(favoritos));
  actualizarContadorFavoritos();
  renderFavoritosModal();
  const catActiva = document.querySelector(".filter-btn.active")?.dataset.categoria || "todos";
  renderProductos(catActiva);
  if (fullCartModal?.classList.contains("open")) {
    renderCarritoCompleto();
  }
}

function agregarDesdeFavoritos(id) {
  favsModal?.classList.remove("open");
  fullCartModal?.classList.remove("open");
  agregarAlCarrito(id);
}

document.getElementById("open-favs-modal")?.addEventListener("click", () => {
  renderFavoritosModal();
  if (favsModal) favsModal.classList.add("open");
});
document.getElementById("close-favs-modal")?.addEventListener("click", () => {
  if (favsModal) favsModal.classList.remove("open");
});

// Cargar datos guardados
function cargarDatosUsuario() {
  const savedAddr = localStorage.getItem("ayrem_address");
  const savedMaps = localStorage.getItem("ayrem_maps");
  if (savedAddr) {
    if (navAddressText) navAddressText.textContent = savedAddr;
    if (deliveryAddressInput) deliveryAddressInput.value = savedAddr;
    const savedAddrInput = document.getElementById("saved-address-input");
    if (savedAddrInput) savedAddrInput.value = savedAddr;
  }
  if (savedMaps) {
    if (deliveryMapsInput) deliveryMapsInput.value = savedMaps;
    const savedMapsInput = document.getElementById("saved-maps-input");
    if (savedMapsInput) savedMapsInput.value = savedMaps;
  }

  const savedUser = JSON.parse(localStorage.getItem("ayrem_user") || "null");
  if (savedUser && savedUser.nombre) {
    const primerNombre = savedUser.nombre.split(" ")[0];
    if (navUserText) navUserText.textContent = `Hola, ${primerNombre}`;
    const loginNameInput = document.getElementById("login-name");
    const loginEmailInput = document.getElementById("login-email");
    const customerNameInput = document.getElementById("customer-name");
    if (loginNameInput) loginNameInput.value = savedUser.nombre;
    if (loginEmailInput) loginEmailInput.value = savedUser.email || "";
    if (customerNameInput) customerNameInput.value = savedUser.nombre;
    if (logoutBtn) logoutBtn.classList.remove("hidden");
  } else {
    if (navUserText) navUserText.textContent = "Iniciar sesión";
    if (logoutBtn) logoutBtn.classList.add("hidden");
  }
}

document.getElementById("open-address-modal")?.addEventListener("click", () => {
  if (addressModal) addressModal.classList.add("open");
});
document.getElementById("close-address-modal")?.addEventListener("click", () => {
  if (addressModal) addressModal.classList.remove("open");
});
document.getElementById("cancel-address-modal")?.addEventListener("click", () => {
  if (addressModal) addressModal.classList.remove("open");
});

document.getElementById("address-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const addr = document.getElementById("saved-address-input")?.value.trim() || "";
  const maps = document.getElementById("saved-maps-input")?.value.trim() || "";
  localStorage.setItem("ayrem_address", addr);
  localStorage.setItem("ayrem_maps", maps);
  cargarDatosUsuario();
  if (addressModal) addressModal.classList.remove("open");

  // Si hay usuario logueado en Firebase, actualiza su dirección en Firestore
  const user = auth?.currentUser;
  if (db && user) {
    try {
      await db.collection("usuarios").doc(user.uid).set(
        { direccion: addr, mapsUrl: maps },
        { merge: true }
      );
    } catch (err) {
      console.warn("No se pudo actualizar dirección en Firestore:", err);
    }
  }
});

// ===== Mis Pedidos (Filtrado por usuario desde Firestore) =====
document.getElementById("open-orders-modal")?.addEventListener("click", async () => {
  const listEl = document.getElementById("orders-list");
  if (!listEl) return;

  const currentUser = auth?.currentUser || JSON.parse(localStorage.getItem("ayrem_user") || "null");

  if (!currentUser || !currentUser.email) {
    listEl.innerHTML = `<p class="orders-empty">Inicia sesión para ver el historial de tus pedidos.</p>`;
    if (ordersModal) ordersModal.classList.add("open");
    return;
  }

  listEl.innerHTML = `<p class="orders-empty">Cargando tus pedidos...</p>`;
  if (ordersModal) ordersModal.classList.add("open");

  let pedidos = [];

  // 1. Buscar en Firebase Firestore filtrando por el correo del usuario actual
  if (db) {
    try {
      const snapshot = await db
        .collection("pedidos")
        .where("email", "==", currentUser.email)
        .get();

      snapshot.forEach((doc) => {
        pedidos.push(doc.data());
      });

      // Ordenar del más reciente al más antiguo
      pedidos.sort((a, b) => {
        const tA = a.creadoEn?.seconds || 0;
        const tB = b.creadoEn?.seconds || 0;
        return tB - tA;
      });
    } catch (err) {
      console.warn("Error al leer pedidos desde Firestore:", err);
    }
  }

  // 2. Respaldo en localStorage filtrado por correo (por si no hay conexión)
  if (pedidos.length === 0) {
    const locales = JSON.parse(localStorage.getItem("ayrem_orders") || "[]");
    pedidos = locales.filter((p) => p.email === currentUser.email);
  }

  if (pedidos.length === 0) {
    listEl.innerHTML = `<p class="orders-empty">Aún no tienes pedidos registrados con tu cuenta (${currentUser.email}).</p>`;
  } else {
    listEl.innerHTML = pedidos.map(p => `
      <div class="order-card">
        <div class="order-card-header">
          <span>Op. ${p.operacion}</span>
          <span>S/ ${Number(p.total).toFixed(2)}</span>
        </div>
        <p><strong>Fecha:</strong> ${p.fecha}</p>
        <p><strong>Medio:</strong> ${p.metodo}</p>
        <p><strong>Entrega:</strong> ${p.delivery}</p>
      </div>
    `).join("");
  }
});

document.getElementById("close-orders-modal")?.addEventListener("click", () => {
  if (ordersModal) ordersModal.classList.remove("open");
});

// ===== Login con Google REAL (Firebase Auth) + Guardar usuario en Firestore =====
function resetVistaLogin() {
  if (loginStep1) loginStep1.classList.remove("hidden");
  if (verifyCodeForm) verifyCodeForm.classList.add("hidden");
  const errEl = document.getElementById("code-error-msg");
  if (errEl) errEl.classList.add("hidden");
  if (loginSubtitle) {
    loginSubtitle.textContent = "Inicia sesión con Google o ingresa tus datos.";
  }
}

document.getElementById("open-login-modal")?.addEventListener("click", () => {
  resetVistaLogin();
  if (loginModal) loginModal.classList.add("open");
});
document.getElementById("close-login-modal")?.addEventListener("click", () => {
  if (loginModal) loginModal.classList.remove("open");
});

document.getElementById("google-login-btn")?.addEventListener("click", async () => {
  if (!auth) {
    alert("Firebase no está cargado. Revisa que hayas pegado los scripts de Firebase en index.html.");
    return;
  }
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await auth.signInWithPopup(provider);
    const user = result.user;

    const userData = {
      uid: user.uid,
      nombre: user.displayName || "Cliente AYRÉM",
      email: user.email || "",
      foto: user.photoURL || "",
      ultimoAcceso: firebase.firestore.FieldValue.serverTimestamp()
    };

    localStorage.setItem("ayrem_user", JSON.stringify({
      uid: user.uid,
      nombre: userData.nombre,
      email: userData.email,
      foto: userData.foto
    }));

    if (db) {
      await db.collection("usuarios").doc(user.uid).set(userData, { merge: true });
    }

    cargarDatosUsuario();
    resetVistaLogin();
    if (loginModal) loginModal.classList.remove("open");
  } catch (err) {
    console.error("Error al iniciar sesión con Google:", err);
    alert("No se pudo iniciar sesión con Google: " + (err.message || "Intenta nuevamente."));
  }
});

// Mantener sesión iniciada si el usuario recarga la página
if (auth) {
  auth.onAuthStateChanged((user) => {
    if (user) {
      localStorage.setItem("ayrem_user", JSON.stringify({
        uid: user.uid,
        nombre: user.displayName || "Cliente AYRÉM",
        email: user.email || "",
        foto: user.photoURL || ""
      }));
      cargarDatosUsuario();
    }
  });
}

loginForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = document.getElementById("login-name")?.value.trim() || "";
  const email = document.getElementById("login-email")?.value.trim() || "";

  pendingLoginUser = { nombre, email };
  generatedOTP = String(Math.floor(100000 + Math.random() * 900000));

  const verifyEmailLabel = document.getElementById("verify-email-label");
  const demoCodeDisplay = document.getElementById("demo-code-display");
  const codeInput = document.getElementById("verification-code-input");
  const errEl = document.getElementById("code-error-msg");

  if (verifyEmailLabel) verifyEmailLabel.textContent = email;
  if (demoCodeDisplay) demoCodeDisplay.textContent = generatedOTP;
  if (codeInput) codeInput.value = "";
  if (errEl) errEl.classList.add("hidden");

  if (loginStep1) loginStep1.classList.add("hidden");
  if (verifyCodeForm) verifyCodeForm.classList.remove("hidden");
  if (loginSubtitle) {
    loginSubtitle.textContent = "Introduce el código de 6 dígitos para verificar tu cuenta.";
  }
});

verifyCodeForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const codeEntered = document.getElementById("verification-code-input")?.value.trim() || "";
  const errorMsg = document.getElementById("code-error-msg");

  if (codeEntered !== generatedOTP) {
    if (errorMsg) errorMsg.classList.remove("hidden");
    return;
  }

  localStorage.setItem("ayrem_user", JSON.stringify(pendingLoginUser));
  if (db && pendingLoginUser?.email) {
    try {
      await db.collection("usuarios").doc(pendingLoginUser.email).set({
        ...pendingLoginUser,
        ultimoAcceso: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.warn("No se pudo guardar usuario en Firestore:", err);
    }
  }

  pendingLoginUser = null;
  generatedOTP = null;
  cargarDatosUsuario();
  resetVistaLogin();
  if (loginModal) loginModal.classList.remove("open");
});

document.getElementById("back-to-login-form")?.addEventListener("click", resetVistaLogin);

logoutBtn?.addEventListener("click", async () => {
  if (auth) {
    try { await auth.signOut(); } catch (e) {}
  }
  localStorage.removeItem("ayrem_user");
  if (loginForm) loginForm.reset();
  cargarDatosUsuario();
  if (loginModal) loginModal.classList.remove("open");
});

function copiarTexto(valor, badgeEl) {
  navigator.clipboard.writeText(valor).then(() => {
    const textoOriginal = badgeEl.textContent;
    badgeEl.textContent = "¡Copiado!";
    badgeEl.classList.add("copied");
    setTimeout(() => {
      badgeEl.textContent = textoOriginal;
      badgeEl.classList.remove("copied");
    }, 1500);
  });
}

function actualizarResumenPago() {
  const subtotal = obtenerTotalCarrito();
  const quiereDelivery = deliveryCheckbox ? deliveryCheckbox.checked : false;
  const esGratis = subtotal >= MONTO_DELIVERY_GRATIS;

  if (deliveryFields) deliveryFields.classList.toggle("hidden", !quiereDelivery);
  if (deliveryAddressInput) deliveryAddressInput.required = quiereDelivery;
  if (deliveryMapsInput) deliveryMapsInput.required = quiereDelivery;

  let costoEnvio = 0;
  let textoDelivery = "Recojo en tienda (S/ 0.00)";

  if (quiereDelivery) {
    if (esGratis) {
      costoEnvio = 0;
      textoDelivery = "Delivery GRATIS (S/ 0.00)";
    } else {
      costoEnvio = COSTO_DELIVERY;
      textoDelivery = `S/ ${COSTO_DELIVERY.toFixed(2)}`;
    }
  }

  const totalFinal = subtotal + costoEnvio;

  const subtotalEl = document.getElementById("summary-subtotal");
  if (subtotalEl) subtotalEl.textContent = `S/ ${subtotal.toFixed(2)}`;

  const deliveryEl = document.getElementById("summary-delivery");
  if (deliveryEl) {
    deliveryEl.textContent = textoDelivery;
    deliveryEl.classList.toggle("free-badge", quiereDelivery && esGratis);
  }

  const totalEl = document.getElementById("summary-total");
  if (totalEl) totalEl.textContent = `S/ ${totalFinal.toFixed(2)}`;

  if (deliveryNote) {
    if (!quiereDelivery) {
      deliveryNote.textContent = "Sin marcar: deberás recoger tu pedido en tienda. Márcalo si deseas envío por delivery.";
    } else if (esGratis) {
      deliveryNote.textContent = "¡Tu compra supera S/ 250.00! Tienes delivery GRATIS.";
    } else {
      const falta = (MONTO_DELIVERY_GRATIS - subtotal).toFixed(2);
      deliveryNote.textContent = `Te faltan S/ ${falta} para obtener delivery GRATIS.`;
    }
  }

  return { subtotal, costoEnvio, quiereDelivery, esGratis, totalFinal };
}

if (deliveryCheckbox) {
  deliveryCheckbox.addEventListener("change", actualizarResumenPago);
}

async function validarComprobanteConIA(file) {
  comprobanteValidoIA = false;
  if (!aiStatusEl) return;

  aiStatusEl.className = "ai-status loading";
  aiStatusEl.textContent = "Analizando comprobante con IA... por favor espera unos segundos.";
  aiStatusEl.classList.remove("hidden");
  if (submitPaymentBtn) submitPaymentBtn.disabled = true;

  try {
    if (typeof Tesseract === "undefined") {
      aiStatusEl.className = "ai-status invalid";
      aiStatusEl.textContent = "No se pudo cargar el validador IA. Verifica tu conexión a internet e intenta nuevamente.";
      return;
    }

    const result = await Tesseract.recognize(file, "spa");
    const texto = (result.data.text || "").toLowerCase();

    const palabrasClave = [
      "yape", "plin", "bcp", "sip", "interbank", "bbva", "scotiabank",
      "operacion", "operación", "transferencia", "constancia", "comprobante",
      "monto", "total", "pagaste", "enviaste", "destino", "fecha", "hora",
      "yapeaste", "plineaste", "s/", "soles", "nro", "codigo", "código", "exitosa"
    ];

    const coincidencias = palabrasClave.filter(p => texto.includes(p));

    if (texto.trim().length < 25 || coincidencias.length < 2) {
      comprobanteValidoIA = false;
      aiStatusEl.className = "ai-status invalid";
      aiStatusEl.textContent = "✖ La imagen subida no parece ser un comprobante de pago válido (no se detectan datos bancarios). Sube una captura real de tu operación.";
      if (submitPaymentBtn) submitPaymentBtn.disabled = true;
    } else {
      comprobanteValidoIA = true;
      aiStatusEl.className = "ai-status valid";
      aiStatusEl.textContent = "✔ Comprobante reconocido como válido por IA. Ya puedes enviar tu solicitud.";
      if (submitPaymentBtn) submitPaymentBtn.disabled = false;
    }
  } catch (err) {
    comprobanteValidoIA = false;
    aiStatusEl.className = "ai-status invalid";
    aiStatusEl.textContent = "✖ Error al analizar la imagen. Asegúrate de subir una captura clara de tu comprobante.";
    if (submitPaymentBtn) submitPaymentBtn.disabled = true;
  }
}

function renderProductos(categoria = "todos") {
  if (!grid) return;
  grid.innerHTML = "";
  const filtrados = categoria === "todos"
    ? PRODUCTOS
    : PRODUCTOS.filter(p => p.categoria === categoria);

  filtrados.forEach((p, index) => {
    const tallaActiva = tallasSeleccionadas[p.id] || "S";
    const cantActiva = cantidadesSeleccionadas[p.id] || 1;
    const esFav = favoritos.includes(p.id);
    const tieneDescuento = p.descuento && p.descuento > 0;
    const precioAnterior = tieneDescuento ? (p.precio / (1 - p.descuento / 100)) : 0;

    const card = document.createElement("div");
    card.className = "product-card reveal";
    card.style.transitionDelay = `${(index % 4) * 0.1}s`;

    card.innerHTML = `
      <div class="product-img-wrap">
        <div class="product-badges">
          ${tieneDescuento ? `<span class="badge-tag badge-discount">-${p.descuento}% OFF</span>` : ""}
          ${p.badge ? `<span class="badge-tag">${p.badge}</span>` : ""}
        </div>
        <button class="fav-btn ${esFav ? "active" : ""}" onclick="toggleFavorito(${p.id}, this)" title="Guardar en favoritos">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="${esFav ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
        <img src="${p.imagen}" alt="${p.nombre}">
      </div>

      <div class="product-info">
        <h3>${p.nombre}</h3>
        <div class="price-row">
          <span class="product-price">S/ ${p.precio.toFixed(2)}</span>
          ${tieneDescuento ? `<span class="price-old">S/ ${precioAnterior.toFixed(2)}</span>` : ""}
        </div>

        <div class="size-row">
          <span class="size-label">Talla:</span>
          ${["XS", "S", "M", "L"].map(t => `
            <button type="button" class="size-btn ${t === tallaActiva ? "active" : ""}" onclick="seleccionarTalla(${p.id}, '${t}', this)">${t}</button>
          `).join("")}
        </div>

        <div class="card-actions-row">
          <div class="qty-control">
            <button type="button" class="qty-btn" onclick="cambiarCantidadCard(${p.id}, -1)">−</button>
            <span class="qty-value" id="qty-val-${p.id}">${cantActiva}</span>
            <button type="button" class="qty-btn" onclick="cambiarCantidadCard(${p.id}, 1)">+</button>
          </div>
          <button type="button" class="add-btn" onclick="agregarAlCarrito(${p.id})">Agregar</button>
        </div>
      </div>
    `;
    grid.appendChild(card);
    revealObserver.observe(card);
  });
}

document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderProductos(btn.dataset.categoria);
  });
});

// ===== Carrito (Mini-carrito y Vista completa) =====
function obtenerTotalCarrito() {
  return carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
}

function agregarAlCarrito(id) {
  const producto = PRODUCTOS.find(p => p.id === id);
  if (!producto) return;
  const talla = tallasSeleccionadas[id] || "S";
  const cantidad = cantidadesSeleccionadas[id] || 1;
  const existente = carrito.find(item => item.id === id && item.talla === talla);

  if (existente) {
    existente.cantidad += cantidad;
  } else {
    carrito.push({ ...producto, talla, cantidad });
  }

  cantidadesSeleccionadas[id] = 1;
  const valEl = document.getElementById(`qty-val-${id}`);
  if (valEl) valEl.textContent = 1;

  actualizarCarrito();
  if (cartDrawer) cartDrawer.classList.add("open");
}

function cambiarCantidadCarrito(index, delta) {
  if (!carrito[index]) return;
  carrito[index].cantidad += delta;
  if (carrito[index].cantidad <= 0) {
    carrito.splice(index, 1);
  }
  actualizarCarrito();
}

function cambiarTallaCarrito(index, nuevaTalla) {
  if (!carrito[index]) return;
  carrito[index].talla = nuevaTalla;
  actualizarCarrito();
}

function eliminarDelCarrito(index) {
  carrito.splice(index, 1);
  actualizarCarrito();
}

function actualizarCarrito() {
  if (!cartItems) return;
  cartItems.innerHTML = "";
  let total = 0;
  let cantidadTotal = 0;

  if (carrito.length === 0) {
    cartItems.innerHTML = `<p class="orders-empty">Tu carrito está vacío.</p>`;
  } else {
    carrito.forEach((item, index) => {
      const subtotalItem = item.precio * item.cantidad;
      total += subtotalItem;
      cantidadTotal += item.cantidad;

      const tieneDescuento = item.descuento && item.descuento > 0;
      const precioAntesUnit = tieneDescuento ? (item.precio / (1 - item.descuento / 100)) : 0;
      const precioAntesTotal = precioAntesUnit * item.cantidad;

      const div = document.createElement("div");
      div.className = "mini-cart-item";
      div.innerHTML = `
        <img src="${item.imagen}" alt="${item.nombre}" class="mini-cart-thumb">
        <div class="mini-cart-body">
          <div class="mini-cart-details">
            <strong>${item.nombre}</strong>
            <span class="mini-cart-meta">TALLA ${item.talla}</span>
            <span class="mini-cart-qty">Cantidad: ${item.cantidad}</span>
          </div>
          <div class="mini-cart-prices">
            <div>
              ${tieneDescuento ? `<div class="mini-cart-old">S/ ${precioAntesTotal.toFixed(2)}</div>` : ""}
              <div class="mini-cart-price">S/ ${subtotalItem.toFixed(2)}</div>
            </div>
            <button type="button" class="btn-text-delete" onclick="eliminarDelCarrito(${index})">Eliminar</button>
          </div>
        </div>
      `;
      cartItems.appendChild(div);
    });
  }

  if (cartCount) cartCount.textContent = cantidadTotal;
  if (drawerCartCount) drawerCartCount.textContent = cantidadTotal;
  if (cartSubtotal) cartSubtotal.textContent = `S/ ${total.toFixed(2)}`;
  if (cartTotal) cartTotal.textContent = `S/ ${total.toFixed(2)}`;

  renderCarritoCompleto();
}

function renderCarritoCompleto() {
  const listEl = document.getElementById("fc-items-list");
  const countEl = document.getElementById("fc-count");
  const subEl = document.getElementById("fc-subtotal");
  const totEl = document.getElementById("fc-total");
  if (!listEl) return;

  const total = obtenerTotalCarrito();
  const cantidadTotal = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  if (countEl) countEl.textContent = cantidadTotal;
  if (subEl) subEl.textContent = `S/ ${total.toFixed(2)}`;
  if (totEl) totEl.textContent = `S/ ${total.toFixed(2)}`;

  if (carrito.length === 0) {
    listEl.innerHTML = `<p class="orders-empty">Tu carrito está vacío. Agrega tus prendas favoritas para continuar.</p>`;
    return;
  }

  listEl.innerHTML = carrito.map((item, index) => {
    const subtotalItem = item.precio * item.cantidad;
    const esFav = favoritos.includes(item.id);
    const tieneDescuento = item.descuento && item.descuento > 0;
    const precioAntesUnit = tieneDescuento ? (item.precio / (1 - item.descuento / 100)) : 0;
    const precioAntesTotal = precioAntesUnit * item.cantidad;

    return `
      <div class="fc-item-row">
        <div class="fc-prod-col">
          <button type="button" class="fc-fav-circle ${esFav ? "active" : ""}" onclick="toggleFavorito(${item.id}, this)" title="Guardar en favoritos">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="${esFav ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
          <img src="${item.imagen}" alt="${item.nombre}">
          <div class="fc-prod-info">
            <strong>${item.nombre}</strong>
            <small>${item.categoria.toUpperCase()}</small>
          </div>
        </div>

        <div>
          <select class="fc-size-select" onchange="cambiarTallaCarrito(${index}, this.value)">
            ${["XS", "S", "M", "L"].map(t => `<option value="${t}" ${item.talla === t ? "selected" : ""}>Talla ${t}</option>`).join("")}
          </select>
        </div>

        <div>
          <div class="fc-qty-box">
            <button type="button" onclick="cambiarCantidadCarrito(${index}, -1)">−</button>
            <span>${item.cantidad}</span>
            <button type="button" onclick="cambiarCantidadCarrito(${index}, 1)">+</button>
          </div>
        </div>

        <div class="fc-price-col">
          ${tieneDescuento ? `<span class="fc-price-old">S/ ${precioAntesTotal.toFixed(2)}</span>` : ""}
          <span class="fc-price-now">S/ ${subtotalItem.toFixed(2)}</span>
        </div>

        <div>
          <button type="button" class="btn-text-delete" onclick="eliminarDelCarrito(${index})">Eliminar</button>
        </div>
      </div>
    `;
  }).join("");
}

function mostrarTabCarritoCompleto(tab) {
  if (tab === "favoritos") {
    tabFullCart?.classList.remove("active");
    tabFullFavs?.classList.add("active");
    fcPanelCart?.classList.add("hidden");
    fcPanelFavs?.classList.remove("hidden");
    renderFavoritosModal();
  } else {
    tabFullFavs?.classList.remove("active");
    tabFullCart?.classList.add("active");
    fcPanelFavs?.classList.add("hidden");
    fcPanelCart?.classList.remove("hidden");
    renderCarritoCompleto();
  }
}

document.getElementById("open-cart")?.addEventListener("click", () => {
  if (cartDrawer) cartDrawer.classList.add("open");
});
document.getElementById("close-cart")?.addEventListener("click", () => {
  if (cartDrawer) cartDrawer.classList.remove("open");
});

document.getElementById("open-full-cart")?.addEventListener("click", () => {
  if (cartDrawer) cartDrawer.classList.remove("open");
  mostrarTabCarritoCompleto("carrito");
  if (fullCartModal) fullCartModal.classList.add("open");
});

document.getElementById("close-full-cart")?.addEventListener("click", () => {
  if (fullCartModal) fullCartModal.classList.remove("open");
});

tabFullCart?.addEventListener("click", () => mostrarTabCarritoCompleto("carrito"));
tabFullFavs?.addEventListener("click", () => mostrarTabCarritoCompleto("favoritos"));

function abrirPasarelaPago() {
  if (carrito.length === 0) {
    alert("Tu carrito está vacío. Agrega al menos una prenda.");
    return;
  }

  // Verificar si ya tiene una dirección guardada
  const direccionGuardada = localStorage.getItem("ayrem_address");
  if (!direccionGuardada || direccionGuardada.trim() === "") {
    if (cartDrawer) cartDrawer.classList.remove("open");
    if (fullCartModal) fullCartModal.classList.remove("open");
    if (addressModal) addressModal.classList.add("open");
    return;
  }

  if (cartDrawer) cartDrawer.classList.remove("open");
  if (fullCartModal) fullCartModal.classList.remove("open");
  mostrarPaso(1);
  if (checkoutModal) checkoutModal.classList.add("open");
}

document.getElementById("go-to-checkout")?.addEventListener("click", abrirPasarelaPago);
document.getElementById("fc-go-to-checkout")?.addEventListener("click", abrirPasarelaPago);

function mostrarPaso(numero) {
  if (step1) step1.classList.add("hidden");
  if (step2) step2.classList.add("hidden");
  if (step3) step3.classList.add("hidden");

  if (ind1) ind1.classList.toggle("active", numero >= 1);
  if (ind2) ind2.classList.toggle("active", numero >= 2);
  if (ind3) ind3.classList.toggle("active", numero >= 3);
  if (line1) line1.classList.toggle("active", numero >= 2);
  if (line2) line2.classList.toggle("active", numero >= 3);

  if (numero === 1 && step1) step1.classList.remove("hidden");
  if (numero === 2 && step2) step2.classList.remove("hidden");
  if (numero === 3 && step3) step3.classList.remove("hidden");
}

document.getElementById("close-checkout")?.addEventListener("click", () => {
  if (checkoutModal) checkoutModal.classList.remove("open");
});

document.querySelectorAll(".payment-option").forEach(btn => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.method;
    metodoSeleccionado = METODOS_PAGO[key];

    const iconWrap = document.getElementById("selected-method-icon-wrap");
    const nameEl = document.getElementById("selected-method-name");
    const descEl = document.getElementById("selected-method-desc");

    if (nameEl && metodoSeleccionado) nameEl.textContent = metodoSeleccionado.esTarjeta ? "Pago con tarjeta" : `Pago con ${metodoSeleccionado.nombre}`;
    if (descEl && metodoSeleccionado) descEl.textContent = metodoSeleccionado.desc;

    if (metodoSeleccionado?.esTarjeta) {
      if (iconWrap) {
        iconWrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0E0B0A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>`;
      }
      transferInstructionsBox?.classList.add("hidden");
      transferPaymentFields?.classList.add("hidden");
      cardPaymentFields?.classList.remove("hidden");
      if (operationNumberInput) operationNumberInput.required = false;
      if (receiptFileInput) receiptFileInput.required = false;
      if (cardNumberInput) cardNumberInput.required = true;
      if (cardExpiryInput) cardExpiryInput.required = true;
      if (cardCvvInput) cardCvvInput.required = true;
      if (paymentInfoAlert) {
        paymentInfoAlert.innerHTML = "&#9432; Estás en modo prueba. Al conectar Culqi o Mercado Pago, el cobro se procesará de forma real y segura.";
      }
      if (submitPaymentBtn) {
        submitPaymentBtn.textContent = "Pagar ahora";
        submitPaymentBtn.disabled = false;
      }
    } else {
      if (iconWrap) {
        iconWrap.innerHTML = `<img id="selected-method-logo" src="${metodoSeleccionado.logo}" alt="${metodoSeleccionado.nombre}">`;
      }
      transferInstructionsBox?.classList.remove("hidden");
      transferPaymentFields?.classList.remove("hidden");
      cardPaymentFields?.classList.add("hidden");
      if (operationNumberInput) operationNumberInput.required = true;
      if (receiptFileInput) receiptFileInput.required = true;
      if (cardNumberInput) cardNumberInput.required = false;
      if (cardExpiryInput) cardExpiryInput.required = false;
      if (cardCvvInput) cardCvvInput.required = false;
      if (paymentInfoAlert) {
        paymentInfoAlert.innerHTML = "&#9432; Tu comprobante será validado con el número de operación para confirmar el ingreso del dinero y programar la entrega de tu pedido.";
      }
      if (submitPaymentBtn) submitPaymentBtn.textContent = "Enviar comprobante";

      const detailContainer = document.getElementById("payment-account-detail");
      if (detailContainer && metodoSeleccionado) {
        detailContainer.innerHTML = "";
        metodoSeleccionado.campos.forEach(campo => {
          const row = document.createElement("div");
          row.className = "copy-row";
          row.title = "Haz clic para copiar";
          row.innerHTML = `
            <div class="copy-text">
              <small>${campo.label}</small>
              <strong>${campo.valor}</strong>
            </div>
            <span class="copy-badge">Copiar</span>
          `;
          row.addEventListener("click", () => {
            copiarTexto(campo.valor, row.querySelector(".copy-badge"));
          });
          detailContainer.appendChild(row);
        });
      }
    }

    actualizarResumenPago();
    mostrarPaso(2);
  });
});

document.getElementById("back-to-step-1")?.addEventListener("click", () => {
  mostrarPaso(1);
});

receiptFileInput?.addEventListener("change", (e) => {
  const file = e.target.files[0];
  const preview = document.getElementById("receipt-preview");
  const img = document.getElementById("receipt-img");

  if (file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (img) img.src = ev.target.result;
      if (preview) preview.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
    validarComprobanteConIA(file);
  } else {
    if (preview) preview.classList.add("hidden");
    comprobanteValidoIA = false;
    if (aiStatusEl) aiStatusEl.classList.add("hidden");
    if (submitPaymentBtn) submitPaymentBtn.disabled = false;
  }
});

document.getElementById("payment-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nombre = document.getElementById("customer-name")?.value.trim() || "";
  let operacion = "";
  let metodoLabel = metodoSeleccionado ? metodoSeleccionado.nombre : "";

  if (metodoSeleccionado?.esTarjeta) {
    const rawCard = (cardNumberInput?.value || "").replace(/\D/g, "");
    const expiry = (cardExpiryInput?.value || "").trim();
    const cvv = (cardCvvInput?.value || "").trim();

    if (rawCard.length < 13 || expiry.length < 5 || cvv.length < 3) {
      alert("Completa correctamente los datos de tu tarjeta (número, MM/AA y CVV).");
      return;
    }

    operacion = `DEMO-${rawCard.slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`;
    metodoLabel = `Tarjeta **** ${rawCard.slice(-4)}`;
  } else {
    if (!comprobanteValidoIA) {
      alert("Por favor sube un comprobante de pago válido antes de continuar.");
      return;
    }
    operacion = operationNumberInput?.value.trim() || "";
  }

  const { quiereDelivery, esGratis, costoEnvio, totalFinal } = actualizarResumenPago();
  const direccion = deliveryAddressInput ? deliveryAddressInput.value.trim() : "";
  const mapsUrl = deliveryMapsInput ? deliveryMapsInput.value.trim() : "";

  let textoDelivery = "Recojo en tienda (S/ 0.00)";
  if (quiereDelivery) {
    textoDelivery = esGratis ? "Delivery GRATIS (compra >= S/ 250)" : `Delivery (S/ ${costoEnvio.toFixed(2)})`;
  }

  const currentUser = JSON.parse(localStorage.getItem("ayrem_user") || "null");

  datosUltimaSolicitud = {
    nombre,
    email: currentUser?.email || "",
    uid: currentUser?.uid || "",
    operacion,
    metodo: metodoLabel,
    delivery: textoDelivery,
    quiereDelivery,
    direccion,
    mapsUrl,
    total: totalFinal,
    items: [...carrito],
    estado: metodoSeleccionado?.esTarjeta ? "Simulado (Prueba)" : "Pendiente de validación",
    fecha: new Date().toLocaleDateString("es-PE")
  };

  // Guardar en localStorage (respaldo local)
  const pedidosPrevios = JSON.parse(localStorage.getItem("ayrem_orders") || "[]");
  pedidosPrevios.unshift(datosUltimaSolicitud);
  localStorage.setItem("ayrem_orders", JSON.stringify(pedidosPrevios));

  // Guardar en Firebase Firestore (en la nube)
  if (db) {
    try {
      await db.collection("pedidos").add({
        ...datosUltimaSolicitud,
        creadoEn: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (err) {
      console.warn("No se pudo guardar el pedido en Firestore:", err);
    }
  }

  const confHeading = document.getElementById("conf-heading");
  const confMessage = document.getElementById("conf-message");
  if (metodoSeleccionado?.esTarjeta) {
    if (confHeading) confHeading.textContent = "¡Pago registrado (modo prueba)!";
    if (confMessage) confMessage.textContent = "Tu compra con tarjeta fue simulada y guardada en Firestore. Al conectar Culqi o Mercado Pago, el cobro será automático.";
  } else {
    if (confHeading) confHeading.textContent = "¡Solicitud registrada!";
    if (confMessage) confMessage.textContent = "Hemos recibido los datos de tu pago y los guardamos en nuestro sistema. Verificaremos tu comprobante y coordinaremos la entrega.";
  }

  const confName = document.getElementById("conf-name");
  const confMethod = document.getElementById("conf-method");
  const confOp = document.getElementById("conf-op");
  if (confName) confName.textContent = nombre;
  if (confMethod) confMethod.textContent = metodoLabel;
  if (confOp) confOp.textContent = operacion;

  const confDeliveryEl = document.getElementById("conf-delivery");
  if (confDeliveryEl) confDeliveryEl.textContent = textoDelivery;

  const addrRow = document.getElementById("conf-address-row");
  const mapsRow = document.getElementById("conf-maps-row");
  if (quiereDelivery) {
    if (addrRow) {
      const confAddr = document.getElementById("conf-address");
      if (confAddr) confAddr.textContent = direccion;
      addrRow.classList.remove("hidden");
    }
    if (mapsRow) {
      const mapsLink = document.getElementById("conf-maps");
      if (mapsLink) mapsLink.href = mapsUrl;
      mapsRow.classList.remove("hidden");
    }
  } else {
    if (addrRow) addrRow.classList.add("hidden");
    if (mapsRow) mapsRow.classList.add("hidden");
  }

  const confTotal = document.getElementById("conf-total");
  if (confTotal) confTotal.textContent = `S/ ${totalFinal.toFixed(2)}`;

  mostrarPaso(3);
});

document.getElementById("notify-whatsapp")?.addEventListener("click", () => {
  if (!datosUltimaSolicitud) return;
  let mensaje = `Hola AYRÉM Maison de Mode, acabo de registrar un pago para validación:%0A%0A`;
  mensaje += `*Cliente:* ${datosUltimaSolicitud.nombre}%0A`;
  mensaje += `*Medio de pago:* ${datosUltimaSolicitud.metodo}%0A`;
  mensaje += `*N.° de operación:* ${datosUltimaSolicitud.operacion}%0A`;
  mensaje += `*Entrega:* ${datosUltimaSolicitud.delivery}%0A`;
  if (datosUltimaSolicitud.quiereDelivery) {
    mensaje += `*Dirección:* ${datosUltimaSolicitud.direccion}%0A`;
    mensaje += `*Google Maps:* ${encodeURIComponent(datosUltimaSolicitud.mapsUrl)}%0A`;
  }
  mensaje += `%0A*Pedido:*%0A`;
  datosUltimaSolicitud.items.forEach(item => {
    mensaje += `- ${item.nombre} (Talla ${item.talla}, x${item.cantidad}): S/ ${(item.precio * item.cantidad).toFixed(2)}%0A`;
  });
  mensaje += `%0A*Total:* S/ ${datosUltimaSolicitud.total.toFixed(2)}%0A%0A`;
  mensaje += `(Adjunto mi captura de comprobante por aquí también).`;

  window.open(`https://wa.me/${TELEFONO_WHATSAPP}?text=${mensaje}`, "_blank");
});

document.getElementById("finish-checkout")?.addEventListener("click", () => {
  carrito = [];
  actualizarCarrito();
  comprobanteValidoIA = false;
  if (aiStatusEl) aiStatusEl.classList.add("hidden");
  if (submitPaymentBtn) submitPaymentBtn.disabled = false;
  const paymentForm = document.getElementById("payment-form");
  if (paymentForm) paymentForm.reset();
  const preview = document.getElementById("receipt-preview");
  if (preview) preview.classList.add("hidden");
  cargarDatosUsuario();
  actualizarResumenPago();
  if (checkoutModal) checkoutModal.classList.remove("open");
});

// ===== Aviso de Cookies =====
const cookieModal = document.getElementById("cookie-modal");
const cookieMainView = document.getElementById("cookie-main-view");
const cookieSettingsView = document.getElementById("cookie-settings-view");
const cookiePolicyView = document.getElementById("cookie-policy-view");

function mostrarVistaCookie(vista) {
  if (cookieMainView) cookieMainView.classList.add("hidden");
  if (cookieSettingsView) cookieSettingsView.classList.add("hidden");
  if (cookiePolicyView) cookiePolicyView.classList.add("hidden");
  if (vista) vista.classList.remove("hidden");
}

function inicializarCookies() {
  if (!cookieModal) return;
  const preferencia = localStorage.getItem("ayrem_cookies");
  if (!preferencia) {
    cookieModal.classList.add("open");
  }
}

document.getElementById("cookie-accept-all")?.addEventListener("click", () => {
  localStorage.setItem("ayrem_cookies", JSON.stringify({ esenciales: true, analisis: true }));
  if (cookieModal) cookieModal.classList.remove("open");
});

document.getElementById("cookie-open-settings")?.addEventListener("click", () => {
  mostrarVistaCookie(cookieSettingsView);
});

document.getElementById("cookie-back-main")?.addEventListener("click", () => {
  mostrarVistaCookie(cookieMainView);
});

document.getElementById("cookie-save-prefs")?.addEventListener("click", () => {
  const analisis = document.getElementById("cookie-analytics")?.checked || false;
  localStorage.setItem("ayrem_cookies", JSON.stringify({ esenciales: true, analisis }));
  if (cookieModal) cookieModal.classList.remove("open");
});

document.getElementById("open-cookie-policy")?.addEventListener("click", () => {
  mostrarVistaCookie(cookiePolicyView);
});

document.getElementById("cookie-policy-back")?.addEventListener("click", () => {
  mostrarVistaCookie(cookieMainView);
});

// Iniciar
cargarDatosUsuario();
actualizarContadorFavoritos();
actualizarCarrito();
inicializarAnimacionesScroll();
renderProductos();
inicializarCookies();