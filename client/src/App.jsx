
import { useCallback, useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Common API request handler
  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("Invalid server response");
    }

    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  }, [token]);

  // Load all users
  const loadUsers = useCallback(async () => {
    try {
      const data = await request("/users");
      setUsers(data);
      setSelected([]);
    } catch (error) {
      setMessage(error.message);
    }
  }, [request]);

  // Fetch users after login
  useEffect(() => {
    if (!token) return;

    let ignore = false;

    async function fetchUsers() {
      try {
        const data = await request("/users");

        if (!ignore) {
          setUsers(data);
          setSelected([]);
        }
      } catch (error) {
        if (!ignore) {
          setMessage(error.message);
        }
      }
    }

    void fetchUsers();

    return () => {
      ignore = true;
    };
  }, [token, request]);

  // Register or login
  async function submitAuth(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const data = await request(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(form),
      });

      if (mode === "register") {
        setMessage(
          "Registration successful! Please check your email and click the verification link."
        );

        setMode("login");

        setForm({
          name: "",
          email: form.email,
          password: "",
        });
      } else {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setToken(data.token);
        setUser(data.user);
        setMessage("");
      }
    } catch (error) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setToken("");
      setUser(null);
      setUsers([]);
      setSelected([]);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Logout current user
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setUsers([]);
    setSelected([]);
    setMessage("");
  }

  // Perform block, unblock or delete operation
  async function performAction(action) {
    if (!selected.length) {
      setMessage("Please select at least one user.");
      return;
    }

    setActionLoading(true);

    try {
      const data = await request(`/users/${action}`, {
        method: "POST",
        body: JSON.stringify({ ids: selected }),
      });

      if (selected.includes(user?.id) && action !== "unblock") {
        logout();
        return;
      }

      setMessage(data.message);
      await loadUsers();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setActionLoading(false);
    }
  }

  // Delete all unverified users
  async function deleteUnverified() {
    setActionLoading(true);

    try {
      const data = await request("/users/unverified", {
        method: "DELETE",
      });

      if (user?.status === "unverified") {
        logout();
        return;
      }

      setMessage(data.message);
      await loadUsers();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setActionLoading(false);
    }
  }

  // Select or deselect one user
  function toggleUser(id) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  // Select or deselect all users
  function toggleAll() {
    setSelected((current) =>
      current.length === users.length
        ? []
        : users.map((item) => item.id)
    );
  }

  // Authentication screen
  if (!token) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <h2>User Management</h2>

          <p className="text-secondary">
            {mode === "login"
              ? "Sign in to your account"
              : "Create your account"}
          </p>

          <form onSubmit={submitAuth}>
            {mode === "register" && (
              <input
                className="form-control mb-3"
                placeholder="Full name"
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            )}

            <input
              className="form-control mb-3"
              type="email"
              placeholder="Email address"
              required
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />

            <input
              className="form-control mb-3"
              type="password"
              placeholder="Password"
              required
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />

            <button
              type="submit"
              className="btn btn-primary w-100"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Login"
                  : "Register"}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-link w-100 mt-2"
            onClick={() => {
              setMode((current) =>
                current === "login" ? "register" : "login"
              );
              setMessage("");
            }}
          >
            {mode === "login"
              ? "Create a new account"
              : "Already have an account? Login"}
          </button>

          {message && (
            <div className="alert alert-info mt-3" role="status">
              {message}
            </div>
          )}
        </div>
      </main>
    );
  }

  // User management dashboard
  return (
    <main className="container-fluid dashboard py-4 px-3 px-lg-5">
      <header className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">User Management</h2>
          <p className="text-secondary mb-0">
            Manage registered accounts
          </p>
        </div>

        <div className="d-flex align-items-center gap-3">
          <span>{user?.name}</span>

          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </header>

      <section className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex flex-wrap gap-2 mb-3">
            <button
              type="button"
              className="btn btn-danger"
              disabled={actionLoading}
              onClick={() => performAction("block")}
            >
              Block
            </button>

            <button
              type="button"
              className="btn btn-success"
              disabled={actionLoading}
              onClick={() => performAction("unblock")}
            >
              Unblock
            </button>

            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={actionLoading}
              onClick={() => performAction("delete")}
            >
              Delete
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary"
              disabled={actionLoading}
              onClick={deleteUnverified}
            >
              Delete unverified
            </button>

            <button
              type="button"
              className="btn btn-outline-primary ms-auto"
              disabled={actionLoading}
              onClick={loadUsers}
            >
              Refresh
            </button>
          </div>

          {message && (
            <div className="alert alert-info py-2" role="status">
              {message}
            </div>
          )}

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={
                        users.length > 0 &&
                        selected.length === users.length
                      }
                      onChange={toggleAll}
                      aria-label="Select all users"
                    />
                  </th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Last login</th>
                  <th>Registration date</th>
                </tr>
              </thead>

              <tbody>
                {users.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.includes(item.id)}
                        onChange={() => toggleUser(item.id)}
                        aria-label={`Select ${item.name}`}
                      />
                    </td>

                    <td>{item.name}</td>
                    <td>{item.email}</td>

                    <td>
                      <span
                        className={`badge ${item.status === "active"
                          ? "bg-success"
                          : item.status === "blocked"
                            ? "bg-danger"
                            : "bg-warning text-dark"
                          }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      {item.lastLogin
                        ? new Date(item.lastLogin).toLocaleString()
                        : "Never"}
                    </td>

                    <td>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan="6"
                      className="text-center text-secondary py-4"
                    >
                      No users found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}

export default App;
