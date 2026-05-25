import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, where, doc, deleteDoc, setDoc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
// =========================================================
// 1. DÁN CẤU HÌNH FIREBASE CỦA BẠN VÀO ĐÂY
// =========================================================
const firebaseConfig = {
  apiKey: "AIzaSyCuWe2Yak2V6pIZo4q-ixE4avs46vNs0_E",
  authDomain: "techgear-a86f4.firebaseapp.com",
  databaseURL: "https://techgear-a86f4-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "techgear-a86f4",
  storageBucket: "techgear-a86f4.firebasestorage.app",
  messagingSenderId: "134940188078",
  appId: "1:134940188078:web:215c358019e8e12f743c3f",
  measurementId: "G-6GKRNJRMXB"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Tài khoản Admin dùng để quản trị hệ thống
const ADMIN_EMAIL = "quangtranminhndc@gmail.com";
let currentLoggedUser = null; 
let currentEditingProductId = null;

// =========================================================
// HÀM HIỂN THỊ THÔNG BÁO TOAST
// =========================================================
window.showToast = function(message, isSuccess = true) {
    const toastEl = document.getElementById('liveToast');
    document.getElementById('toastMessage').innerText = message;
    const iconWrap = document.getElementById('toastIconWrapper');
    const icon = document.getElementById('toastIcon');

    if (isSuccess) {
        iconWrap.className = 'text-success ms-2 me-3 fs-3'; icon.className = 'bi bi-check-circle-fill';
    } else {
        iconWrap.className = 'text-danger ms-2 me-3 fs-3'; icon.className = 'bi bi-x-circle-fill';
    }

    toastEl.classList.remove('toast-animate');
    void toastEl.offsetWidth; 
    toastEl.classList.add('toast-animate');

    new bootstrap.Toast(toastEl, { delay: 3000 }).show();
};

// =========================================================
// QUẢN LÝ ĐIỀU HƯỚNG TRANG & ANIMATION FADE-IN
// =========================================================
window.showView = function(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.add('d-none'));
    
    const targetView = document.getElementById('view-' + viewId);
    targetView.classList.remove('d-none');
    
    targetView.classList.remove('animate-fade-in');
    void targetView.offsetWidth; 
    targetView.classList.add('animate-fade-in');

    localStorage.setItem('lastView', viewId); 
    if (viewId === 'cart') renderCart();
};

// =========================================================
// TÀI KHOẢN & ĐỒNG BỘ GIỎ HÀNG
// =========================================================
document.getElementById('btnLogin')?.addEventListener('click', async () => {
    try {
        await signInWithEmailAndPassword(auth, document.getElementById('txtEmail').value, document.getElementById('txtPassword').value);
        bootstrap.Modal.getInstance(document.getElementById('authModal')).hide();
        showToast("Đăng nhập thành công!");
    } catch (e) { showToast("Sai tài khoản hoặc mật khẩu!", false); }
});

document.getElementById('btnRegister')?.addEventListener('click', async () => {
    try {
        await createUserWithEmailAndPassword(auth, document.getElementById('txtEmail').value, document.getElementById('txtPassword').value);
        bootstrap.Modal.getInstance(document.getElementById('authModal')).hide();
        showToast("Đăng ký tài khoản thành công!");
    } catch (e) { showToast("Lỗi đăng ký!", false); }
});

onAuthStateChanged(auth, async (user) => {
    currentLoggedUser = user;
    const userArea = document.getElementById('userArea');
    const btnAdmin = document.getElementById('btnShowAdmin');
    
    if (user) {
        userArea.innerHTML = `<span class="me-3 fw-bold text-warning">${user.email}</span><button id="btnLogout" class="btn btn-outline-danger btn-sm">Thoát</button>`;
        document.getElementById('btnLogout').addEventListener('click', () => {
            cart = []; localStorage.removeItem('techstoreCart'); updateCartCount(); signOut(auth); showToast("Đã đăng xuất!");
        });
        
        if (user.email === ADMIN_EMAIL) btnAdmin.classList.remove('d-none');
        else btnAdmin.classList.add('d-none');

        try {
            const cartDoc = await getDoc(doc(db, "carts", user.uid));
            if (cartDoc.exists()) {
                cart = cartDoc.data().items;
                localStorage.setItem('techstoreCart', JSON.stringify(cart)); updateCartCount();
            }
        } catch (error) { console.error("Lỗi:", error); }
    } else {
        userArea.innerHTML = `<button class="btn btn-outline-light btn-sm" data-bs-toggle="modal" data-bs-target="#authModal">Đăng nhập</button>`;
        if (btnAdmin) btnAdmin.classList.add('d-none');
    }
});

