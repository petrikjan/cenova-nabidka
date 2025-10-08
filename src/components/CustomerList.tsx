import { useState, useEffect } from "react";
import type { Customer } from "../types";
import { customersAPI } from "../api/database";

const CustomerList = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);

  // View toggle - výchozí nastavení podle velikosti obrazovky nebo uložené preference
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
    ico: "",
    dic: "",
  });

  // Detekce změny velikosti obrazovky
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setViewMode(mobile ? "cards" : "list");
    };

    // Spusť při prvním načtení
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Funkce pro změnu view mode (bez ukládání preference)
  const handleViewModeChange = (mode: "cards" | "list") => {
    setViewMode(mode);
  };

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const customers = await customersAPI.getAll();
        setCustomers(customers);
      } catch (error) {
        console.error("Error loading customers:", error);
        setCustomers([]);
      }
    };

    loadCustomers();
  }, []);

  const handleAddCustomer = async () => {
    if (newCustomer.name && newCustomer.address) {
      try {
        const addedCustomer = await customersAPI.add(newCustomer);
        setCustomers([...customers, addedCustomer]);
        setNewCustomer({
          name: "",
          address: "",
          phone: "",
          email: "",
          ico: "",
          dic: "",
        });
        setShowAddForm(false);
      } catch (error) {
        console.error("Error adding customer:", error);
        alert("Chyba při přidávání zákazníka");
      }
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    const customer = customers.find((customer) => customer.id === id);
    if (!customer) return;

    if (window.confirm(`Opravdu chcete smazat zákazníka "${customer.name}"?`)) {
      try {
        await customersAPI.delete(id);
        setCustomers(customers.filter((customer) => customer.id !== id));
      } catch (error) {
        console.error("Error deleting customer:", error);
        alert("Chyba při mazání zákazníka");
      }
    }
  };

  const startEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setShowAddForm(false);
  };

  const handleUpdateCustomer = async () => {
    if (editingCustomer && editingCustomer.name && editingCustomer.address) {
      try {
        const updatedCustomer = await customersAPI.update(editingCustomer.id, {
          name: editingCustomer.name,
          address: editingCustomer.address,
          phone: editingCustomer.phone || "",
          email: editingCustomer.email || "",
        });
        setCustomers(
          customers.map((c) =>
            c.id === editingCustomer.id ? updatedCustomer : c
          )
        );
        setEditingCustomer(null);
      } catch (error) {
        console.error("Error updating customer:", error);
        alert("Chyba při aktualizaci zákazníka");
      }
    }
  };

  const cancelEdit = () => {
    setEditingCustomer(null);
  };

  return (
    <div className="customer-list">
      <div className="customer-list-header">
        <h2>Seznam zákazníků</h2>
        <div className="header-actions">
          <div className="view-toggle">
            <button
              className={`btn ${
                viewMode === "cards" ? "btn-primary" : "btn-secondary"
              }`}
              onClick={() => handleViewModeChange("cards")}
              title="Zobrazit jako karty"
            >
              <i className="fas fa-th-large"></i>
            </button>
            <button
              className={`btn ${
                viewMode === "list" ? "btn-primary" : "btn-secondary"
              }`}
              onClick={() => handleViewModeChange("list")}
              title="Zobrazit jako seznam"
            >
              <i className="fas fa-list"></i>
            </button>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              setShowAddForm(!showAddForm);
              setEditingCustomer(null);
            }}
            disabled={!!editingCustomer}
          >
            {showAddForm ? "Zrušit" : "Přidat zákazníka"}
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="customer-form">
          <h3>Přidat nového zákazníka</h3>
          <div className="form-row">
            <div className="form-group">
              <input
                type="text"
                placeholder="Jméno zákazníka *"
                value={newCustomer.name}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, name: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <input
                type="text"
                placeholder="Telefón"
                value={newCustomer.phone}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, phone: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <textarea
                placeholder="Adresa *"
                value={newCustomer.address}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, address: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <input
                type="email"
                placeholder="E-mail"
                value={newCustomer.email}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, email: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <input
                type="text"
                placeholder="IČO"
                value={newCustomer.ico}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, ico: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <input
                type="text"
                placeholder="DIČ"
                value={newCustomer.dic}
                onChange={(e) =>
                  setNewCustomer({ ...newCustomer, dic: e.target.value })
                }
              />
            </div>
          </div>
          <button className="btn btn-success" onClick={handleAddCustomer}>
            Přidat zákazníka
          </button>
        </div>
      )}

      {editingCustomer && (
        <div className="customer-form">
          <h3>Upravit zákazníka</h3>
          <div className="form-row">
            <div className="form-group">
              <input
                type="text"
                placeholder="Jméno zákazníka *"
                value={editingCustomer.name}
                onChange={(e) =>
                  setEditingCustomer({
                    ...editingCustomer,
                    name: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-group">
              <input
                type="text"
                placeholder="Telefón"
                value={editingCustomer.phone || ""}
                onChange={(e) =>
                  setEditingCustomer({
                    ...editingCustomer,
                    phone: e.target.value,
                  })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <textarea
                placeholder="Adresa *"
                value={editingCustomer.address}
                onChange={(e) =>
                  setEditingCustomer({
                    ...editingCustomer,
                    address: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-group">
              <input
                type="email"
                placeholder="E-mail"
                value={editingCustomer.email || ""}
                onChange={(e) =>
                  setEditingCustomer({
                    ...editingCustomer,
                    email: e.target.value,
                  })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <input
                type="text"
                placeholder="IČO"
                value={editingCustomer.ico || ""}
                onChange={(e) =>
                  setEditingCustomer({
                    ...editingCustomer,
                    ico: e.target.value,
                  })
                }
              />
            </div>
            <div className="form-group">
              <input
                type="text"
                placeholder="DIČ"
                value={editingCustomer.dic || ""}
                onChange={(e) =>
                  setEditingCustomer({
                    ...editingCustomer,
                    dic: e.target.value,
                  })
                }
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-success" onClick={handleUpdateCustomer}>
              Uložit změny
            </button>
            <button className="btn btn-secondary" onClick={cancelEdit}>
              Zrušit
            </button>
          </div>
        </div>
      )}

      <div
        className={viewMode === "cards" ? "customers-cards" : "customers-list"}
      >
        {viewMode === "cards" ? (
          // Zobrazení jako karty
          <div className="cards-container">
            {customers.map((customer) => (
              <div key={customer.id} className="customer-card">
                <h3>{customer.name}</h3>
                <div className="customer-info">
                  <i className="fas fa-map-marker-alt"></i>
                  {customer.address}
                </div>
                {customer.phone && (
                  <div className="customer-info">
                    <i className="fas fa-phone"></i>
                    {customer.phone}
                  </div>
                )}
                {customer.email && (
                  <div className="customer-info">
                    <i className="fas fa-envelope"></i>
                    {customer.email}
                  </div>
                )}
                {customer.ico && (
                  <div className="customer-info">
                    <i className="fas fa-id-card"></i>
                    IČO: {customer.ico}
                  </div>
                )}
                {customer.dic && (
                  <div className="customer-info">
                    <i className="fas fa-id-badge"></i>
                    DIČ: {customer.dic}
                  </div>
                )}
                <div className="actions">
                  <button
                    className="btn btn-icon"
                    onClick={() => startEditCustomer(customer)}
                    title="Upravit zákazníka"
                  >
                    <i className="fas fa-edit text-primary"></i>
                  </button>
                  <button
                    className="btn btn-icon"
                    onClick={() => handleDeleteCustomer(customer.id)}
                    title="Smazat zákazníka"
                  >
                    <i className="fas fa-trash text-danger"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Zobrazení jako tabulka
          <div className="customer-table-container">
            <table className="customer-table">
              <thead>
                <tr>
                  <th>Jméno</th>
                  <th>Adresa</th>
                  <th>Telefón</th>
                  <th>E-mail</th>
                  <th>IČO</th>
                  <th>DIČ</th>
                  <th>Akce</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <strong>{customer.name}</strong>
                    </td>
                    <td>{customer.address}</td>
                    <td>{customer.phone || "-"}</td>
                    <td>{customer.email || "-"}</td>
                    <td>{customer.ico || "-"}</td>
                    <td>{customer.dic || "-"}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn btn-icon"
                          onClick={() => startEditCustomer(customer)}
                          title="Upravit zákazníka"
                        >
                          <i className="fas fa-edit text-primary"></i>
                        </button>
                        <button
                          className="btn btn-icon"
                          onClick={() => handleDeleteCustomer(customer.id)}
                          title="Smazat zákazníka"
                        >
                          <i className="fas fa-trash text-danger"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {customers.length === 0 && (
        <div className="empty-state">
          <p>Žádní zákazníci nejsou v databázi.</p>
          <button
            className="btn btn-primary"
            onClick={() => setShowAddForm(true)}
          >
            Přidat prvního zákazníka
          </button>
        </div>
      )}
    </div>
  );
};

export default CustomerList;
