import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import mappings from '../common/vol_issue_to_props_mapping';

interface PageRange {
  start: number;
  end: number;
}

@Injectable({
  providedIn: 'root'
})
export class ContentsPdfService {

  downloadContentsPdf(volIssue: string, articles: any[]): void {
    const doc = this.buildContentsDoc(volIssue, articles);
    const safeVol = String(volIssue || 'volume').replace(/[^a-zA-Z0-9._-]/g, '_');
    doc.save(`Contents_Volume_${safeVol}.pdf`);
  }

  createContentsBlobUrl(volIssue: string, articles: any[]): string {
    const doc = this.buildContentsDoc(volIssue, articles);
    const blob = doc.output('blob');
    return URL.createObjectURL(blob);
  }

  private extractPageRange(citation: string): PageRange | null {
    if (!citation) {
      return null;
    }
    // Matches citation page ranges like ", 209-236." or ", 1 - 12."
    const rangeMatch = String(citation).match(/(?:,\s*|\)\s*,?\s*)(\d+)\s*[-–—]\s*(\d+)/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (!isNaN(start) && !isNaN(end) && end >= start) {
        return { start, end };
      }
    }
    // Single-page match like "(2023), 51."
    const singleMatch = String(citation).match(/\(\d{4}\)\s*,\s*(\d+)\b/);
    if (singleMatch) {
      const page = parseInt(singleMatch[1], 10);
      if (!isNaN(page)) {
        return { start: page, end: page };
      }
    }
    return null;
  }

  private formatSubtitle(volIssue: string, minPage: number | null, maxPage: number | null): string {
    const key = String(volIssue || '').trim();
    const parts = key.split('.');
    const volNum = parseInt(parts[0], 10);
    const issueNum = parts.length > 1 ? parseInt(parts[1], 10) : NaN;

    let base = '';
    if (mappings[key] && mappings[key].Name) {
      // e.g. "Volume 5, Issue 4, October 2025" -> "Volume 5 . Number 4 . October 2025"
      base = mappings[key].Name
        .replace(/,\s*Issue\s*/i, ' . Number ')
        .replace(/,\s*/g, ' . ');
    } else if (!isNaN(volNum)) {
      const year = 2020 + volNum;
      base = !isNaN(issueNum)
        ? `Volume ${volNum} . Number ${issueNum} . ${year}`
        : `Volume ${volNum} . ${year}`;
    } else {
      base = `Volume ${key}`;
    }

    if (minPage !== null && maxPage !== null) {
      const rangeStr = minPage === maxPage ? `${minPage}` : `${minPage} - ${maxPage}`;
      return `${base} . ${rangeStr}.`;
    }
    return `${base}.`;
  }

  private buildContentsDoc(volIssue: string, articles: any[]): jsPDF {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 72;
    const contentWidth = pageWidth - marginX * 2;
    const textMaxWidth = contentWidth - 45;
    const bottomMargin = 72;

    const list = Array.isArray(articles) ? articles : [];

    // Compute overall page range if citations contain page numbers
    let minPage: number | null = null;
    let maxPage: number | null = null;
    const articlePages = new Map<any, PageRange | null>();
    for (const item of list) {
      const range = this.extractPageRange(item && item.citethisArticle);
      articlePages.set(item, range);
      if (range) {
        minPage = minPage === null ? range.start : Math.min(minPage, range.start);
        maxPage = maxPage === null ? range.end : Math.max(maxPage, range.end);
      }
    }

    // Header matching existing JISST Contents PDF layout
    let y = 78;
    doc.setFont('times', 'bold');
    doc.setFontSize(15);
    doc.text('Journal of Innovation Sciences and Sustainable', pageWidth / 2, y, { align: 'center' });
    y += 18;
    doc.text('Technologies', pageWidth / 2, y, { align: 'center' });

    y += 24;
    doc.setFont('times', 'normal');
    doc.setFontSize(12);
    doc.text('A Make in India Creation', pageWidth / 2, y, { align: 'center' });

    y += 14;
    doc.setLineWidth(0.5);
    doc.line(marginX, y, pageWidth - marginX, y);

    y += 22;
    doc.setFont('times', 'normal');
    doc.setFontSize(12);
    doc.text(this.formatSubtitle(volIssue, minPage, maxPage), pageWidth / 2, y, { align: 'center' });

    y += 14;
    doc.line(marginX, y, pageWidth - marginX, y);

    y += 32;
    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.text('CONTENTS', pageWidth / 2, y, { align: 'center' });
    y += 28;

    // Group articles by research category (preserving order of appearance)
    const groups: { category: string; items: any[] }[] = [];
    const groupMap = new Map<string, { category: string; items: any[] }>();
    for (const item of list) {
      const rawCat = String((item && item.research) || 'Original Research').trim();
      const catKey = rawCat.toUpperCase();
      let group = groupMap.get(catKey);
      if (!group) {
        group = { category: catKey, items: [] };
        groupMap.set(catKey, group);
        groups.push(group);
      }
      group.items.push(item);
    }

    const ensureSpace = (neededHeight: number) => {
      if (y + neededHeight > pageHeight - bottomMargin) {
        doc.addPage();
        y = 72;
      }
    };

    for (const group of groups) {
      ensureSpace(44);
      doc.setFont('times', 'bold');
      doc.setFontSize(12);
      doc.text(group.category, pageWidth / 2, y, { align: 'center' });
      y += 22;

      for (const item of group.items) {
        const title = String((item && item.title) || '').trim();
        const author = String((item && item.author) || '').trim();
        const range = articlePages.get(item);
        const startPageStr = range ? String(range.start) : '';

        doc.setFont('times', 'normal');
        doc.setFontSize(12);
        const titleLines: string[] = doc.splitTextToSize(title, textMaxWidth);

        doc.setFont('times', 'italic');
        doc.setFontSize(11.5);
        const authorLines: string[] = author ? doc.splitTextToSize(author, textMaxWidth) : [];

        const entryHeight = titleLines.length * 15 + 6 + Math.max(1, authorLines.length) * 14 + 18;
        ensureSpace(entryHeight);

        // Title
        doc.setFont('times', 'normal');
        doc.setFontSize(12);
        for (const line of titleLines) {
          doc.text(line, marginX, y);
          y += 15;
        }

        y += 5;

        // Authors + right-aligned starting page number on last line
        doc.setFont('times', 'italic');
        doc.setFontSize(11.5);
        if (authorLines.length > 0) {
          for (let i = 0; i < authorLines.length; i++) {
            doc.text(authorLines[i], marginX, y);
            if (i === authorLines.length - 1 && startPageStr) {
              doc.setFont('times', 'normal');
              doc.text(startPageStr, pageWidth - marginX, y, { align: 'right' });
            }
            y += 14;
          }
        } else if (startPageStr) {
          doc.setFont('times', 'normal');
          doc.text(startPageStr, pageWidth - marginX, y, { align: 'right' });
          y += 14;
        }

        y += 14;
      }

      y += 8;
    }

    return doc;
  }
}