// =========================================================
// CHỨC NĂNG ADMIN (THÊM / XOÁ / SỬA SẢN PHẨM)
// =========================================================
document.getElementById('btnAddProduct')?.addEventListener('click', async () => {
    const name = document.getElementById('adminProductName').value;
    const category = document.getElementById('adminCategory').value;
    const subCategory = document.getElementById('adminSubCategory').value.trim() || "Khác";
    const brand = document.getElementById('adminBrand').value.toUpperCase().trim() || "KHÁC"; 
    const price = Number(document.getElementById('adminPrice').value);
    const image = document.getElementById('adminImage').value || "https://via.placeholder.com/300";
    const specs = document.getElementById('adminSpecs').value || "Đang cập nhật...";

    if (!name || !price) return showToast("Vui lòng nhập Tên và Giá!", false);
    try {
        await addDoc(collection(db, "products"), { name, category, subCategory, brand, price, image, specs });
        showToast("Đã thêm sản phẩm lên website thành công!");
        document.getElementById('adminProductName').value = ''; document.getElementById('adminSubCategory').value = ''; 
        document.getElementById('adminBrand').value = ''; document.getElementById('adminPrice').value = ''; document.getElementById('adminSpecs').value = '';
    } catch (e) { showToast("Lỗi hệ thống khi thêm", false); }
});

window.deleteProduct = async function(productId, categoryName) {
    if (!confirm("⚠️ Bạn có chắc chắn muốn xoá sản phẩm này vĩnh viễn không?")) return;
    try {
        await deleteDoc(doc(db, "products", productId));
        showToast("Đã xoá thành công!"); loadCategory(categoryName); 
    } catch (error) { showToast("Lỗi xoá!", false); }
};

// HÀM MỚI 1: Bật Modal sửa và tự điền dữ liệu cũ của sản phẩm vào form
window.openEditModal = function(productId) {
    // Tìm thông tin sản phẩm trong mảng nhớ tạm hiện tại
    const product = currentCategoryProducts.find(item => item.id === productId);
    if (!product) return;

    currentEditingProductId = productId; // Ghi nhớ ID sản phẩm đang sửa

    // Điền dữ liệu cũ vào các ô nhập của Modal Sửa
    document.getElementById('editProductName').value = product.name || '';
    document.getElementById('editCategory').value = product.category || 'Laptop';
    document.getElementById('editSubCategory').value = product.subCategory || 'Khác';
    document.getElementById('editBrand').value = product.brand || 'KHÁC';
    document.getElementById('editPrice').value = product.price || 0;
    document.getElementById('editImage').value = product.image || '';
    document.getElementById('editSpecs').value = product.specs || '';

    // Kích hoạt hiển thị Modal Chỉnh sửa
    const editModal = new bootstrap.Modal(document.getElementById('editProductModal'));
    editModal.show();
};

// HÀM MỚI 2: Lắng nghe sự kiện bấm nút "Lưu thay đổi" của Modal Sửa để cập nhật lên Cloud Google
document.getElementById('btnSaveEditProduct')?.addEventListener('click', async () => {
    const name = document.getElementById('editProductName').value;
    const category = document.getElementById('editCategory').value;
    const subCategory = document.getElementById('editSubCategory').value.trim() || "Khác";
    const brand = document.getElementById('editBrand').value.toUpperCase().trim() || "KHÁC"; 
    const price = Number(document.getElementById('editPrice').value);
    const image = document.getElementById('editImage').value;
    const specs = document.getElementById('editSpecs').value;

    if (!name || !price) return showToast("Vui lòng nhập đầy đủ Tên và Giá!", false);

    try {
        console.log("Đang tiến hành cập nhật dữ liệu lên máy chủ Google...");
        // Gọi lệnh updateDoc truyền ID sản phẩm vào để ghi đè thông tin mới vĩnh viễn
        await updateDoc(doc(db, "products", currentEditingProductId), {
            name, category, subCategory, brand, price, image, specs
        });

        showToast("Cập nhật thông tin sản phẩm thành công!");
        
        // Tắt ẩn hộp thoại sửa đi
        bootstrap.Modal.getInstance(document.getElementById('editProductModal')).hide();
        
        // Tải lại danh mục lớn để cập nhật giao diện mới nhất ngay lập tức
        loadCategory(category);
    } catch (error) {
        console.error("Lỗi cập nhật Firestore:", error);
        showToast("Lỗi hệ thống: Không thể chỉnh sửa sản phẩm lúc này!", false);
    }
});

