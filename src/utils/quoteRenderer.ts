import type { Quote } from "../types";
import { settingsAPI } from "../api/database";

/**
 * Generates unified HTML for both printing and PDF generation
 */
export const generateQuoteHTML = async (quoteData: Quote): Promise<string> => {
    try {
        console.log("Quote HTML Generation: Loading company settings...");
        const companySettings = await settingsAPI.get();
        console.log("Quote HTML Generation: Company settings loaded:", companySettings);

        return `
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
        ${companySettings && companySettings.name
                ? `
        <div class="company-info">
            <h1>${companySettings.name}</h1>
            ${companySettings.address
                    ? `<p>${companySettings.address}</p>`
                    : ""
                }
            <div class="contact-row">
                ${companySettings.phone
                    ? `<span>Tel: ${companySettings.phone}</span>`
                    : ""
                }
                ${companySettings.email
                    ? `<span>E-mail: ${companySettings.email}</span>`
                    : ""
                }
            </div>
            <div class="business-row">
                ${companySettings.ico
                    ? `<span>IČO: ${companySettings.ico}</span>`
                    : ""
                }
                ${companySettings.dic
                    ? `<span>DIČ: ${companySettings.dic}</span>`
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
        ${quoteData.quoteNumber
                ? `<p><strong>Číslo nabídky:</strong> ${quoteData.quoteNumber}</p>`
                : ""
            }
        <h2>${quoteData.title}</h2>
    </div>
    
    <div class="customer-info">
        <p><strong>Zákazník:</strong> ${quoteData.customerName}</p>
        ${quoteData.customerAddress
                ? `<p><strong>Adresa:</strong> ${quoteData.customerAddress}</p>`
                : ""
            }
        ${quoteData.customerPhone
                ? `<p><strong>Telefon:</strong> ${quoteData.customerPhone}</p>`
                : ""
            }
        ${quoteData.customerEmail
                ? `<p><strong>E-mail:</strong> ${quoteData.customerEmail}</p>`
                : ""
            }
        ${quoteData.customerIco
                ? `<p><strong>IČO zákazníka:</strong> ${quoteData.customerIco}</p>`
                : ""
            }
        ${quoteData.customerDic
                ? `<p><strong>DIČ zákazníka:</strong> ${quoteData.customerDic}</p>`
                : ""
            }
        <p><strong>Datum vytvoření:</strong> ${new Date(
                quoteData.createdAt
            ).toLocaleDateString("cs-CZ")}</p>
        ${quoteData.validUntil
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
    } catch (error) {
        console.error("Error generating quote HTML:", error);
        throw error;
    }
};

/**
 * Prints quote using unified HTML generation
 */
export const printQuote = async (quoteData: Quote): Promise<void> => {
    try {
        const html = await generateQuoteHTML(quoteData);

        // Otevřít v novém okně pro tisk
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
        console.error("Error printing quote:", error);
        alert("Chyba při generování HTML pro tisk");
    }
};