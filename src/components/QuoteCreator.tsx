import { useState, useEffect } from "react";
import type { PriceItem, Quote, QuoteItem } from "../types";
import {
  priceItemsAPI,
  quotesAPI,
  customersAPI,
  settingsAPI,
} from "../api/database";
import CustomerSelector from "./CustomerSelector";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

const QuoteCreator = () => {
  const [priceItems, setPriceItems] = useState<PriceItem[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [quote, setQuote] = useState({
    title: "",
    customerName: "",
    customerAddress: "",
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

  // Reset stránkování při změně filtru
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  useEffect(() => {
    const loadData = async () => {
      try {
        console.log("QuoteCreator: Loading price items from API...");
        const items = await priceItemsAPI.getAll();
        console.log("QuoteCreator: Loaded items:", items);
        setPriceItems(items);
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
        title: quoteData.title,
        customerName: quoteData.customerName,
        customerAddress: quoteData.customerAddress || "",
        validUntil: quoteData.validUntil
          ? new Date(quoteData.validUntil).toISOString().split("T")[0]
          : "",
      });
      setQuoteItems(quoteData.items);
      localStorage.removeItem("editingQuote");
    }

    // Zkontrolovat šablonu pro novou nabídku
    const newQuoteTemplate = localStorage.getItem("newQuoteTemplate");
    if (newQuoteTemplate) {
      const templateData = JSON.parse(newQuoteTemplate);
      setQuote({
        title: templateData.title,
        customerName: templateData.customerName,
        customerAddress: templateData.customerAddress || "",
        validUntil: templateData.validUntil || "",
      });
      localStorage.removeItem("newQuoteTemplate");
    }
  }, []);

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
    setQuoteItems(quoteItems.filter((_, i) => i !== index));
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

    try {
      const quoteData = {
        title: quote.title,
        customerName: quote.customerName,
        customerAddress: quote.customerAddress,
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
            phone: "",
            email: "",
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
      await generatePrintableHTML(savedQuote);
    }
  };

  const saveAndDownloadPDF = async () => {
    const savedQuote = await saveQuote();
    if (savedQuote) {
      await generatePDF(savedQuote);
    }
  };

  const generatePDF = async (quoteData: Quote) => {
    try {
      // Vytvoř dočasný HTML element pro PDF
      const htmlContent = await generateHTMLContentForPDF(quoteData);

      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = htmlContent;
      tempDiv.style.position = "absolute";
      tempDiv.style.left = "-9999px";
      tempDiv.style.width = "794px"; // A4 width in pixels at 96 DPI
      tempDiv.style.backgroundColor = "white";
      tempDiv.style.padding = "40px";
      tempDiv.style.fontFamily = "Arial, sans-serif";
      tempDiv.style.fontSize = "14px";
      tempDiv.style.lineHeight = "1.6";
      tempDiv.style.color = "#333";

      document.body.appendChild(tempDiv);

      // Generuj PDF pomocí html2canvas a jsPDF
      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Smaž dočasný element
      document.body.removeChild(tempDiv);

      // Stáhni PDF
      const fileName = `nabidka-${quoteData.title.replace(
        /[^a-zA-Z0-9]/g,
        "-"
      )}-${new Date().getTime()}.pdf`;
      pdf.save(fileName);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Chyba při generování PDF");
    }
  };

  const generateHTMLContentForPDF = async (
    quoteData: Quote
  ): Promise<string> => {
    try {
      console.log("PDF Generation: Loading company settings...");
      const companySettings = await settingsAPI.get();
      console.log("PDF Generation: Company settings loaded:", companySettings);

      return `
        <div style="max-width: 794px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
          <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px;">
            ${
              companySettings && companySettings.companyName
                ? `
            <div>
                <h1 style="margin: 0 0 10px 0; font-size: 24px;">${
                  companySettings.companyName
                }</h1>
                ${
                  companySettings.companyAddress
                    ? `<p style="margin: 5px 0; color: #666;">${companySettings.companyAddress}</p>`
                    : ""
                }
                <div style="display: flex; justify-content: center; gap: 30px; margin: 5px 0;">
                    ${
                      companySettings.companyPhone
                        ? `<span style="color: #666; font-size: 14px;">Tel: ${companySettings.companyPhone}</span>`
                        : ""
                    }
                    ${
                      companySettings.companyEmail
                        ? `<span style="color: #666; font-size: 14px;">E-mail: ${companySettings.companyEmail}</span>`
                        : ""
                    }
                </div>
            </div>
            `
                : `
            <div>
                <h1 style="margin: 0 0 10px 0; font-size: 24px;">Vaše firma</h1>
                <p style="margin: 5px 0; color: #666;">Nastavte údaje firmy v sekci Nastavení</p>
            </div>
            `
            }
          </div>
          
          <div style="margin-bottom: 30px;">
            <h2 style="margin: 0 0 20px 0; color: #333;">Cenová nabídka</h2>
            <p><strong>Název:</strong> ${quoteData.title}</p>
            <p><strong>Zákazník:</strong> ${quoteData.customerName}</p>
            ${
              quoteData.customerAddress
                ? `<p><strong>Adresa:</strong> ${quoteData.customerAddress}</p>`
                : ""
            }
            <p><strong>Datum vytvoření:</strong> ${new Date(
              quoteData.createdAt
            ).toLocaleDateString("cs-CZ")}</p>
            ${
              quoteData.validUntil
                ? `<p><strong>Platnost do:</strong> ${new Date(
                    quoteData.validUntil
                  ).toLocaleDateString("cs-CZ")}</p>`
                : ""
            }
          </div>
          
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
            <thead>
              <tr style="background-color: #f5f5f5;">
                <th style="border: 1px solid #ddd; padding: 12px; text-align: left; font-weight: bold;">Položka</th>
                <th style="border: 1px solid #ddd; padding: 12px; text-align: left; font-weight: bold;">Popis</th>
                <th style="border: 1px solid #ddd; padding: 12px; text-align: right; font-weight: bold;">Množství</th>
                <th style="border: 1px solid #ddd; padding: 12px; text-align: right; font-weight: bold;">Jednotková cena</th>
                <th style="border: 1px solid #ddd; padding: 12px; text-align: right; font-weight: bold;">Celková cena</th>
              </tr>
            </thead>
            <tbody>
              ${quoteData.items
                .map(
                  (item) => `
                <tr>
                  <td style="border: 1px solid #ddd; padding: 12px;">${
                    item.customName
                  }</td>
                  <td style="border: 1px solid #ddd; padding: 12px;">${
                    item.description || ""
                  }</td>
                  <td style="border: 1px solid #ddd; padding: 12px; text-align: right;">${
                    item.quantity
                  }</td>
                  <td style="border: 1px solid #ddd; padding: 12px; text-align: right;">${item.unitPrice.toLocaleString(
                    "cs-CZ"
                  )} Kč</td>
                  <td style="border: 1px solid #ddd; padding: 12px; text-align: right;">${item.totalPrice.toLocaleString(
                    "cs-CZ"
                  )} Kč</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
          
          <div style="font-size: 18px; font-weight: bold; text-align: right; margin-top: 20px;">
            <strong>Celková cena: ${quoteData.totalAmount.toLocaleString(
              "cs-CZ"
            )} Kč</strong>
          </div>
          
          <div style="margin-top: 40px; text-align: center; font-size: 14px; color: #666;">
            <p>Tato nabídka byla vygenerována dne ${new Date().toLocaleDateString(
              "cs-CZ"
            )}</p>
          </div>
        </div>
      `;
    } catch (error) {
      console.error("Error loading company settings for PDF:", error);
      return `<div>Chyba při načítání nastavení společnosti</div>`;
    }
  };

  const printOnly = async () => {
    if (!quote.title || !quote.customerName || quoteItems.length === 0) {
      alert(
        "Vyplňte prosím všechna povinná pole a přidejte alespoň jednu položku."
      );
      return;
    }

    const quoteData: Quote = {
      id: editingQuoteId || "temp",
      title: quote.title,
      customerName: quote.customerName,
      customerAddress: quote.customerAddress,
      items: quoteItems,
      totalAmount: getTotalAmount(),
      createdAt: new Date().toISOString(),
      validUntil: quote.validUntil || undefined,
    };

    await generatePrintableHTML(quoteData);
  };

  const generatePrintableHTML = async (quoteData: Quote) => {
    try {
      console.log("Print Generation: Loading company settings...");
      const companySettings = await settingsAPI.get();
      console.log(
        "Print Generation: Company settings loaded:",
        companySettings
      );

      const html = `
<!DOCTYPE html>
<html lang="cs">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cenová nabídka - ${quoteData.title}</title>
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
        <h2>${quoteData.title}</h2>
    </div>
    
    <div class="customer-info">
        <p><strong>Zákazník:</strong> ${quoteData.customerName}</p>
        ${
          quoteData.customerAddress
            ? `<p><strong>Adresa:</strong> ${quoteData.customerAddress}</p>`
            : ""
        }
        <p><strong>Datum vytvoření:</strong> ${new Date(
          quoteData.createdAt
        ).toLocaleDateString("cs-CZ")}</p>
        ${
          quoteData.validUntil
            ? `<p><strong>Platnost do:</strong> ${new Date(
                quoteData.validUntil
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
            ${quoteData.items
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
        <p>CELKOVÁ CENA: ${quoteData.totalAmount.toLocaleString("cs-CZ")} Kč</p>
    </div>
    
    <div class="footer">
        <p>Tato nabídka byla vygenerována dne ${new Date().toLocaleDateString(
          "cs-CZ"
        )}</p>
    </div>
</body>
</html>`;

      // Otevřit v novém okně pro tisk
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
      console.error("Error generating printable HTML:", error);
      alert("Chyba při generování HTML pro tisk");
    }
  };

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
      <h2>Vytvoření nové nabídky</h2>

      <div className="quote-form">
        <div className="form-section">
          <h3>Základní informace</h3>
          <div className="form-row">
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
                        <span className="category-badge">{item.category}</span>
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
              <i className="fas fa-file-pdf"></i> Stáhnout PDF
            </button>

            <button
              className="btn btn-secondary"
              onClick={printOnly}
              title="Pouze vytisknout (bez ukládání)"
            >
              <i className="fas fa-print"></i> Pouze tisk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuoteCreator;