// =========================================================
// HIỂN THỊ DANH SÁCH & BỘ LỌC KÉO
// =========================================================
let currentCategoryProducts = []; 
let currentSubCategoryFilter = 'ALL';
let currentBrandFilter = 'ALL';

window.loadCategory = async function(categoryName) {
    showView('products');
    localStorage.setItem('lastCategory', categoryName);
    document.getElementById('categoryTitle').innerText = categoryName;
    const productList = document.getElementById('productList');
    
    currentSubCategoryFilter = 'ALL'; currentBrandFilter = 'ALL';
    document.getElementById('filterSection').classList.add('d-none');
    
    productList.innerHTML = `<div class="w-100 text-center mt-5"><div class="spinner-border text-danger" role="status"></div></div>`;

    try {
        const q = query(collection(db, "products"), where("category", "==", categoryName));
        const snapshot = await getDocs(q);
        currentCategoryProducts = [];
        snapshot.forEach(doc => { currentCategoryProducts.push({ id: doc.id, ...doc.data() }); });

        if (currentCategoryProducts.length > 0) {
            document.getElementById('filterSection').classList.remove('d-none');
            renderFiltersUI();
        }
        applyFiltersAndRender(); 
    } catch (e) { console.error("Lỗi:", e); }
};

function renderFiltersUI() {
    const subCatContainer = document.getElementById('subCategoryFilterContainer');
    const brandContainer = document.getElementById('brandFilterContainer');
    const uniqueSubCats = [...new Set(currentCategoryProducts.map(p => p.subCategory || "Khác"))];
    const uniqueBrands = [...new Set(currentCategoryProducts.map(p => p.brand || "KHÁC"))];
    
    let subCatHtml = `<span class="fw-bold me-2 text-secondary" style="width: 85px;">Phân loại:</span><button class="btn btn-sm btn-primary rounded-pill px-3 fw-bold filter-subcat-btn shadow-sm" onclick="setSubCategoryFilter('ALL', this)">Tất cả</button>`;
    uniqueSubCats.forEach(sc => subCatHtml += `<button class="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold filter-subcat-btn" onclick="setSubCategoryFilter('${sc}', this)">${sc}</button>`);
    subCatContainer.innerHTML = subCatHtml;

    let brandHtml = `<span class="fw-bold me-2 text-secondary" style="width: 85px;">Hãng SX:</span><button class="btn btn-sm btn-danger rounded-pill px-3 fw-bold filter-brand-btn shadow-sm" onclick="setBrandFilter('ALL', this)">Tất cả</button>`;
    uniqueBrands.forEach(b => brandHtml += `<button class="btn btn-sm btn-outline-danger rounded-pill px-3 fw-bold filter-brand-btn" onclick="setBrandFilter('${b}', this)">${b}</button>`);
    brandContainer.innerHTML = brandHtml;
}

window.setSubCategoryFilter = function(subCat, btnElement) {
    currentSubCategoryFilter = subCat;
    document.querySelectorAll('.filter-subcat-btn').forEach(btn => { btn.classList.remove('btn-primary', 'shadow-sm'); btn.classList.add('btn-outline-primary'); });
    btnElement.classList.remove('btn-outline-primary'); btnElement.classList.add('btn-primary', 'shadow-sm');
    applyFiltersAndRender();
};

window.setBrandFilter = function(brand, btnElement) {
    currentBrandFilter = brand;
    document.querySelectorAll('.filter-brand-btn').forEach(btn => { btn.classList.remove('btn-danger', 'shadow-sm'); btn.classList.add('btn-outline-danger'); });
    btnElement.classList.remove('btn-outline-danger'); btnElement.classList.add('btn-danger', 'shadow-sm');
    applyFiltersAndRender();
};

