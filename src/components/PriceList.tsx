import { useState, useEffect } from "react";
import type { PriceItem } from "../types";
import { priceItemsAPI } from "../api/database";

const PriceList = () => {
  const [priceItems, setPriceItems] = useState<PriceItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Všechny");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showAddForm, setShowAddForm] = useState(false);

  // Hook pro detekci velikosti obrazovky
  // const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);

  // View toggle - výchozí nastavení podle velikosti obrazovky nebo uložené preference
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [newItem, setNewItem] = useState<Omit<PriceItem, "id">>({
    name: "",
    description: "",
    price: 0,
    category: "",
    unit: "ks",
  });
  const [isNewCategory, setIsNewCategory] = useState(false);

  // Editace
  const [editingItem, setEditingItem] = useState<PriceItem | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);

  // Detekce změny velikosti obrazovky
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      // setIsMobile(mobile);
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
    const loadPriceItems = async () => {
      try {
        console.log("Loading price items from API...");
        const items = await priceItemsAPI.getAll();
        console.log("Loaded items:", items);

        setPriceItems(items);
      } catch (error) {
        console.error("Error loading price items:", error);
        setPriceItems([]);
      }
    };

    loadPriceItems();
  }, []);

  // Reset stránkování při změně filtru
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const existingCategories = Array.from(
    new Set(priceItems.map((item) => item.category))
  );
  const categories = ["Všechny", ...existingCategories];

  const filteredItems = priceItems
    .filter(
      (item) =>
        selectedCategory === "Všechny" || item.category === selectedCategory
    )
    .filter(
      (item) =>
        searchTerm === "" ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description &&
          item.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase())
    );

  // Stránkování
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedItems = filteredItems.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const handleItemsPerPageChange = (count: number) => {
    setItemsPerPage(count);
    setCurrentPage(1); // Reset na první stránku
  };

  const handleAddItem = async () => {
    if (newItem.name && newItem.price > 0 && newItem.category) {
      try {
        const addedItem = await priceItemsAPI.add(newItem);
        setPriceItems([...priceItems, addedItem]);
        setNewItem({
          name: "",
          description: "",
          price: 0,
          category: "",
          unit: "ks",
        });
        setIsNewCategory(false);
        setShowAddForm(false);
      } catch (error) {
        console.error("Error adding item:", error);
        alert("Chyba při přidávání položky");
      }
    }
  };

  const handleDeleteItem = async (id: string) => {
    const item = priceItems.find((item) => item.id === id);
    if (!item) return;

    if (window.confirm(`Opravdu chcete smazat položku "${item.name}"?`)) {
      try {
        await priceItemsAPI.delete(id);
        setPriceItems(priceItems.filter((item) => item.id !== id));
      } catch (error) {
        console.error("Error deleting item:", error);
        alert("Chyba při mazání položky");
      }
    }
  };

  const handleEditItem = (item: PriceItem) => {
    setEditingItem({ ...item });
    setShowEditForm(true);
    setShowAddForm(false);
  };

  const handleUpdateItem = async () => {
    if (
      editingItem &&
      editingItem.name &&
      editingItem.price > 0 &&
      editingItem.category &&
      editingItem.unit
    ) {
      try {
        await priceItemsAPI.update(editingItem.id, editingItem);
        setPriceItems(
          priceItems.map((item) =>
            item.id === editingItem.id ? editingItem : item
          )
        );
        setEditingItem(null);
        setShowEditForm(false);
      } catch (error) {
        console.error("Error updating item:", error);
        alert("Chyba při aktualizaci položky");
      }
    } else {
      alert("Vyplňte prosím všechna povinná pole");
    }
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
    setShowEditForm(false);
  };

  return (
    <div className="price-list">
      <div className="price-list-header">
        <h2>Ceník služeb</h2>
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
            onClick={() => setShowAddForm(!showAddForm)}
          >
            {showAddForm ? "Zrušit" : "Přidat položku"}
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="category-filter">
          <label>Kategorie: </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Výběr kategorie"
            title="Výběr kategorie"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="search-bar">
          <i className="fas fa-search"></i>
          <input
            type="text"
            placeholder="Vyhledat položky..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {showAddForm && (
        <div className="add-form">
          <h3>Přidat novou položku</h3>
          <div className="form-row">
            <input
              type="text"
              placeholder="Název služby"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
            />
            <div className="category-input-group">
              <div className="category-toggle">
                <label>
                  <input
                    type="radio"
                    name="categoryType"
                    checked={!isNewCategory}
                    onChange={() => setIsNewCategory(false)}
                  />
                  Existující kategorie
                </label>
                <label>
                  <input
                    type="radio"
                    name="categoryType"
                    checked={isNewCategory}
                    onChange={() => setIsNewCategory(true)}
                  />
                  Nová kategorie
                </label>
              </div>
              {isNewCategory ? (
                <input
                  type="text"
                  placeholder="Název nové kategorie"
                  value={newItem.category}
                  onChange={(e) =>
                    setNewItem({ ...newItem, category: e.target.value })
                  }
                />
              ) : (
                <select
                  value={newItem.category}
                  onChange={(e) =>
                    setNewItem({ ...newItem, category: e.target.value })
                  }
                  aria-label="Výběr kategorie"
                  title="Výběr kategorie"
                >
                  <option value="">Vyberte kategorii</option>
                  {existingCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div className="form-row">
            <input
              type="number"
              placeholder="Cena"
              value={newItem.price || ""}
              onChange={(e) =>
                setNewItem({ ...newItem, price: Number(e.target.value) })
              }
            />
            <input
              type="text"
              placeholder="Jednotka"
              value={newItem.unit}
              onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
            />
          </div>
          <textarea
            placeholder="Popis"
            value={newItem.description}
            onChange={(e) =>
              setNewItem({ ...newItem, description: e.target.value })
            }
          />
          <button className="btn btn-success" onClick={handleAddItem}>
            Přidat
          </button>
        </div>
      )}

      {showEditForm && editingItem && (
        <div className="add-form">
          <h3>Editovat položku</h3>
          <div className="form-row">
            <input
              type="text"
              placeholder="Název služby"
              value={editingItem.name}
              onChange={(e) =>
                setEditingItem({ ...editingItem, name: e.target.value })
              }
            />
            <div className="category-input-group">
              <select
                value={editingItem.category}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, category: e.target.value })
                }
                aria-label="Výběr kategorie"
                title="Výběr kategorie"
              >
                <option value="">Vyberte kategorii</option>
                {existingCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <input
              type="number"
              placeholder="Cena"
              value={editingItem.price || ""}
              onChange={(e) =>
                setEditingItem({
                  ...editingItem,
                  price: Number(e.target.value),
                })
              }
            />
            <input
              type="text"
              placeholder="Jednotka"
              value={editingItem.unit}
              onChange={(e) =>
                setEditingItem({ ...editingItem, unit: e.target.value })
              }
            />
          </div>
          <textarea
            placeholder="Popis"
            value={editingItem.description}
            onChange={(e) =>
              setEditingItem({ ...editingItem, description: e.target.value })
            }
          />
          <div className="form-actions">
            <button className="btn btn-success" onClick={handleUpdateItem}>
              Uložit změny
            </button>
            <button className="btn btn-secondary" onClick={handleCancelEdit}>
              Zrušit
            </button>
          </div>
        </div>
      )}

      {/* Stránkování nahoře */}
      <div className="pagination-info">
        <span>
          Zobrazeno {startIndex + 1}-
          {Math.min(startIndex + itemsPerPage, filteredItems.length)} z{" "}
          {filteredItems.length} položek
        </span>
        <div className="items-per-page">
          <label>Položek na stránku:</label>
          <select
            value={itemsPerPage}
            onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
            title="Počet položek na stránku"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      <div
        className={viewMode === "cards" ? "price-items" : "price-items-list"}
      >
        {viewMode === "cards" ? (
          // Zobrazení jako karty
          paginatedItems.map((item) => (
            <div key={item.id} className="price-item">
              <div className="item-header">
                <h3>{item.name}</h3>
                <div className="action-buttons">
                  <button
                    className="btn btn-icon"
                    onClick={() => handleEditItem(item)}
                    title="Editovat položku"
                  >
                    <i className="fas fa-edit text-primary"></i>
                  </button>
                  <button
                    className="btn btn-icon"
                    onClick={() => handleDeleteItem(item.id)}
                    title="Smazat položku"
                  >
                    <i className="fas fa-trash text-danger"></i>
                  </button>
                </div>
              </div>
              <p className="item-description">{item.description}</p>
              <div className="item-details">
                <span className="price">
                  {item.price.toLocaleString("cs-CZ")} Kč
                </span>
                <span className="unit">za {item.unit}</span>
                <span className="category">{item.category}</span>
              </div>
            </div>
          ))
        ) : (
          // Zobrazení jako seznam (tabulka)
          <div className="price-table-container">
            <table className="price-table">
              <thead>
                <tr>
                  <th>Název</th>
                  <th>Popis</th>
                  <th>Cena</th>
                  <th>Jednotka</th>
                  <th>Kategorie</th>
                  <th>Akce</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                    </td>
                    <td>{item.description}</td>
                    <td className="price-cell">
                      {item.price.toLocaleString("cs-CZ")} Kč
                    </td>
                    <td>{item.unit}</td>
                    <td>
                      <span className="category-badge">{item.category}</span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn btn-icon"
                          onClick={() => handleEditItem(item)}
                          title="Editovat položku"
                        >
                          <i className="fas fa-edit text-primary"></i>
                        </button>
                        <button
                          className="btn btn-icon"
                          onClick={() => handleDeleteItem(item.id)}
                          title="Smazat položku"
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

      {/* Navigace stránkování dole */}
      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            className="btn btn-secondary"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            title="Předchozí stránka"
          >
            <i className="fas fa-chevron-left"></i> Předchozí
          </button>

          <div className="pagination-numbers">
            {(() => {
              const renderPageNumbers = () => {
                const pages = [];
                const maxVisiblePages = 10;

                if (totalPages <= maxVisiblePages) {
                  // Zobraz všechny stránky pokud je jich málo
                  for (let i = 1; i <= totalPages; i++) {
                    pages.push(
                      <button
                        key={i}
                        className={`btn ${
                          i === currentPage ? "btn-primary" : "btn-secondary"
                        }`}
                        onClick={() => setCurrentPage(i)}
                        title={`Stránka ${i}`}
                      >
                        {i}
                      </button>
                    );
                  }
                } else {
                  // Inteligentní stránkování s ...
                  const showFirst = currentPage <= 6;
                  const showLast = currentPage >= totalPages - 5;

                  if (showFirst) {
                    // Zobraz první stránky
                    for (let i = 1; i <= 8; i++) {
                      pages.push(
                        <button
                          key={i}
                          className={`btn ${
                            i === currentPage ? "btn-primary" : "btn-secondary"
                          }`}
                          onClick={() => setCurrentPage(i)}
                          title={`Stránka ${i}`}
                        >
                          {i}
                        </button>
                      );
                    }
                    pages.push(
                      <span key="ellipsis1" className="pagination-ellipsis">
                        ...
                      </span>
                    );
                    pages.push(
                      <button
                        key={totalPages}
                        className="btn btn-secondary"
                        onClick={() => setCurrentPage(totalPages)}
                        title={`Stránka ${totalPages}`}
                      >
                        {totalPages}
                      </button>
                    );
                  } else if (showLast) {
                    // Zobraz poslední stránky
                    pages.push(
                      <button
                        key={1}
                        className="btn btn-secondary"
                        onClick={() => setCurrentPage(1)}
                        title="Stránka 1"
                      >
                        1
                      </button>
                    );
                    pages.push(
                      <span key="ellipsis2" className="pagination-ellipsis">
                        ...
                      </span>
                    );
                    for (let i = totalPages - 7; i <= totalPages; i++) {
                      pages.push(
                        <button
                          key={i}
                          className={`btn ${
                            i === currentPage ? "btn-primary" : "btn-secondary"
                          }`}
                          onClick={() => setCurrentPage(i)}
                          title={`Stránka ${i}`}
                        >
                          {i}
                        </button>
                      );
                    }
                  } else {
                    // Zobraz střední část
                    pages.push(
                      <button
                        key={1}
                        className="btn btn-secondary"
                        onClick={() => setCurrentPage(1)}
                        title="Stránka 1"
                      >
                        1
                      </button>
                    );
                    pages.push(
                      <span key="ellipsis3" className="pagination-ellipsis">
                        ...
                      </span>
                    );

                    for (let i = currentPage - 3; i <= currentPage + 3; i++) {
                      pages.push(
                        <button
                          key={i}
                          className={`btn ${
                            i === currentPage ? "btn-primary" : "btn-secondary"
                          }`}
                          onClick={() => setCurrentPage(i)}
                          title={`Stránka ${i}`}
                        >
                          {i}
                        </button>
                      );
                    }

                    pages.push(
                      <span key="ellipsis4" className="pagination-ellipsis">
                        ...
                      </span>
                    );
                    pages.push(
                      <button
                        key={totalPages}
                        className="btn btn-secondary"
                        onClick={() => setCurrentPage(totalPages)}
                        title={`Stránka ${totalPages}`}
                      >
                        {totalPages}
                      </button>
                    );
                  }
                }
                return pages;
              };

              return renderPageNumbers();
            })()}
          </div>

          <button
            className="btn btn-secondary"
            onClick={() =>
              setCurrentPage(Math.min(totalPages, currentPage + 1))
            }
            disabled={currentPage === totalPages}
            title="Následující stránka"
          >
            Následující <i className="fas fa-chevron-right"></i>
          </button>
        </div>
      )}
    </div>
  );
};

export default PriceList;
