import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import type { PriceItem, Quote, QuoteItem } from "../types";
import { priceItemsAPI, quotesAPI, customersAPI } from "../api/database";
import CustomerSelector from "./CustomerSelector";
import { generatePDF } from "../utils/pdfGenerator";
import { printQuote } from "../utils/quoteRenderer";

const QuoteCreator = () => {
  const navigate = useNavigate();
  const [priceItems, setPriceItems] = useState<PriceItem[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [quote, setQuote] = useState({
    quoteNumber: "",
    title: "",
    customerName: "",
    customerAddress: "",
    customerPhone: "",
    customerEmail: "",
    customerIco: "",
    customerDic: "",
    validUntil: "",
  });
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([]);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customItem, setCustomItem] = useState({
    customName: "",
    description: "",
    quantity: 1,
    unitPrice: 0,
  });
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("Všechny");
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [saveCustomer, setSaveCustomer] = useState(false);

  // Stránkování pro položky ceníku
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // View toggle pro ceník - výchozí nastavení podle velikosti obrazovky nebo uložené preference
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Detekce změny velikosti obrazovky
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setViewMode(mobile ? "grid" : "table");
    };

    // Spusť při prvním načtení
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Reset stránkování při změně filtru
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  // Funkce pro generování čísla nabídky
  const generateQuoteNumber = async () => {
    try {
      const quotes = await quotesAPI.getAll();
      if (quotes.length === 0) {
        return "2025-001";
      }

      // Najdi nejvyšší číslo nabídky
      const numbers = quotes
        .map((q) => q.quoteNumber || "")
        .filter((num) => num.match(/^\d{4}-\d{3}$/))
        .map((num) => parseInt(num.split("-")[1]))
        .filter((num) => !isNaN(num));

      const maxNumber = Math.max(...numbers, 0);
      const nextNumber = (maxNumber + 1).toString().padStart(3, "0");
      return `2025-${nextNumber}`;
    } catch (error) {
      console.error("Error generating quote number:", error);
      return `2025-001`;
    }
  };

  const cancelEditing = () => {
    const confirmed = window.confirm(
      "Opravdu chcete zrušit editaci nabídky? Všechny neuložené změny budou ztraceny."
    );
    if (confirmed) {
      // Odstranit localStorage pokud existuje
      localStorage.removeItem("editingQuote");
      // Spustit event pro aktualizaci navigace
      window.dispatchEvent(new Event("editingQuoteChanged"));
      // Přesměrovat na seznam nabídek
      navigate("/");
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        console.log("QuoteCreator: Loading price items from API...");
        const items = await priceItemsAPI.getAll();
        console.log("QuoteCreator: Loaded items:", items);
        setPriceItems(items);

        // Pokud se nejedná o editaci, vygeneruj číslo nabídky
        const editingQuote = localStorage.getItem("editingQuote");
        if (!editingQuote) {
          const quoteNumber = await generateQuoteNumber();
          setQuote((prev) => ({ ...prev, quoteNumber }));
        }
      } catch (error) {
        console.error("QuoteCreator: Error loading price items:", error);
        setPriceItems([]);
      }
    };

    loadData();

    // Zkontrolovat, zda se edituje existující nabídka
    const editingQuote = localStorage.getItem("editingQuote");
    if (editingQuote) {
      const quoteData = JSON.parse(editingQuote);
      setEditingQuoteId(quoteData.id);
      setQuote({
        quoteNumber: quoteData.quoteNumber || "",
        title: quoteData.title,
        customerName: quoteData.customerName,
        customerAddress: quoteData.customerAddress || "",
        customerPhone: quoteData.customerPhone || "",
        customerEmail: quoteData.customerEmail || "",
        customerIco: quoteData.customerIco || "",
        customerDic: quoteData.customerDic || "",
        validUntil: quoteData.validUntil
          ? new Date(quoteData.validUntil).toISOString().split("T")[0]
          : "",
      });
      setQuoteItems(quoteData.items);
      localStorage.removeItem("editingQuote");
      // Spustit event pro aktualizaci navigace
      window.dispatchEvent(new Event("editingQuoteChanged"));
    }

    // Zkontrolovat šablonu pro novou nabídku
    const newQuoteTemplate = localStorage.getItem("newQuoteTemplate");
    if (newQuoteTemplate) {
      const templateData = JSON.parse(newQuoteTemplate);
      setQuote((prev) => ({
        ...prev,
        title: templateData.title,
        customerName: templateData.customerName,
        customerAddress: templateData.customerAddress || "",
        customerPhone: templateData.customerPhone || "",
        customerEmail: templateData.customerEmail || "",
        customerIco: templateData.customerIco || "",
        customerDic: templateData.customerDic || "",
        validUntil: templateData.validUntil || "",
      }));
      localStorage.removeItem("newQuoteTemplate");
    }
  }, []);

  // Funkce pro změnu view mode (bez ukládání preference)
  const handleViewModeChange = (mode: "grid" | "table") => {
    setViewMode(mode);
  };

  const addItemFromPriceList = (priceItem: PriceItem) => {
    const newQuoteItem: QuoteItem = {
      priceItemId: priceItem.id,
      customName: priceItem.name,
      description: priceItem.description,
      quantity: 1,
      unitPrice: priceItem.price,
      totalPrice: priceItem.price,
    };
    setQuoteItems([...quoteItems, newQuoteItem]);
  };

  const addCustomItem = () => {
    if (customItem.customName && customItem.unitPrice > 0) {
      const newQuoteItem: QuoteItem = {
        customName: customItem.customName,
        description: customItem.description,
        quantity: customItem.quantity,
        unitPrice: customItem.unitPrice,
        totalPrice: customItem.quantity * customItem.unitPrice,
      };
      setQuoteItems([...quoteItems, newQuoteItem]);
      setCustomItem({
        customName: "",
        description: "",
        quantity: 1,
        unitPrice: 0,
      });
      setShowCustomForm(false);
    }
  };

  const updateQuantity = (index: number, quantity: number) => {
    const updatedItems = [...quoteItems];
    updatedItems[index].quantity = quantity;
    updatedItems[index].totalPrice = quantity * updatedItems[index].unitPrice;
    setQuoteItems(updatedItems);
  };

  const removeItem = (index: number) => {
    const item = quoteItems[index];
    if (window.confirm(`Opravdu chcete smazat položku "${item.customName}"?`)) {
      setQuoteItems(quoteItems.filter((_, i) => i !== index));
    }
  };

  const getTotalAmount = () => {
    return quoteItems.reduce((sum, item) => sum + item.totalPrice, 0);
  };

  const saveQuote = async () => {
    if (!quote.title || !quote.customerName || quoteItems.length === 0) {
      alert(
        "Vyplňte prosím všechna povinná pole a přidejte alespoň jednu položku."
      );
      return;
    }

    // Kontrola duplicitního čísla nabídky
    if (quote.quoteNumber) {
      try {
        const existingQuotes = await quotesAPI.getAll();
        const duplicateQuote = existingQuotes.find(
          (q) => q.quoteNumber === quote.quoteNumber && q.id !== editingQuoteId
        );
        if (duplicateQuote) {
          alert(
            `Číslo nabídky "${quote.quoteNumber}" již existuje. Prosím zadejte jiné číslo.`
          );
          return;
        }
      } catch (error) {
        console.error("Error checking duplicate quote number:", error);
      }
    }

    try {
      const quoteData = {
        quoteNumber: quote.quoteNumber,
        title: quote.title,
        customerName: quote.customerName,
        customerAddress: quote.customerAddress,
        customerPhone: quote.customerPhone,
        customerEmail: quote.customerEmail,
        customerIco: quote.customerIco,
        customerDic: quote.customerDic,
        items: quoteItems,
        totalAmount: getTotalAmount(),
        validUntil: quote.validUntil || undefined,
      };

      // Uložit zákazníka do databáze, pokud je to požadováno
      if (showNewCustomer && saveCustomer && quote.customerName) {
        const existingCustomers = await customersAPI.getAll();
        const customerExists = existingCustomers.some(
          (c) => c.name === quote.customerName
        );

        if (!customerExists) {
          await customersAPI.add({
            name: quote.customerName,
            address: quote.customerAddress || "",
            phone: quote.customerPhone || "",
            email: quote.customerEmail || "",
            ico: quote.customerIco || "",
            dic: quote.customerDic || "",
          });
        }
      }

      // Uložit nebo aktualizovat nabídku
      let savedQuote: Quote;
      if (editingQuoteId) {
        savedQuote = await quotesAPI.update(editingQuoteId, quoteData);
        alert("Nabídka byla úspěšně aktualizována!");
      } else {
        savedQuote = await quotesAPI.add(quoteData);
        alert("Nabídka byla úspěšně uložena!");
        setEditingQuoteId(savedQuote.id);
        // Po uložení nové nabídky se přechází do editačního režimu
        // Spustit event pro aktualizaci navigace
        window.dispatchEvent(new Event("editingQuoteChanged"));
      }

      return savedQuote;
    } catch (error) {
      console.error("Error saving quote:", error);
      alert("Chyba při ukládání nabídky");
      return null;
    }
  };

  const saveAndPrint = async () => {
    const savedQuote = await saveQuote();
    if (savedQuote) {
      await printQuote(savedQuote);
    }
  };

  const saveAndDownloadPDF = async () => {
    const savedQuote = await saveQuote();
    if (savedQuote) {
      await generatePDF(savedQuote);
    }
  };

  // Print functionality moved to utils/quoteRenderer.ts

  // Logika pro stránkování položek ceníku
  const filteredPriceItems = priceItems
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

  const totalPages = Math.ceil(filteredPriceItems.length / itemsPerPage);

  // Pokud je aktuální stránka vyšší než celkový počet stránek, přejdi na první stránku
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedPriceItems = filteredPriceItems.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  return (
    <div className="quote-creator">
      <h2>{editingQuoteId ? "Editace nabídky" : "Vytvoření nové nabídky"}</h2>

      <div className="quote-form">
        <div className="form-section">
          <h3>Základní informace</h3>
          <div className="form-row">
            <input
              type="text"
              placeholder="Číslo nabídky"
              value={quote.quoteNumber}
              onChange={(e) =>
                setQuote({ ...quote, quoteNumber: e.target.value })
              }
            />
            <input
              type="text"
              placeholder="Název nabídky *"
              value={quote.title}
              onChange={(e) => setQuote({ ...quote, title: e.target.value })}
            />
            <input
              type="date"
              placeholder="Platnost do"
              value={quote.validUntil}
              onChange={(e) =>
                setQuote({ ...quote, validUntil: e.target.value })
              }
            />
          </div>

          <div className="customer-section">
            <h4>Zákazník</h4>
            <div className="customer-toggle">
              <label>
                <input
                  type="radio"
                  name="customerType"
                  checked={!showNewCustomer}
                  onChange={() => setShowNewCustomer(false)}
                />
                Existující zákazník
              </label>
              <label>
                <input
                  type="radio"
                  name="customerType"
                  checked={showNewCustomer}
                  onChange={() => setShowNewCustomer(true)}
                />
                Nový zákazník
              </label>
            </div>

            {showNewCustomer ? (
              <div className="new-customer-form">
                <div className="form-row">
                  <input
                    type="text"
                    placeholder="Jméno zákazníka *"
                    value={quote.customerName}
                    onChange={(e) =>
                      setQuote({ ...quote, customerName: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <textarea
                    placeholder="Adresa zákazníka"
                    value={quote.customerAddress}
                    onChange={(e) =>
                      setQuote({ ...quote, customerAddress: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <input
                    type="tel"
                    placeholder="Telefon"
                    value={quote.customerPhone || ""}
                    onChange={(e) =>
                      setQuote({ ...quote, customerPhone: e.target.value })
                    }
                  />
                  <input
                    type="email"
                    placeholder="E-mail"
                    value={quote.customerEmail || ""}
                    onChange={(e) =>
                      setQuote({ ...quote, customerEmail: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <input
                    type="text"
                    placeholder="IČO"
                    value={quote.customerIco}
                    onChange={(e) =>
                      setQuote({ ...quote, customerIco: e.target.value })
                    }
                  />
                  <input
                    type="text"
                    placeholder="DIČ"
                    value={quote.customerDic}
                    onChange={(e) =>
                      setQuote({ ...quote, customerDic: e.target.value })
                    }
                  />
                </div>
                <div className="save-customer-option">
                  <label>
                    <input
                      type="checkbox"
                      checked={saveCustomer}
                      onChange={(e) => setSaveCustomer(e.target.checked)}
                    />
                    Uložit zákazníka do seznamu pro budoucí použití
                  </label>
                </div>
              </div>
            ) : (
              <div className="existing-customer-form">
                <CustomerSelector
                  onSelectCustomer={(customer) => {
                    setQuote({
                      ...quote,
                      customerName: customer.name,
                      customerAddress: customer.address,
                      customerPhone: customer.phone || "",
                      customerEmail: customer.email || "",
                      customerIco: customer.ico || "",
                      customerDic: customer.dic || "",
                    });
                  }}
                  selectedCustomerName={quote.customerName}
                />
              </div>
            )}
          </div>
        </div>

        <div className="form-section">
          <div className="section-header">
            <h3>Položky nabídky</h3>
          </div>

          <div className="add-item-button">
            <button
              className="btn btn-success"
              onClick={() => setShowCustomForm(!showCustomForm)}
            >
              <i className="fas fa-plus"></i>{" "}
              {showCustomForm
                ? "Zrušit přidání položky"
                : "Přidat vlastní položku"}
            </button>
          </div>

          {showCustomForm && (
            <div className="custom-item-form">
              <h4>Vlastní položka</h4>
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Název *"
                  value={customItem.customName}
                  onChange={(e) =>
                    setCustomItem({ ...customItem, customName: e.target.value })
                  }
                />
                <input
                  type="number"
                  placeholder="Množství"
                  value={customItem.quantity}
                  onChange={(e) =>
                    setCustomItem({
                      ...customItem,
                      quantity: Number(e.target.value),
                    })
                  }
                />
                <input
                  type="number"
                  placeholder="Jednotková cena *"
                  value={customItem.unitPrice || ""}
                  onChange={(e) =>
                    setCustomItem({
                      ...customItem,
                      unitPrice: Number(e.target.value),
                    })
                  }
                />
              </div>
              <textarea
                placeholder="Popis"
                value={customItem.description}
                onChange={(e) =>
                  setCustomItem({ ...customItem, description: e.target.value })
                }
              />
              <br />
              <button className="btn btn-success" onClick={addCustomItem}>
                Přidat položku
              </button>
            </div>
          )}

          <div className="price-items-selection">
            <div className="price-items-header">
              <h4>Vybrat z ceníku</h4>
              <div className="view-toggle">
                <button
                  className={`btn ${
                    viewMode === "grid" ? "btn-primary" : "btn-secondary"
                  }`}
                  onClick={() => handleViewModeChange("grid")}
                  title="Zobrazit jako karty"
                >
                  <i className="fas fa-th-large"></i>
                </button>
                <button
                  className={`btn ${
                    viewMode === "table" ? "btn-primary" : "btn-secondary"
                  }`}
                  onClick={() => handleViewModeChange("table")}
                  title="Zobrazit jako seznam"
                >
                  <i className="fas fa-list"></i>
                </button>
              </div>
              <div className="price-items-filters">
                <div className="category-filter">
                  <label>Kategorie: </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    aria-label="Výběr kategorie"
                    title="Výběr kategorie"
                  >
                    <option value="Všechny">Všechny kategorie</option>
                    {Array.from(
                      new Set(priceItems.map((item) => item.category))
                    ).map((category) => (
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
            </div>

            {/* Info o stránkování */}
            {filteredPriceItems.length > 0 && (
              <div className="pagination-info">
                <span>
                  Zobrazeno {startIndex + 1}-
                  {Math.min(
                    startIndex + itemsPerPage,
                    filteredPriceItems.length
                  )}{" "}
                  z {filteredPriceItems.length} položek
                </span>
                <div className="items-per-page">
                  <label>Položek na stránku:</label>
                  <select
                    value={itemsPerPage}
                    onChange={(e) =>
                      handleItemsPerPageChange(Number(e.target.value))
                    }
                    title="Počet položek na stránku"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            )}

            {viewMode === "grid" ? (
              // Zobrazení jako karty (grid)
              <div className="price-items-grid">
                {paginatedPriceItems.map((item) => (
                  <div key={item.id} className="price-item-card">
                    <h5>{item.name}</h5>
                    <p>{item.description}</p>
                    <div className="item-price">
                      {item.price.toLocaleString("cs-CZ")} Kč za {item.unit}
                    </div>
                    <div className="category-badge">{item.category}</div>
                    <button
                      className="btn btn-primary btn-add-item"
                      onClick={() => addItemFromPriceList(item)}
                      title="Přidat do nabídky"
                    >
                      <i className="fas fa-plus"></i> Přidat
                    </button>
                  </div>
                ))}
              </div>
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
                    {paginatedPriceItems.map((item) => (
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
                          <span className="category-badge">
                            {item.category}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-primary"
                            onClick={() => addItemFromPriceList(item)}
                            title="Přidat do nabídky"
                          >
                            <i className="fas fa-plus"></i> Přidat
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Navigace stránkování dole */}
            {totalPages > 1 && (
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary"
                  onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                  disabled={safePage === 1}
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
                                i === safePage ? "btn-primary" : "btn-secondary"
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
                        const showFirst = safePage <= 6;
                        const showLast = safePage >= totalPages - 5;

                        if (showFirst) {
                          // Zobraz první stránky
                          for (let i = 1; i <= 8; i++) {
                            pages.push(
                              <button
                                key={i}
                                className={`btn ${
                                  i === safePage
                                    ? "btn-primary"
                                    : "btn-secondary"
                                }`}
                                onClick={() => setCurrentPage(i)}
                                title={`Stránka ${i}`}
                              >
                                {i}
                              </button>
                            );
                          }
                          pages.push(
                            <span
                              key="ellipsis1"
                              className="pagination-ellipsis"
                            >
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
                            <span
                              key="ellipsis2"
                              className="pagination-ellipsis"
                            >
                              ...
                            </span>
                          );
                          for (let i = totalPages - 7; i <= totalPages; i++) {
                            pages.push(
                              <button
                                key={i}
                                className={`btn ${
                                  i === safePage
                                    ? "btn-primary"
                                    : "btn-secondary"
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
                            <span
                              key="ellipsis3"
                              className="pagination-ellipsis"
                            >
                              ...
                            </span>
                          );

                          for (let i = safePage - 3; i <= safePage + 3; i++) {
                            pages.push(
                              <button
                                key={i}
                                className={`btn ${
                                  i === safePage
                                    ? "btn-primary"
                                    : "btn-secondary"
                                }`}
                                onClick={() => setCurrentPage(i)}
                                title={`Stránka ${i}`}
                              >
                                {i}
                              </button>
                            );
                          }

                          pages.push(
                            <span
                              key="ellipsis4"
                              className="pagination-ellipsis"
                            >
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
                    setCurrentPage(Math.min(totalPages, safePage + 1))
                  }
                  disabled={safePage === totalPages}
                  title="Následující stránka"
                >
                  Následující <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            )}
          </div>

          {quoteItems.length > 0 && (
            <div className="quote-items">
              <h4>Položky v nabídce</h4>

              {/* Mobilní zobrazení - karty */}
              <div className="quote-items-mobile">
                {quoteItems.map((item, index) => (
                  <div key={index} className="quote-item-card">
                    <div className="quote-item-header">
                      <h5>{item.customName}</h5>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => removeItem(index)}
                        title="Odstranit položku"
                        aria-label="Odstranit položku"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                    <p className="quote-item-description">{item.description}</p>
                    <div className="quote-item-details">
                      <div className="quote-item-field">
                        <label>Množství:</label>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) =>
                            updateQuantity(index, Number(e.target.value))
                          }
                          min="1"
                          aria-label="Množství"
                          title="Množství"
                        />
                      </div>
                      <div className="quote-item-field">
                        <label>Jednotková cena:</label>
                        <span>{item.unitPrice.toLocaleString("cs-CZ")} Kč</span>
                      </div>
                      <div className="quote-item-field">
                        <label>Celková cena:</label>
                        <strong>
                          {item.totalPrice.toLocaleString("cs-CZ")} Kč
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop zobrazení - tabulka */}
              <table className="quote-table">
                <thead>
                  <tr>
                    <th>Položka</th>
                    <th>Popis</th>
                    <th>Množství</th>
                    <th>Jednotková cena</th>
                    <th>Celková cena</th>
                    <th>Akce</th>
                  </tr>
                </thead>
                <tbody>
                  {quoteItems.map((item, index) => (
                    <tr key={index}>
                      <td>{item.customName}</td>
                      <td>{item.description}</td>
                      <td>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) =>
                            updateQuantity(index, Number(e.target.value))
                          }
                          min="1"
                          aria-label="Množství"
                          title="Množství"
                        />
                      </td>
                      <td>{item.unitPrice.toLocaleString("cs-CZ")} Kč</td>
                      <td>{item.totalPrice.toLocaleString("cs-CZ")} Kč</td>
                      <td>
                        <button
                          className="btn btn-danger"
                          onClick={() => removeItem(index)}
                        >
                          Odstranit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="quote-total">
                <strong>
                  Celková cena: {getTotalAmount().toLocaleString("cs-CZ")} Kč
                </strong>
              </div>
            </div>
          )}
        </div>

        <div className="form-actions">
          {editingQuoteId && (
            <div className="editing-info">
              <small>
                <i className="fas fa-edit"></i>
                Editujete existující nabídku
              </small>
            </div>
          )}
          <div className="action-buttons">
            <button
              className="btn btn-success"
              onClick={saveQuote}
              title="Uložit nabídku do databáze"
            >
              <i className="fas fa-save"></i> Uložit
            </button>

            <button
              className="btn btn-primary"
              onClick={saveAndPrint}
              title="Uložit nabídku a otevřít tisk"
            >
              <i className="fas fa-print"></i> Uložit a vytisknout
            </button>

            <button
              className="btn btn-info"
              onClick={saveAndDownloadPDF}
              title="Uložit nabídku a stáhnout jako PDF"
            >
              <i className="fas fa-file-pdf"></i>Uložit a stáhnout PDF
            </button>

            {editingQuoteId && (
              <button
                className="btn btn-warning"
                onClick={cancelEditing}
                title="Zrušit editaci a vrátit se na seznam nabídek"
              >
                <i className="fas fa-times-circle"></i> Zrušit editaci
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuoteCreator;
