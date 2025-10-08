import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import type { Quote } from "../types";
import { quotesAPI } from "../api/database";
import { generatePDF } from "../utils/pdfGenerator";
import { printQuote } from "../utils/quoteRenderer";

const QuoteList = () => {
  const [quotes, setQuotes] = useState<Quote[]>([]);

  // View toggle - výchozí nastavení podle velikosti obrazovky nebo uložené preference
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");

  const [searchTerm, setSearchTerm] = useState<string>("");
  const navigate = useNavigate();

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
    const loadQuotes = async () => {
      try {
        const quotes = await quotesAPI.getAll();
        setQuotes(quotes);
      } catch (error) {
        console.error("Error loading quotes:", error);
        setQuotes([]);
      }
    };

    loadQuotes();
  }, []);

  const deleteQuote = async (id: string) => {
    const quote = quotes.find((quote) => quote.id === id);
    if (!quote) return;

    if (window.confirm(`Opravdu chcete smazat nabídku "${quote.title}"?`)) {
      try {
        await quotesAPI.delete(id);
        setQuotes(quotes.filter((quote) => quote.id !== id));
      } catch (error) {
        console.error("Error deleting quote:", error);
        alert("Chyba při mazání nabídky");
      }
    }
  };

  const editQuote = (quote: Quote) => {
    // Uložit nabídku pro editaci
    localStorage.setItem("editingQuote", JSON.stringify(quote));
    // Spustit event pro aktualizaci navigace
    window.dispatchEvent(new Event("editingQuoteChanged"));
    navigate(`/edit-quote/${quote.id}`);
  };

  const duplicateQuote = async (quote: Quote) => {
    try {
      const duplicatedQuote = await quotesAPI.duplicate(quote.id);
      setQuotes([...quotes, duplicatedQuote]);
    } catch (error) {
      console.error("Error duplicating quote:", error);
      alert("Chyba při duplikování nabídky");
    }
  };

  const createEmptyQuoteForCustomer = (customerName: string) => {
    const emptyQuote = {
      title: `Nabídka pro ${customerName}`,
      customerName: customerName,
      customerAddress: "",
      items: [],
      validUntil: "",
    };
    localStorage.setItem("newQuoteTemplate", JSON.stringify(emptyQuote));
    navigate("/create-quote");
  };

  const regenerateQuote = async (quote: Quote) => {
    try {
      await printQuote(quote);
    } catch (error) {
      console.error("Error printing quote:", error);
      alert("Chyba při generování nabídky pro tisk");
    }
  };

  const saveToPDF = async (quote: Quote) => {
    await generatePDF(quote);
  };

  // Filtrování nabídek podle vyhledávacího termínu
  const filteredQuotes = quotes.filter((quote) => {
    if (searchTerm === "") return true; // Pokud je vyhledávání prázdné, zobraz vše

    const searchLower = searchTerm.toLowerCase();
    return (
      quote.title.toLowerCase().includes(searchLower) ||
      quote.customerName.toLowerCase().includes(searchLower) ||
      (quote.quoteNumber &&
        quote.quoteNumber.toLowerCase().includes(searchLower)) ||
      quote.items.some(
        (item) =>
          (item.customName &&
            item.customName.toLowerCase().includes(searchLower)) ||
          (item.description &&
            item.description.toLowerCase().includes(searchLower))
      )
    );
  });

  return (
    <div className="quote-list">
      <div className="quote-list-header">
        <h2>Seznam nabídek</h2>
        <div className="quote-list-controls">
          <div className="search-bar">
            <i className="fas fa-search"></i>
            <input
              type="text"
              placeholder="Vyhledat nabídky..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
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
        </div>
      </div>

      {filteredQuotes.length === 0 ? (
        <p>
          {searchTerm === ""
            ? "Zatím nebyly vytvořeny žádné nabídky."
            : `Nenalezeny žádné nabídky odpovídající "${searchTerm}".`}
        </p>
      ) : (
        <div className={viewMode === "cards" ? "quotes-grid" : "quotes-list"}>
          {viewMode === "cards" ? (
            // Zobrazení jako karty
            filteredQuotes.map((quote) => (
              <div key={quote.id} className="quote-card">
                <div className="quote-header">
                  <h3>{quote.title}</h3>
                  {quote.quoteNumber && (
                    <span className="quote-number">#{quote.quoteNumber}</span>
                  )}
                </div>
                <div className="quote-actions-row">
                  <button
                    className="btn btn-icon"
                    onClick={() => editQuote(quote)}
                    title="Upravit nabídku"
                  >
                    <i className="fas fa-edit text-primary"></i>
                  </button>
                  <button
                    className="btn btn-icon"
                    onClick={() => regenerateQuote(quote)}
                    title="Vytisknout nabídku"
                  >
                    <i className="fas fa-print text-secondary"></i>
                  </button>
                  <button
                    className="btn btn-icon"
                    onClick={() => saveToPDF(quote)}
                    title="Uložit jako PDF"
                  >
                    <i className="fas fa-file-pdf text-danger"></i>
                  </button>
                  <button
                    className="btn btn-icon"
                    onClick={() => duplicateQuote(quote)}
                    title="Duplikovat nabídku"
                  >
                    <i className="fas fa-copy text-success"></i>
                  </button>
                  <button
                    className="btn btn-icon"
                    onClick={() =>
                      createEmptyQuoteForCustomer(quote.customerName)
                    }
                    title="Nová nabídka pro zákazníka"
                  >
                    <i className="fas fa-plus text-info"></i>
                  </button>
                  <button
                    className="btn btn-icon"
                    onClick={() => deleteQuote(quote.id)}
                    title="Smazat nabídku"
                  >
                    <i className="fas fa-trash text-danger"></i>
                  </button>
                </div>

                <div className="quote-details">
                  {quote.quoteNumber && (
                    <p>
                      <strong>Číslo nabídky:</strong> {quote.quoteNumber}
                    </p>
                  )}
                  <p>
                    <strong>Zákazník:</strong> {quote.customerName}
                  </p>
                  <p>
                    <strong>Vytvořeno:</strong>{" "}
                    {new Date(quote.createdAt).toLocaleDateString("cs-CZ")}
                  </p>
                  {quote.validUntil && (
                    <p>
                      <strong>Platnost do:</strong>{" "}
                      {new Date(quote.validUntil).toLocaleDateString("cs-CZ")}
                    </p>
                  )}
                  <p>
                    <strong>Počet položek:</strong> {quote.items.length}
                  </p>
                  <p>
                    <strong>Celková cena:</strong>{" "}
                    {quote.totalAmount.toLocaleString("cs-CZ")} Kč
                  </p>
                </div>

                <div className="quote-items-preview">
                  <h4>Položky:</h4>
                  <ul>
                    {quote.items.slice(0, 3).map((item, index) => (
                      <li key={index}>
                        {item.customName} - {item.quantity}x -{" "}
                        {item.totalPrice.toLocaleString("cs-CZ")} Kč
                      </li>
                    ))}
                    {quote.items.length > 3 && (
                      <li>... a {quote.items.length - 3} dalších položek</li>
                    )}
                  </ul>
                </div>
              </div>
            ))
          ) : (
            // Zobrazení jako seznam (tabulka)
            <div className="quotes-table-container">
              <table className="quotes-table">
                <thead>
                  <tr>
                    <th>Číslo</th>
                    <th>Název nabídky</th>
                    <th>Zákazník</th>
                    <th>Vytvořeno</th>
                    <th>Položky</th>
                    <th>Celková cena</th>
                    <th>Akce</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuotes.map((quote) => (
                    <tr key={quote.id}>
                      <td>
                        <span className="quote-number-table">
                          {quote.quoteNumber || "-"}
                        </span>
                      </td>
                      <td>
                        <strong>{quote.title}</strong>
                        {quote.validUntil && (
                          <div className="validity">
                            Platnost do:{" "}
                            {new Date(quote.validUntil).toLocaleDateString(
                              "cs-CZ"
                            )}
                          </div>
                        )}
                      </td>
                      <td>{quote.customerName}</td>
                      <td>
                        {new Date(quote.createdAt).toLocaleDateString("cs-CZ")}
                      </td>
                      <td>{quote.items.length}</td>
                      <td className="price-cell">
                        {quote.totalAmount.toLocaleString("cs-CZ")} Kč
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn btn-icon"
                            onClick={() => editQuote(quote)}
                            title="Upravit nabídku"
                          >
                            <i className="fas fa-edit text-primary"></i>
                          </button>
                          <button
                            className="btn btn-icon"
                            onClick={() => regenerateQuote(quote)}
                            title="Vytisknout nabídku"
                          >
                            <i className="fas fa-print text-secondary"></i>
                          </button>
                          <button
                            className="btn btn-icon"
                            onClick={() => saveToPDF(quote)}
                            title="Uložit jako PDF"
                          >
                            <i className="fas fa-file-pdf text-danger"></i>
                          </button>
                          <button
                            className="btn btn-icon"
                            onClick={() => duplicateQuote(quote)}
                            title="Duplikovat nabídku"
                          >
                            <i className="fas fa-copy text-success"></i>
                          </button>
                          <button
                            className="btn btn-icon"
                            onClick={() =>
                              createEmptyQuoteForCustomer(quote.customerName)
                            }
                            title="Nová nabídka pro zákazníka"
                          >
                            <i className="fas fa-plus text-info"></i>
                          </button>
                          <button
                            className="btn btn-icon"
                            onClick={() => deleteQuote(quote.id)}
                            title="Smazat nabídku"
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
      )}
    </div>
  );
};

export default QuoteList;