function applyFiltersAndRender() {
    let filteredList = currentCategoryProducts;
    if (currentSubCategoryFilter !== 'ALL') filteredList = filteredList.filter(p => (p.subCategory || "Khác") === currentSubCategoryFilter);
    if (currentBrandFilter !== 'ALL') filteredList = filteredList.filter(p => (p.brand || "KHÁC") === currentBrandFilter);
    renderProductsGrid(filteredList);
}

function renderProductsGrid(productsToRender) {
    const productList = document.getElementById('productList');
    productList.innerHTML = '';

    if (productsToRender.length === 0) {
        return productList.innerHTML = "<p class='text-muted fs-5 mt-3'>Không tìm thấy sản phẩm phù hợp bộ lọc.</p>";
    }

    productsToRender.forEach((p, index) => {
        const formatPrice = new Intl.NumberFormat('vi-VN').format(p.price) + ' đ';
        const subCatBadge = p.subCategory ? `<span class="badge bg-primary mb-2 me-1">${p.subCategory}</span>` : '';
        const brandBadge = p.brand ? `<span class="badge bg-secondary mb-2">${p.brand}</span>` : '';
        
        // ĐÃ NÂNG CẤP KHỐI NÚT QUẢN TRỊ: Thêm nút Sửa (Bút chì màu xanh) kề bên nút Xóa
        let adminActionHtml = '';
        if (currentLoggedUser && currentLoggedUser.email === ADMIN_EMAIL) {
            adminActionHtml = `
                <div class="d-flex gap-2 mt-2">
                    <button class="btn btn-outline-primary btn-sm w-50 fw-bold" onclick="openEditModal('${p.id}')">
                        <i class="bi bi-pencil-square"></i> Sửa
                    </button>
                    <button class="btn btn-outline-secondary btn-sm w-50 fw-bold" onclick="deleteProduct('${p.id}', '${p.category}')">
                        <i class="bi bi-trash"></i> Xoá
                    </button>
                </div>
            `;
        }

        const animationDelay = index * 0.08;

        productList.innerHTML += `
            <div class="col-md-3 mb-4 animate-slide-up" style="animation-delay: ${animationDelay}s;">
                <div class="card product-card h-100 shadow-sm border-0">
                    <img src="${p.image}" class="card-img-top p-3 clickable" style="height:200px; object-fit:contain;" onclick="showProductDetail('${p.id}')">
                    <div class="card-body d-flex flex-column">
                        <div>${subCatBadge}${brandBadge}</div>
                        <h6 class="card-title fw-bold text-truncate clickable mt-1" title="${p.name}" onclick="showProductDetail('${p.id}')">${p.name}</h6>
                        <h5 class="price-text mt-auto mb-3">${formatPrice}</h5>
                        <button class="btn btn-outline-danger w-100 fw-bold" onclick="addToCart('${p.id}', '${encodeURIComponent(p.name)}', ${p.price}, '${p.image}')">
                            <i class="bi bi-cart-plus"></i> Thêm Giỏ hàng
                        </button>
                        ${adminActionHtml}
                    </div>
                </div>
            </div>
        `;
    });
}

