import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import type { Quote } from "../types";
import { quotesAPI, settingsAPI } from "../api/database";

const QuoteList = () => {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [viewMode, setViewMode] = useState<"cards" | "list">("list");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const navigate = useNavigate();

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
    try {
      await quotesAPI.delete(id);
      setQuotes(quotes.filter((quote) => quote.id !== id));
    } catch (error) {
      console.error("Error deleting quote:", error);
      alert("Chyba při mazání nabídky");
    }
  };

  const editQuote = (quote: Quote) => {
    // Uložit nabídku pro editaci
    localStorage.setItem("editingQuote", JSON.stringify(quote));
    navigate("/create-quote");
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
      const companySettings = await settingsAPI.get();
      console.log("QuoteList: Company settings loaded:", companySettings);

      const html = `
<!DOCTYPE html>
<html lang="cs">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cenová nabídka - ${quote.title}</title>
    <style>
        @page { size: A4; margin: 2cm; }
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
        .company-info h1 { margin: 0 0 10px 0; font-size: 1.8em; }
        .company-info p { margin: 5px 0; color: #666; }
        .contact-row, .business-row { display: flex; justify-content: center; gap: 30px; margin: 5px 0; }
        .contact-row span, .business-row span { color: #666; font-size: 0.9em; }
        .customer-info { margin-bottom: 30px; }
        .quote-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        .quote-table th, .quote-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
        .quote-table th { background-color: #f5f5f5; font-weight: bold; }
        .quote-table .price { text-align: right; }
        .total { font-size: 1.2em; font-weight: bold; text-align: right; margin-top: 20px; }
        .footer { margin-top: 40px; text-align: center; font-size: 0.9em; color: #666; }
        @media print { body { margin: 0; } }
    </style>
</head>
<body>
    <div class="header">
        ${
          companySettings && companySettings.companyName
            ? `
        <div class="company-info">
            <h1>${companySettings.companyName}</h1>
            ${
              companySettings.companyAddress
                ? `<p>${companySettings.companyAddress}</p>`
                : ""
            }
            <div class="contact-row">
                ${
                  companySettings.companyPhone
                    ? `<span>Tel: ${companySettings.companyPhone}</span>`
                    : ""
                }
                ${
                  companySettings.companyEmail
                    ? `<span>E-mail: ${companySettings.companyEmail}</span>`
                    : ""
                }
            </div>
        </div>
        <hr style="margin: 20px 0;">
        `
            : `
        <div class="company-info">
            <h1>Vaše firma</h1>
            <p>Nastavte údaje firmy v sekci Nastavení</p>
        </div>
        <hr style="margin: 20px 0;">
        `
        }
        <h1>CENOVÁ NABÍDKA</h1>
        <h2>${quote.title}</h2>
    </div>
    
    <div class="customer-info">
        <p><strong>Zákazník:</strong> ${quote.customerName}</p>
        ${
          quote.customerAddress
            ? `<p><strong>Adresa:</strong> ${quote.customerAddress}</p>`
            : ""
        }
        <p><strong>Datum vytvoření:</strong> ${new Date(
          quote.createdAt
        ).toLocaleDateString("cs-CZ")}</p>
        ${
          quote.validUntil
            ? `<p><strong>Platnost do:</strong> ${new Date(
                quote.validUntil
              ).toLocaleDateString("cs-CZ")}</p>`
            : ""
        }
    </div>
    
    <table class="quote-table">
        <thead>
            <tr>
                <th>Položka</th>
                <th>Popis</th>
                <th>Množství</th>
                <th class="price">Jednotková cena</th>
                <th class="price">Celková cena</th>
            </tr>
        </thead>
        <tbody>
            ${quote.items
              .map(
                (item) => `
                <tr>
                    <td>${item.customName}</td>
                    <td>${item.description || ""}</td>
                    <td>${item.quantity}</td>
                    <td class="price">${item.unitPrice.toLocaleString(
                      "cs-CZ"
                    )} Kč</td>
                    <td class="price">${item.totalPrice.toLocaleString(
                      "cs-CZ"
                    )} Kč</td>
                </tr>
            `
              )
              .join("")}
        </tbody>
    </table>
    
    <div class="total">
        <p>CELKOVÁ CENA: ${quote.totalAmount.toLocaleString("cs-CZ")} Kč</p>
    </div>
    
    <div class="footer">
        <p>Tato nabídka byla vygenerována dne ${new Date().toLocaleDateString(
          "cs-CZ"
        )}</p>
    </div>
</body>
</html>`;

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 250);
      }
    } catch (error) {
      console.error("Error regenerating quote:", error);
      alert("Chyba při generování nabídky pro tisk");
    }
  };

  // Filtrování nabídek podle vyhledávacího termínu
  const filteredQuotes = quotes.filter((quote) => {
    if (searchTerm === "") return true; // Pokud je vyhledávání prázdné, zobraz vše

    const searchLower = searchTerm.toLowerCase();
    return (
      quote.title.toLowerCase().includes(searchLower) ||
      quote.customerName.toLowerCase().includes(searchLower) ||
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
              onClick={() => setViewMode("cards")}
              title="Zobrazit jako karty"
            >
              <i className="fas fa-th-large"></i>
            </button>
            <button
              className={`btn ${
                viewMode === "list" ? "btn-primary" : "btn-secondary"
              }`}
              onClick={() => setViewMode("list")}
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
