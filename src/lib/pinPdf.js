import { jsPDF } from "jspdf";

const GREEN = [30, 75, 54];
const GOLD = [185, 138, 46];
const MUTED = [91, 107, 96];
const LINE = [215, 229, 219];
const ZEBRA = [244, 248, 245];
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 18;
const BOTTOM = PAGE_H - 22; // keep clear of the footer

// groups: [{ name, voters: [{ name, pin }] }] — one group per page (more if it is long).
export function downloadVoterPdf({ election, groups, filename }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const contentW = PAGE_W - MARGIN * 2;
  const colNo = MARGIN + 3;
  const colName = MARGIN + 16;
  const colPin = PAGE_W - MARGIN - 32;
  const nameW = colPin - colName - 7;
  const printed = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

  function tableHead(y) {
    doc.setFillColor(...GREEN);
    doc.rect(MARGIN, y, contentW, 9, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("No.", colNo, y + 6);
    doc.text("Name", colName, y + 6);
    doc.text("PIN", colPin, y + 6);
    return y + 9;
  }

  function firstHeader(group) {
    let y = 20;
    if (election.organization) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...GOLD);
      doc.text(election.organization.toUpperCase(), MARGIN, y);
      y += 6;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...GREEN);
    const titleLines = doc.splitTextToSize(election.name, contentW);
    doc.text(titleLines, MARGIN, y + 2);
    y += titleLines.length * 7 + 3;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(`Voter PINs — ${group.name}`, MARGIN, y);
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(`${group.voters.length} voter${group.voters.length !== 1 ? "s" : ""} · printed ${printed}`, PAGE_W - MARGIN, y, { align: "right" });
    return y + 6;
  }

  function continuedHeader(group) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text(`${election.name} — ${group.name} (continued)`, MARGIN, 18);
    return 24;
  }

  groups.forEach((group, gi) => {
    if (gi > 0) doc.addPage();
    let y = tableHead(firstHeader(group));

    group.voters.forEach((v, i) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      const lines = doc.splitTextToSize(v.name, nameW);
      const rowH = Math.max(9, lines.length * 5 + 4);
      if (y + rowH > BOTTOM) {
        doc.addPage();
        y = tableHead(continuedHeader(group));
      }
      // (the table header above switched to bold 10pt, so restore the row font)
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      if (i % 2 === 1) {
        doc.setFillColor(...ZEBRA);
        doc.rect(MARGIN, y, contentW, rowH, "F");
      }
      doc.setDrawColor(...LINE);
      doc.line(MARGIN, y + rowH, MARGIN + contentW, y + rowH);

      const baseline = y + (lines.length === 1 ? rowH / 2 + 1.6 : 6);
      doc.setTextColor(...MUTED);
      doc.text(String(i + 1), colNo, baseline);
      doc.setTextColor(30, 30, 30);
      doc.text(lines, colName, baseline);
      doc.setFont("courier", "bold");
      doc.setFontSize(13);
      doc.text(String(v.pin), colPin, baseline);
      y += rowH;
    });
  });

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LINE);
    doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text("Confidential — give each PIN only to the voter it belongs to.", MARGIN, PAGE_H - 9);
    doc.text(`Page ${p} of ${pages}`, PAGE_W - MARGIN, PAGE_H - 9, { align: "right" });
  }

  doc.save(filename);
  return doc;
}