// =========================================================
// TRANG CHI TIẾT SẢN PHẨM
// =========================================================
window.showProductDetail = async function(productId) {
    showView('product-detail');
    localStorage.setItem('lastProductId', productId);
    const detailContent = document.getElementById('productDetailContent');
    detailContent.innerHTML = `<div class="w-100 text-center mt-5"><div class="spinner-border text-danger" role="status"></div></div>`;

    try {
        const docSnap = await getDoc(doc(db, "products", productId));
        if (docSnap.exists()) {
            const p = docSnap.data();
            const formatPrice = new Intl.NumberFormat('vi-VN').format(p.price) + ' đ';
            const formattedSpecs = (p.specs || 'Chưa có thông số').replace(/\n/g, '<br>');
            const subCatBadge = p.subCategory ? `<span class="badge bg-primary ms-2">${p.subCategory}</span>` : '';
            const brandBadge = p.brand ? `<span class="badge bg-secondary ms-2">${p.brand}</span>` : '';

            detailContent.innerHTML = `
                <div class="col-md-5 mb-4">
                    <div class="border rounded shadow-sm p-4 text-center bg-white d-flex align-items-center justify-content-center" style="min-height: 400px;">
                        <img src="${p.image}" class="img-fluid" style="max-height: 450px; object-fit: contain;">
                    </div>
                </div>
                <div class="col-md-7 ps-md-5">
                    <span class="badge bg-danger mb-2 px-3 py-2 fs-6 text-uppercase">${p.category}</span> ${subCatBadge} ${brandBadge}
                    <h1 class="fw-bold mb-3 text-dark" style="font-size: 2.2rem; line-height: 1.3;">${p.name}</h1>
                    <h2 class="text-danger fw-bold mb-4" style="font-size: 2rem;">${formatPrice}</h2>
                    
                    <div class="bg-light p-4 rounded mb-4 border border-secondary-subtle">
                        <h5 class="fw-bold border-bottom border-secondary-subtle pb-2 mb-3">
                            <i class="bi bi-gear-fill text-secondary"></i> Thông số kỹ thuật
                        </h5>
                        <p class="mb-0 text-secondary" style="font-size: 1.05rem; line-height: 1.8;">${formattedSpecs}</p>
                    </div>

                    <div class="d-flex gap-3 mt-4">
                        <button class="btn btn-outline-danger btn-lg w-50 fw-bold shadow-sm py-3" onclick="addToCart('${productId}', '${encodeURIComponent(p.name)}', ${p.price}, '${p.image}')">
                            <i class="bi bi-cart-plus fs-5"></i><br>Thêm vào giỏ
                        </button>
                        <button class="btn btn-danger btn-lg w-50 fw-bold shadow-sm py-3" onclick="buyNow('${productId}', '${encodeURIComponent(p.name)}', ${p.price}, '${p.image}')">
                            <i class="bi bi-credit-card fs-5"></i><br>Mua ngay
                        </button>
                    </div>
                </div>
            `;
        }
    } catch (error) { console.error("Lỗi:", error); }
};

// =========================================================
// GIỎ HÀNG VÀ THANH TOÁN
// =========================================================
let cart = JSON.parse(localStorage.getItem('techstoreCart')) || [];
let itemIndexToRemove = null; 

window.syncCartToCloud = async function() { if (currentLoggedUser) await setDoc(doc(db, "carts", currentLoggedUser.uid), { items: cart }); };

window.addToCart = function(id, nameEncoded, price, image, isSilent = false) {
    const name = decodeURIComponent(nameEncoded);
    const existing = cart.find(item => item.id === id);
    if (existing) existing.quantity++; else cart.push({ id, name, price, image, quantity: 1 });
    localStorage.setItem('techstoreCart', JSON.stringify(cart)); syncCartToCloud(); updateCartCount();
    if (!isSilent) showToast(`Đã thêm ${name} vào giỏ hàng`);
};

window.buyNow = function(id, nameEncoded, price, image) {
    addToCart(id, nameEncoded, price, image, true); showView('cart'); setTimeout(() => { processCheckout(); }, 300);
};

function updateCartCount() {
    let count = 0; cart.forEach(item => count += item.quantity);
    if (document.getElementById('cartCount')) document.getElementById('cartCount').innerText = count;
}

window.renderCart = function() {
    const cartItems = document.getElementById('cartItems');
    let total = 0; cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = "<p class='text-muted fs-5'>Giỏ hàng trống.</p>";
        document.getElementById('cartTotal').innerText = '0 đ'; return;
    }
    cart.forEach((item, index) => {
        total += item.price * item.quantity;
        cartItems.innerHTML += `
            <div class="d-flex align-items-center justify-content-between mb-3 border-bottom pb-3">
                <div class="d-flex align-items-center"><img src="${item.image}" width="70" class="me-3 rounded border">
                <div><h6 class="mb-1 fw-bold">${item.name}</h6><small class="text-danger fw-bold fs-6">${new Intl.NumberFormat('vi-VN').format(item.price)} đ</small></div></div>
                <div class="d-flex align-items-center"><span class="mx-3 fw-bold border px-3 py-1 bg-light">x${item.quantity}</span>
                <button class="btn btn-sm btn-outline-danger" onclick="removeItem(${index})"><i class="bi bi-trash"></i></button></div>
            </div>`;
    });
    document.getElementById('cartTotal').innerText = new Intl.NumberFormat('vi-VN').format(total) + ' đ';
};

window.removeItem = function(index) {
    itemIndexToRemove = index; 
    const removeModal = new bootstrap.Modal(document.getElementById('removeCartItemModal'));
    removeModal.show(); 
};

