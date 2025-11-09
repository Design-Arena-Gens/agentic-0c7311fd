"use client";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import stringSimilarity from "string-similarity";

type Platform = "amazon" | "flipkart" | "meesho" | "myntra";

type Mapping = Record<string, string | "__EMPTY__">;

const PLATFORM_FIELDS: Record<Platform, string[]> = {
  amazon: ["item_name", "brand_name", "external_product_id", "external_product_id_type", "feed_product_type", "item_sku", "update_delete", "product_description", "standard_price", "list_price", "currency", "quantity", "main_image_url", "other_image_url1", "other_image_url2", "generic_keywords", "item_package_quantity", "bullet_point1", "bullet_point2", "bullet_point3", "bullet_point4", "bullet_point5", "country_of_origin"],
  flipkart: ["sku", "listing_id", "title", "brand", "mrp", "selling_price", "description", "color", "size", "images", "hsn", "gst", "country_of_origin"],
  meesho: ["style_code", "catalog_name", "price", "mrp", "category", "sub_category", "description", "fabric", "color", "size", "images"],
  myntra: ["style", "product_name", "brand", "mrp", "sp", "gender", "primary_color", "size", "description", "images", "hsn", "gst"],
};

function parseFile(file: File): Promise<{ headers: string[]; rows: any[] }>{
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const data = new Uint8Array(reader.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json: any[] = XLSX.utils.sheet_to_json(ws, { defval: "" });
      const headers = Object.keys(json[0] || {});
      resolve({ headers, rows: json });
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

function autoMap(targetFields: string[], sourceHeaders: string[]): Mapping {
  const mapping: Mapping = {};
  const normalizedSource = sourceHeaders.map(h => h.toLowerCase());
  for (const field of targetFields) {
    const undersToSpace = field.replace(/_/g, " ");
    const noSpacesOrUnders = field.replace(/_/g, "").replace(/\s+/g, "");
    const candidates = [field, undersToSpace, noSpacesOrUnders];
    let best: { header: string; score: number } | null = null;
    for (const cand of candidates) {
      const res = stringSimilarity.findBestMatch(cand.toLowerCase(), normalizedSource);
      const matchHeader = sourceHeaders[res.bestMatchIndex];
      const score = res.bestMatch.rating;
      if (!best || score > best.score) best = { header: matchHeader, score };
    }
    mapping[field] = best && best.score > 0.45 ? best.header : "__EMPTY__";
  }
  return mapping;
}

function buildOutputRows(platform: Platform, mapping: Mapping, sourceRows: any[]): any[] {
  const fields = PLATFORM_FIELDS[platform];
  return sourceRows.map((row) => {
    const out: any = {};
    for (const f of fields) {
      const src = mapping[f];
      if (!src || src === "__EMPTY__") { out[f] = ""; continue; }
      out[f] = row[src] ?? "";
    }
    // Some platform-specific defaults
    if (platform === "amazon") {
      out["currency"] ||= "INR";
      out["update_delete"] ||= "Update";
    }
    return out;
  });
}

function downloadAsXLSX(filename: string, rows: any[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  const blob = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  const url = URL.createObjectURL(new Blob([blob], { type: "application/octet-stream" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function CatalogMapper() {
  const [platform, setPlatform] = useState<Platform>("amazon");
  const [sourceHeaders, setSourceHeaders] = useState<string[]>([]);
  const [sourceRows, setSourceRows] = useState<any[]>([]);
  const [mapping, setMapping] = useState<Mapping>({});

  useEffect(() => {
    function onSetPlatform(e: any){ if (e.detail?.platform) setPlatform(e.detail.platform); }
    window.addEventListener("jarvis:setPlatform", onSetPlatform as any);
    return () => window.removeEventListener("jarvis:setPlatform", onSetPlatform as any);
  }, []);

  const targetFields = useMemo(() => PLATFORM_FIELDS[platform], [platform]);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || !files[0]) return;
    const { headers, rows } = await parseFile(files[0]);
    setSourceHeaders(headers);
    setSourceRows(rows);
    const initMap = autoMap(targetFields, headers);
    setMapping(initMap);
  }

  function onChangeMapping(target: string, source: string) {
    setMapping(prev => ({ ...prev, [target]: source }));
  }

  function onExport() {
    const rows = buildOutputRows(platform, mapping, sourceRows);
    const name = `${platform}-catalog-${new Date().toISOString().slice(0,10)}.xlsx`;
    downloadAsXLSX(name, rows);
  }

  return (
    <div className="vstack" style={{ gap: 16 }}>
      <div className="hstack" style={{ gap: 12, flexWrap: 'wrap' }}>
        <label className="badge">Platform</label>
        <select className="input" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
          <option value="amazon">Amazon</option>
          <option value="flipkart">Flipkart</option>
          <option value="meesho">Meesho</option>
          <option value="myntra">Myntra</option>
        </select>
        <input type="file" accept=".xlsx,.xls,.csv" onChange={onUpload} />
        <button className="button" disabled={!sourceRows.length} onClick={onExport}>Export {platform} XLSX</button>
      </div>

      <div className="grid">
        <div className="vstack">
          <strong>Source Columns</strong>
          <div className="card vstack" style={{ maxHeight: 280, overflow: 'auto' }}>
            {sourceHeaders.length ? sourceHeaders.map(h => <div key={h}>{h}</div>) : <div style={{opacity:.8}}>Upload your raw catalog sheet</div>}
          </div>
        </div>
        <div className="vstack">
          <strong>Field Mapping</strong>
          <div className="card" style={{ overflow: 'auto' }}>
            <table className="table">
              <thead>
                <tr><th>Platform Field</th><th>Source Column</th></tr>
              </thead>
              <tbody>
                {targetFields.map(tf => (
                  <tr key={tf}>
                    <td>{tf}</td>
                    <td>
                      <select className="input" value={(mapping[tf] as string) || "__EMPTY__"} onChange={(e) => onChangeMapping(tf, e.target.value)}>
                        <option value="__EMPTY__">-- leave empty --</option>
                        {sourceHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {sourceRows.length > 0 && (
        <div className="badge">Loaded {sourceRows.length} rows</div>
      )}
    </div>
  );
}
