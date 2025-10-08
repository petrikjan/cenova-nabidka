import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { Quote } from "../types";
import { generateQuoteHTML } from "./quoteRenderer";

export const generatePDF = async (quoteData: Quote) => {
    try {
        // Vytvoř dočasný HTML element pro PDF
        const htmlContent = await generateQuoteHTML(quoteData);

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