document.getElementById('btnConfirmRemoveCart')?.addEventListener('click', () => {
    if (itemIndexToRemove !== null) {
        const nameRemoved = cart[itemIndexToRemove].name;
        cart.splice(itemIndexToRemove, 1); 
        localStorage.setItem('techstoreCart', JSON.stringify(cart));
        syncCartToCloud(); renderCart(); updateCartCount();
        showToast(`Đã gỡ ${nameRemoved} khỏi giỏ hàng!`, false); 
        itemIndexToRemove = null; 
    }
    bootstrap.Modal.getInstance(document.getElementById('removeCartItemModal')).hide();
});

updateCartCount();

// Hệ thống thanh toán Napas VietQR
const SHOP_BANK_BIN = "970422", SHOP_BANK_ACC = "0704874214", SHOP_ACC_NAME = "CONG TY TNHH MTV GG TECHNOLOGY";
let currentPaymentMethod = "VietQR", currentOrderId = "", currentOrderTotal = 0;

window.processCheckout = function() {
    if (cart.length === 0) return showToast("Giỏ hàng đang trống!", false);
    if (!currentLoggedUser) return showToast("Vui lòng đăng nhập để thanh toán!", false);
    currentOrderTotal = 0; cart.forEach(i => currentOrderTotal += (i.price * i.quantity));
    currentOrderId = "DH" + Math.floor(100000 + Math.random() * 900000);
    document.getElementById('checkoutModalTotal').innerText = new Intl.NumberFormat('vi-VN').format(currentOrderTotal) + ' đ';
    document.getElementById('vietQrMemo').innerText = currentOrderId;
    const memo = `Thanh toan ${currentOrderId}`;
    document.getElementById('vietQrImage').src = `https://img.vietqr.io/image/${SHOP_BANK_BIN}-${SHOP_BANK_ACC}-compact2.png?amount=${currentOrderTotal}&addInfo=${encodeURIComponent(memo)}&accountName=${encodeURIComponent(SHOP_ACC_NAME)}`;
    new bootstrap.Modal(document.getElementById('checkoutModal')).show();
};

window.switchPaymentMethod = function(method) {
    if (method === 'vietqr') {
        document.getElementById('payment-vietqr').classList.remove('d-none'); document.getElementById('payment-card').classList.add('d-none');
        document.getElementById('radioQR').checked = true; currentPaymentMethod = "VietQR";
    } else {
        document.getElementById('payment-vietqr').classList.add('d-none'); document.getElementById('payment-card').classList.remove('d-none');
        document.getElementById('radioCard').checked = true; currentPaymentMethod = "Thẻ quốc tế";
    }
};

document.getElementById('cardNumber')?.addEventListener('input', e => e.target.value = e.target.value.replace(/[^\d]/g, '').replace(/(.{4})/g, '$1 ').trim());
document.getElementById('cardExpiry')?.addEventListener('input', e => e.target.value = e.target.value.replace(/[^\d]/g, '').replace(/^(\d{2})/, '$1/').trim());

document.getElementById('btnConfirmPayment')?.addEventListener('click', async () => {
    try {
        await addDoc(collection(db, "orders"), {
            orderId: currentOrderId, userId: currentLoggedUser.uid, userEmail: currentLoggedUser.email,
            items: cart, totalAmount: currentOrderTotal, paymentMethod: currentPaymentMethod, status: "Đã thanh toán", createdAt: new Date()
        });
        showToast(`Thanh toán thành công đơn hàng ${currentOrderId}!`);
        cart = []; localStorage.removeItem('techstoreCart'); syncCartToCloud(); updateCartCount();
        bootstrap.Modal.getInstance(document.getElementById('checkoutModal')).hide();
        showView('home'); resetPayment();
    } catch (error) { showToast("Lỗi hệ thống khi thanh toán!", false); }
});

window.resetPayment = function() { ['cardHolder', 'cardNumber', 'cardExpiry', 'cardCvv'].forEach(id => { if(document.getElementById(id)) document.getElementById(id).value = ''; }); };

// Khôi phục trạng thái F5
const lastView = localStorage.getItem('lastView') || 'home';
if (lastView === 'products') {
    const lastCat = localStorage.getItem('lastCategory'); if (lastCat) loadCategory(lastCat); else showView('home');
} else if (lastView === 'product-detail') {
    const lastId = localStorage.getItem('lastProductId'); if (lastId) showProductDetail(lastId); else showView('home');
} else { showView(lastView); }