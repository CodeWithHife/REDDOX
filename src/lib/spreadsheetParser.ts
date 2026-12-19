export interface ParsedMemberRow {
  n: string;
  e: string;
  ph: string;
  d: string;
  birthday?: string;
}

const DEFAULT_DEPARTMENTS = [
  "Choir",
  "Ushering",
  "Children",
  "Media",
  "Prayer",
  "Welfare",
  "General",
];

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectDelimiter(lines: string[]): string {
  const sample = lines.slice(0, 5).join("\n");
  const commaCount = (sample.match(/,/g) || []).length;
  const semiCount = (sample.match(/;/g) || []).length;
  const tabCount = (sample.match(/\t/g) || []).length;
  if (tabCount >= commaCount && tabCount >= semiCount && tabCount > 0) return "\t";
  if (semiCount > commaCount) return ";";
  return ",";
}

function mapRowsToMembers(rows: string[][]): ParsedMemberRow[] {
  const nonEmpty = rows
    .map((r) => r.map((c) => String(c || "").trim()))
    .filter((r) => r.some((cell) => cell.length > 0));

  if (!nonEmpty.length) return [];

  const firstRow = nonEmpty[0].map((c) => c.toLowerCase());
  const looksLikeHeader = firstRow.some((cell) =>
    /^(full[_\s]?name|name|member|first[_\s]?name|email|phone|mobile|tel|department|dept|unit|dob|birth|date[_\s]?of[_\s]?birth)$/.test(
      cell
    )
  );

  let nameIdx = -1;
  let firstNameIdx = -1;
  let lastNameIdx = -1;
  let emailIdx = -1;
  let phoneIdx = -1;
  let deptIdx = -1;
  let dobIdx = -1;

  const dataRows = looksLikeHeader ? nonEmpty.slice(1) : nonEmpty;

  if (looksLikeHeader) {
    firstRow.forEach((col, i) => {
      if (nameIdx === -1 && /^(full[_\s]?name|name|member(\s*name)?)$/.test(col)) nameIdx = i;
      else if (firstNameIdx === -1 && /^first[_\s]?name$/.test(col)) firstNameIdx = i;
      else if (lastNameIdx === -1 && /^(last[_\s]?name|surname)$/.test(col)) lastNameIdx = i;
      else if (emailIdx === -1 && /email|e-mail|mail/.test(col)) emailIdx = i;
      else if (phoneIdx === -1 && /phone|mobile|tel|whatsapp|contact/.test(col)) phoneIdx = i;
      else if (deptIdx === -1 && /dept|department|unit|ministry|group/.test(col)) deptIdx = i;
      else if (dobIdx === -1 && /dob|birth|birthday/.test(col)) dobIdx = i;
    });
  }

  const members: ParsedMemberRow[] = [];
  const seen = new Set<string>();

  for (let idx = 0; idx < dataRows.length; idx++) {
    const row = dataRows[idx];
    let fullName = "";

    if (nameIdx >= 0) {
      fullName = row[nameIdx] || "";
    } else if (firstNameIdx >= 0 || lastNameIdx >= 0) {
      fullName = [firstNameIdx >= 0 ? row[firstNameIdx] : "", lastNameIdx >= 0 ? row[lastNameIdx] : ""]
        .filter(Boolean)
        .join(" ")
        .trim();
    } else {
      // Heuristic when no header: skip leading S/N column if col 0 is purely digits
      const startCol = /^\d+$/.test(row[0] || "") && row.length > 1 ? 1 : 0;
      fullName = row[startCol] || "";
    }

    fullName = fullName.replace(/^[0-9]+[.)\s-]+/, "").trim();
    if (!fullName || fullName.length < 2 || !/[a-zA-Z]/.test(fullName)) continue;

    let email = emailIdx >= 0 ? row[emailIdx] || "" : "";
    let phone = phoneIdx >= 0 ? row[phoneIdx] || "" : "";
    let dept = deptIdx >= 0 ? row[deptIdx] || "" : "";
    const birthday = dobIdx >= 0 ? row[dobIdx] || "" : "";

    if (!looksLikeHeader) {
      for (const cell of row) {
        if (!cell || cell === fullName) continue;
        if (!email && cell.includes("@")) email = cell;
        else if (!phone && /\d{7,}/.test(cell.replace(/[\s\-+()]/g, ""))) phone = cell;
        else if (!dept && cell.length >= 3 && !/^\d+$/.test(cell)) dept = cell;
      }
    }

    const dedupeKey = `${fullName.toLowerCase()}|${phone}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    members.push({
      n: fullName,
      e: email || "—",
      ph: phone || "—",
      d: dept || DEFAULT_DEPARTMENTS[idx % DEFAULT_DEPARTMENTS.length],
      ...(birthday ? { birthday } : {}),
    });
  }

  return members;
}

async function decompressRawDeflate(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser does not support XLSX decompression. Please export as CSV.");
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  await writer.write(bytes as unknown as BufferSource);
  await writer.close();

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

async function extractZipEntries(buffer: ArrayBuffer): Promise<Map<string, string>> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder("utf-8");
  const entries = new Map<string, string>();

  // Locate End of Central Directory (signature 0x06054b50)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid XLSX file structure.");
  }

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);

  let ptr = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const compressionMethod = view.getUint16(ptr + 10, true);
    const compressedSize = view.getUint32(ptr + 20, true);
    const fileNameLength = view.getUint16(ptr + 28, true);
    const extraLength = view.getUint16(ptr + 30, true);
    const commentLength = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);
    const fileName = decoder.decode(bytes.slice(ptr + 46, ptr + 46 + fileNameLength));
    ptr += 46 + fileNameLength + extraLength + commentLength;

    if (fileName !== "xl/sharedStrings.xml" && !/^xl\/worksheets\/sheet1\.xml$/i.test(fileName)) {
      continue;
    }

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedBytes = bytes.slice(dataStart, dataStart + compressedSize);

    let fileBytes: Uint8Array;
    if (compressionMethod === 0) {
      fileBytes = compressedBytes;
    } else if (compressionMethod === 8) {
      fileBytes = await decompressRawDeflate(compressedBytes);
    } else {
      continue;
    }
    entries.set(fileName, decoder.decode(fileBytes));
  }

  return entries;
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/\d+/g, "").toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

async function parseXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const entries = await extractZipEntries(buffer);
  const sheetXml = entries.get("xl/worksheets/sheet1.xml");
  if (!sheetXml) {
    throw new Error("Could not find worksheet data inside the XLSX file.");
  }

  const domParser = new DOMParser();
  const sharedStrings: string[] = [];
  const sharedXml = entries.get("xl/sharedStrings.xml");
  if (sharedXml) {
    const sDoc = domParser.parseFromString(sharedXml, "application/xml");
    const siNodes = sDoc.getElementsByTagName("si");
    for (let i = 0; i < siNodes.length; i++) {
      const tNodes = siNodes[i].getElementsByTagName("t");
      let combined = "";
      for (let j = 0; j < tNodes.length; j++) {
        combined += tNodes[j].textContent || "";
      }
      sharedStrings.push(combined);
    }
  }

  const doc = domParser.parseFromString(sheetXml, "application/xml");
  const rowNodes = doc.getElementsByTagName("row");
  const rows: string[][] = [];

  for (let r = 0; r < rowNodes.length; r++) {
    const cellNodes = rowNodes[r].getElementsByTagName("c");
    const rowValues: string[] = [];
    for (let c = 0; c < cellNodes.length; c++) {
      const cell = cellNodes[c];
      const ref = cell.getAttribute("r") || "";
      const colIdx = ref ? colRefToIndex(ref) : c;
      const type = cell.getAttribute("t") || "";

      let val = "";
      if (type === "s") {
        const vNode = cell.getElementsByTagName("v")[0];
        const idx = Number(vNode?.textContent || -1);
        val = idx >= 0 ? sharedStrings[idx] || "" : "";
      } else if (type === "inlineStr") {
        const tNodes = cell.getElementsByTagName("t");
        for (let k = 0; k < tNodes.length; k++) val += tNodes[k].textContent || "";
      } else {
        const vNode = cell.getElementsByTagName("v")[0];
        val = vNode?.textContent || "";
      }

      while (rowValues.length <= colIdx) rowValues.push("");
      rowValues[colIdx] = val.trim();
    }
    rows.push(rowValues);
  }

  return rows;
}

export async function parseMemberSpreadsheet(file: File): Promise<ParsedMemberRow[]> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith(".xlsx")) {
    const buffer = await file.arrayBuffer();
    const rows = await parseXlsx(buffer);
    return mapRowsToMembers(rows);
  }

  if (lowerName.endsWith(".csv") || lowerName.endsWith(".tsv") || lowerName.endsWith(".txt")) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (!lines.length) return [];
    const delimiter = detectDelimiter(lines);
    const rows = lines.map((line) => splitDelimitedLine(line, delimiter));
    return mapRowsToMembers(rows);
  }

  if (lowerName.endsWith(".xls")) {
    // Check if it's text/XML Spreadsheet 2003 or CSV saved as .xls
    const text = await file.text();
    if (text.includes("<Row>") || text.includes("<Cell>")) {
      const domParser = new DOMParser();
      const doc = domParser.parseFromString(text, "application/xml");
      const rowNodes = doc.getElementsByTagName("Row");
      const rows: string[][] = [];
      for (let r = 0; r < rowNodes.length; r++) {
        const cells = rowNodes[r].getElementsByTagName("Data");
        const rowVals: string[] = [];
        for (let c = 0; c < cells.length; c++) {
          rowVals.push((cells[c].textContent || "").trim());
        }
        rows.push(rowVals);
      }
      return mapRowsToMembers(rows);
    }
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length && !/[\x00-\x08]/.test(lines[0])) {
      const delimiter = detectDelimiter(lines);
      return mapRowsToMembers(lines.map((line) => splitDelimitedLine(line, delimiter)));
    }
    throw new Error("Legacy binary .xls files are not supported in browser. Please save as .xlsx or .csv.");
  }

  throw new Error("Unsupported file format. Please upload a .csv, .xlsx, or .txt file.");
}
