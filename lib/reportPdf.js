import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

/**
 * Normalize text for jsPDF's built-in Helvetica (WinAnsi) font so symbols
 * like ₹, em-dash, and arrows print cleanly without garbled characters.
 */
export function sanitizePdfText(value) {
    if (value === null || value === undefined || value === "") return "-";
    return String(value)
        .replace(/₹/g, "Rs. ")
        .replace(/[—–]/g, "-")
        .replace(/→/g, "->")
        .replace(/←/g, "<-")
        .replace(/…/g, "...")
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

/**
 * Generate and download a print-ready (white background, black text) tabular PDF
 * for the currently selected admin report section.
 */
export function downloadReportPdf({ title, columns, rows, filters = {} }) {
    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 12;

    // Report Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(0, 0, 0);
    doc.text(sanitizePdfText(`BattleByte - ${title}`), marginX, 15);

    // Metadata / Filters summary
    const generatedAt = new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });

    const metaParts = [
        `Generated: ${generatedAt}`,
        `Total Records: ${rows.length.toLocaleString()}`,
    ];
    if (filters.dateRangeLabel) metaParts.push(`Date Range: ${filters.dateRangeLabel}`);
    if (filters.sortLabel) metaParts.push(`Sort: ${filters.sortLabel}`);
    if (filters.search) metaParts.push(`Search: "${filters.search}"`);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(0, 0, 0);
    const metaLines = doc.splitTextToSize(
        sanitizePdfText(metaParts.join("   |   ")),
        pageWidth - marginX * 2
    );
    doc.text(metaLines, marginX, 21.5);

    const dividerY = 21.5 + metaLines.length * 4 + 1.5;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.35);
    doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

    // Table headers and body formatted identically to the on-screen table
    const head = [columns.map((col) => sanitizePdfText(col.label.toUpperCase()))];
    const body = rows.map((row) =>
        columns.map((col) => {
            const formatted = col.formatText ? col.formatText(row[col.key], row) : row[col.key];
            return sanitizePdfText(formatted);
        })
    );

    autoTable(doc, {
        head,
        body,
        startY: dividerY + 4,
        margin: { top: 14, right: marginX, bottom: 16, left: marginX },
        theme: "grid",
        styles: {
            font: "helvetica",
            fontSize: 8.5,
            textColor: [0, 0, 0],
            fillColor: [255, 255, 255],
            lineColor: [170, 170, 170],
            lineWidth: 0.25,
            cellPadding: 2.8,
            valign: "middle",
            overflow: "linebreak",
        },
        headStyles: {
            fillColor: [240, 242, 245],
            textColor: [0, 0, 0],
            fontStyle: "bold",
            fontSize: 8,
            lineColor: [120, 120, 120],
            lineWidth: 0.3,
            halign: "left",
        },
        bodyStyles: {
            fillColor: [255, 255, 255],
            textColor: [0, 0, 0],
        },
        alternateRowStyles: {
            fillColor: [255, 255, 255],
        },
    });

    // Add page numbers & footer on every page
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(0, 0, 0);
        doc.text(
            sanitizePdfText(`BattleByte Admin - ${title}`),
            marginX,
            pageHeight - 8
        );
        doc.text(
            `Page ${p} of ${totalPages}`,
            pageWidth - marginX,
            pageHeight - 8,
            { align: "right" }
        );
    }

    const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const dateStamp = new Date().toISOString().slice(0, 10);
    doc.save(`battlebyte-${slug}-${dateStamp}.pdf`);
}
