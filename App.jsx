
import React, { useEffect, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";

const API = "http://localhost:5001/api";

const categories = ["Fashion", "Electronics", "Beauty", "Home Decor"];

const productImages = {
  "smart watch": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
  "smartwatch": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
  "headphones": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
  "laptop": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600",
  "smartphone": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600",
  "mobile": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600",
  "camera": "https://images.unsplash.com/photo-1516039478161-7bdbdc0a8b25?w=600",
  "shoes": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
  "sneakers": "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600",
  "handbag": "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600",
  "sunglasses": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600",
  "perfume": "https://images.unsplash.com/photo-1541643600914-78b084683601?w=600",
  "lipstick": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600",
  "makeup": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600",
  "lamp": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600",
  "vase": "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=600",
  "sofa": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600",
  "chair": "https://images.unsplash.com/photo-1503602642458-232111445657?w=600"
};

const categoryImages = {
  Fashion: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=700",
  Electronics: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=700",
  Beauty: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=700",
  "Home Decor": "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=700"
};

// Normalize category names from database
function normalizeCategory(value) {
  const text = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ");

  if (
    ["fashion", "clothing", "apparel", "clothes"].includes(text)
  ) return "Fashion";

  if (
    ["electronics", "electronic", "gadgets", "technology"].includes(text)
  ) return "Electronics";

  if (
    ["beauty", "cosmetics", "cosmetic", "skincare", "skin care"].includes(text)
  ) return "Beauty";

  if (
    ["home decor", "home", "homedecor", "home & decor",
      "home decoration", "home furnishing", "furniture"].includes(text)
  ) return "Home Decor";

  return text;
}

function getImage(product) {
  const name = String(product.name || "").toLowerCase();

  const keys = Object.keys(productImages).sort(
    (a, b) => b.length - a.length
  );

  const match = keys.find(key => name.includes(key));

  if (match) return productImages[match];

  const category = normalizeCategory(
    product.category || product.category_name
  );

  const image = product.image || product.image_url;

  if (image && /^https?:\/\//i.test(image)) return image;

  return categoryImages[category] || categoryImages.Fashion;
}

function money(value) {
  return "₹" + Number(value || 0).toLocaleString("en-IN");
}

async function request(path, options = {}) {
  const token = localStorage.getItem("token");

  const response = await fetch(API + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || data.error || "Request failed");
  }

  return data;
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState("home");

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cart")) || [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [authMode, setAuthMode] = useState("login");
  const [auth, setAuth] = useState({
    name: "",
    email: "",
    password: ""
  });

  const emptyProduct = {
    name: "",
    description: "",
    category: "Fashion",
    price: "",
    stock: "",
    image: ""
  };

  const [form, setForm] = useState(emptyProduct);
  const [editId, setEditId] = useState(null);

  const isAdmin = user?.role === "admin";

  async function loadProducts() {
    try {
      setLoading(true);

      const data = await request("/products");

      const list = Array.isArray(data)
        ? data
        : data.products || data.data || [];

      setProducts(list);
    } catch (err) {
      setMessage("Products load aagala: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  // CORRECTED CATEGORY AND SEARCH FILTER

  const filteredProducts = products.filter(product => {
    const term = search.trim().toLowerCase();

    const productCategory = normalizeCategory(
      product.category || product.category_name
    );

    const selectedCategory = normalizeCategory(category);

    const matchesCategory =
      category === "All" ||
      productCategory === selectedCategory;

    const matchesSearch = [
      product.name,
      product.category,
      product.category_name,
      product.description
    ].some(value =>
      String(value || "").toLowerCase().includes(term)
    );

    return matchesCategory && matchesSearch;
  });

  function goHome() {
    setPage("home");
    setSearch("");
    setCategory("All");
  }

  function selectCategory(value) {
    setCategory(value);
    setSearch("");
    setPage("home");
  }

  function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);

    if (
      product.stock != null &&
      Number(existing?.quantity || 0) >= Number(product.stock)
    ) {
      setMessage("Stock limit reached");
      return;
    }

    setCart(previous => {
      const found = previous.find(item => item.id === product.id);

      if (found) {
        return previous.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { ...product, quantity: 1 }];
    });

    setMessage(product.name + " added to cart");
  }

  function changeQuantity(id, change) {
    setCart(previous =>
      previous
        .map(item => {
          if (item.id !== id) return item;

          const quantity = item.quantity + change;

          if (
            item.stock != null &&
            quantity > Number(item.stock)
          ) return item;

          return { ...item, quantity };
        })
        .filter(item => item.quantity > 0)
    );
  }

  function removeCart(id) {
    setCart(previous =>
      previous.filter(item => item.id !== id)
    );
  }

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity, 0
  );

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity, 0
  );

  // AUTHENTICATION

  async function handleAuth(e) {
    e.preventDefault();

    try {
      const data = await request("/auth/" + authMode, {
        method: "POST",
        body: JSON.stringify(auth)
      });

      if (authMode === "register" && !data.token) {
        setMessage("Registration successful. Login pannu.");
        setAuthMode("login");
        return;
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid login response");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setUser(data.user);
      setAuth({ name: "", email: "", password: "" });
      setPage("home");
      setMessage("Login successful");
    } catch (err) {
      setMessage(err.message);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setPage("home");
    setMessage("Logged out successfully");
  }

  // ORDERS

  async function placeOrder() {
    if (!user) {
      setPage("auth");
      setMessage("First login pannu");
      return;
    }

    if (!cart.length) return;

    try {
      await request("/orders", {
        method: "POST",
        body: JSON.stringify({
          items: cart.map(item => ({
            product_id: item.id,
            quantity: item.quantity
          }))
        })
      });

      setCart([]);
      setMessage("Order placed successfully");
      await loadOrders(false);
      loadProducts();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function loadOrders(all = false) {
    try {
      const data = await request(
        all ? "/orders/all" : "/orders/my"
      );

      setOrders(
        Array.isArray(data) ? data : data.orders || []
      );

      setPage(all ? "adminOrders" : "orders");
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function updateStatus(id, status) {
    try {
      await request(`/orders/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status })
      });

      setMessage("Order status updated");
      loadOrders(true);
    } catch (err) {
      setMessage(err.message);
    }
  }

  // ADMIN PRODUCT MANAGEMENT

  async function saveProduct(e) {
    e.preventDefault();

    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock)
      };

      await request(
        editId ? `/products/${editId}` : "/products",
        {
          method: editId ? "PUT" : "POST",
          body: JSON.stringify(payload)
        }
      );

      setMessage(editId ? "Product updated" : "Product added");

      setForm(emptyProduct);
      setEditId(null);
      loadProducts();
    } catch (err) {
      setMessage(err.message);
    }
  }

  function editProduct(product) {
    setEditId(product.id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      category: normalizeCategory(
        product.category || product.category_name
      ),
      price: product.price || "",
      stock: product.stock ?? 0,
      image: product.image || product.image_url || ""
    });

    setPage("admin");
    window.scrollTo(0, 0);
  }

  async function deleteProduct(id) {
    if (!window.confirm("Delete this product?")) return;

    try {
      await request(`/products/${id}`, {
        method: "DELETE"
      });

      setMessage("Product deleted");
      loadProducts();
    } catch (err) {
      setMessage(err.message);
    }
  }

  function fixImage(product) {
    const name = String(product.name || "").toLowerCase();

    const key = Object.keys(productImages).find(
      item => name.includes(item)
    );

    if (!key) {
      setMessage("Edit product and enter image URL");
      editProduct(product);
      return;
    }

    setEditId(product.id);

    setForm({
      name: product.name,
      description: product.description || "",
      category: normalizeCategory(
        product.category || product.category_name
      ),
      price: product.price,
      stock: product.stock ?? 10,
      image: productImages[key]
    });

    setPage("admin");
    window.scrollTo(0, 0);
  }

  function productCard(product) {
    return (
      <div className="kx-product" key={product.id}>
        <img
          className="kx-product-img"
          src={getImage(product)}
          alt={product.name}
          onError={e => {
            e.currentTarget.onerror = null;

            const cat = normalizeCategory(
              product.category || product.category_name
            );

            e.currentTarget.src =
              categoryImages[cat] || categoryImages.Fashion;
          }}
        />

        <div className="kx-product-body">
          <span className="kx-category-label">
            {product.category || product.category_name}
          </span>

          <h3>{product.name}</h3>

          <p className="kx-description">
            {product.description || "Premium collection"}
          </p>

          <div className="kx-price">
            {money(product.price)}
          </div>

          <button
            className="kx-btn"
            disabled={
              product.stock != null &&
              Number(product.stock) <= 0
            }
            onClick={() => addToCart(product)}
          >
            {product.stock != null &&
            Number(product.stock) <= 0
              ? "Out of stock"
              : "Add to Cart"}
          </button>

          {isAdmin && (
            <div className="kx-actions">
              <button onClick={() => editProduct(product)}>Edit</button>
              <button onClick={() => fixImage(product)}>Fix Image</button>
              <button onClick={() => deleteProduct(product.id)}>Delete</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="kx-app">

      {/* NAVBAR */}

      <nav className="kx-nav">
        <div className="kx-logo" onClick={goHome}>KOBXIO</div>

        <div className="kx-nav-links">
          <button onClick={goHome}>Home</button>

          <button onClick={() => {
            setPage("home");
            setCategory("All");
            setSearch("");
            setTimeout(() => {
              document.getElementById("curated")
                ?.scrollIntoView({ behavior: "smooth" });
            }, 100);
          }}>Shop</button>

          <button onClick={() => setPage("cart")}>
            Cart ({cartCount})
          </button>

          {user ? (
            <>
              <button onClick={() => loadOrders(false)}>My Orders</button>

              {isAdmin && (
                <button onClick={() => setPage("admin")}>Admin</button>
              )}

              <button onClick={logout}>Logout</button>
            </>
          ) : (
            <button onClick={() => {
              setAuthMode("login");
              setPage("auth");
            }}>Login</button>
          )}
        </div>
      </nav>

      {message && <div className="kx-toast">{message}</div>}

      {/* HOME */}

      {page === "home" && (
        <>
          <section className="kx-hero">
            <div className="kx-hero-content">
              <p className="kx-eyebrow">THE KOBXIO COLLECTION</p>
              <h1>Everyday Luxury</h1>

              <p>
                Discover fashion, electronics, beauty
                and home essentials.
              </p>

              <button
                className="kx-btn"
                onClick={() =>
                  document.getElementById("curated")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Shop Collection
              </button>
            </div>
          </section>

          <main className="kx-container">
            <h2>Shop by Category</h2>

            <div className="kx-categories">
              {categories.map(cat => (
                <button
                  key={cat}
                  className="kx-category"
                  onClick={() => {
                    selectCategory(cat);
                    setTimeout(() => {
                      document.getElementById("curated")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }, 100);
                  }}
                >
                  <img src={categoryImages[cat]} alt={cat} />
                  <span>{cat}</span>
                </button>
              ))}
            </div>

            <section id="curated">
              <h2>Curated Products</h2>

              <div className="kx-filter">
                <input
                  className="form-control"
                  placeholder="Search products..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

                <select
                  className="form-select"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="All">All Categories</option>

                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                <button
                  className="kx-btn"
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                  }}
                >
                  Clear
                </button>
              </div>

              <p>{filteredProducts.length} products found</p>

              {loading ? (
                <p>Loading products...</p>
              ) : filteredProducts.length > 0 ? (
                <div className="kx-products">
                  {filteredProducts.map(productCard)}
                </div>
              ) : (
                <p>
                  No products found in this category.
                  Try another category or check your product data.
                </p>
              )}
            </section>
          </main>
        </>
      )}

      {/* LOGIN / REGISTER */}

      {page === "auth" && (
        <main className="kx-container">
          <form className="kx-panel" onSubmit={handleAuth}>
            <h2>{authMode === "login" ? "Login" : "Register"}</h2>

            {authMode === "register" && (
              <input
                className="form-control"
                placeholder="Full name"
                required
                value={auth.name}
                onChange={e => setAuth({ ...auth, name: e.target.value })}
              />
            )}

            <input
              className="form-control"
              type="email"
              placeholder="Email"
              required
              value={auth.email}
              onChange={e => setAuth({ ...auth, email: e.target.value })}
            />

            <input
              className="form-control"
              type="password"
              placeholder="Password"
              required
              value={auth.password}
              onChange={e => setAuth({ ...auth, password: e.target.value })}
            />

            <button className="kx-btn" type="submit">
              {authMode === "login" ? "Login" : "Register"}
            </button>

            <button
              type="button"
              className="kx-link"
              onClick={() =>
                setAuthMode(authMode === "login" ? "register" : "login")
              }
            >
              {authMode === "login"
                ? "New user? Register"
                : "Already registered? Login"}
            </button>
          </form>
        </main>
      )}

      {/* CART */}

      {page === "cart" && (
        <main className="kx-container">
          <h2>Shopping Cart</h2>

          {!cart.length && <p>Cart is empty.</p>}

          {cart.map(item => (
            <div className="kx-cart-row" key={item.id}>
              <img src={getImage(item)} alt={item.name} />

              <div>
                <h3>{item.name}</h3>
                <p>{money(item.price)}</p>

                <div className="kx-actions">
                  <button onClick={() => changeQuantity(item.id, -1)}>−</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => changeQuantity(item.id, 1)}>+</button>
                  <button onClick={() => removeCart(item.id)}>Remove</button>
                </div>
              </div>
            </div>
          ))}

          {cart.length > 0 && (
            <>
              <h2>Total: {money(total)}</h2>
              <button className="kx-btn" onClick={placeOrder}>
                Place Order
              </button>
            </>
          )}
        </main>
      )}

      {/* ADMIN */}

      {page === "admin" && isAdmin && (
        <main className="kx-container">
          <h2>Admin Dashboard</h2>

          <button className="kx-btn" onClick={() => loadOrders(true)}>
            View All Orders
          </button>

          <form className="kx-panel" onSubmit={saveProduct}>
            <h2>{editId ? "Edit Product" : "Add Product"}</h2>

            <input
              className="form-control"
              placeholder="Product name"
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />

            <textarea
              className="form-control"
              placeholder="Description"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />

            <select
              className="form-select"
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <input
              className="form-control"
              type="number"
              min="0"
              placeholder="Price"
              required
              value={form.price}
              onChange={e => setForm({ ...form, price: e.target.value })}
            />

            <input
              className="form-control"
              type="number"
              min="0"
              placeholder="Stock"
              required
              value={form.stock}
              onChange={e => setForm({ ...form, stock: e.target.value })}
            />

            <input
              className="form-control"
              placeholder="Image URL"
              required
              value={form.image}
              onChange={e => setForm({ ...form, image: e.target.value })}
            />

            <button className="kx-btn" type="submit">
              {editId ? "Update Product" : "Add Product"}
            </button>

            <button
              type="button"
              className="kx-link"
              onClick={() => {
                setEditId(null);
                setForm(emptyProduct);
              }}
            >
              Clear Form
            </button>
          </form>

          <h2>Manage Products</h2>

          <div className="kx-products">
            {products.map(productCard)}
          </div>
        </main>
      )}

      {/* ORDERS */}

      {(page === "orders" || page === "adminOrders") && (
        <main className="kx-container">
          <h2>{page === "adminOrders" ? "All Orders" : "My Orders"}</h2>

          {!orders.length && <p>No orders found.</p>}

          {orders.map(order => (
            <div className="kx-panel" key={order.id}>
              <h3>Order #{order.id}</h3>

              <p>
                Total: {money(order.total_amount ?? order.total)}
              </p>

              <p>Status: {order.status}</p>

              {page === "adminOrders" && isAdmin && (
                <select
                  className="form-select"
                  value={order.status || "Pending"}
                  onChange={e => updateStatus(order.id, e.target.value)}
                >
                  <option>Pending</option>
                  <option>Shipped</option>
                  <option>Delivered</option>
                  <option>Cancelled</option>
                </select>
              )}
            </div>
          ))}
        </main>
      )}

      <footer className="kx-footer">
        © 2026 KOBXIO — Premium Shopping
      </footer>
    </div>
  );
}
