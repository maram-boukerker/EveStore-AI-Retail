import { useState } from "react";
import { IoCloudUploadOutline, IoDownloadOutline } from "react-icons/io5";
import { exportProductsFile, importProductsFile } from "../../api/productsService";

function CatalogueImport() {
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState(null);

  const handleExport = async () => {
    setExporting(true);
    setMessage(null);

    try {
      const exportBlob = await exportProductsFile("csv");
      const blob = exportBlob instanceof Blob ? exportBlob : new Blob([exportBlob], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `products_export_${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      setMessage({ type: "success", text: "Product export completed." });
    } catch (error) {
      console.error("Export failed:", error);
      setMessage({
        type: "error",
        text: error?.response?.data?.error || "Failed to export products.",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setImporting(true);
    setMessage(null);

    try {
      const result = await importProductsFile(file);
      setMessage({
        type: "success",
        text: `Imported ${result.imported || 0} product(s): ${result.created || 0} created, ${result.updated || 0} updated.`,
      });
    } catch (error) {
      console.error("Import failed:", error);
      setMessage({
        type: "error",
        text: error?.response?.data?.error || "Failed to import products.",
      });
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Import / Export</h1>
          <p className="admin-page__count">Bulk import and export products</p>
        </div>
      </header>

      <div className="import-export-grid">
        <div className="import-export-card">
          <div className="import-export-card__icon">
            <IoCloudUploadOutline />
          </div>
          <h3>Import Products</h3>
          <p>
            Upload a CSV or JSON file to create or update products. CSV rows can repeat the same
            product slug to define multiple variants.
          </p>

          <div className="import-export-card__format">
            <h4>CSV Format</h4>
            <code>
              slug,status,name_en,description_en,price,categoryId,variantSku,variantPrice,variantStock,variantSize,variantColor
              <br />
              &quot;velvet-dress&quot;,&quot;published&quot;,&quot;Velvet Dress&quot;,&quot;Evening silhouette&quot;,&quot;12500&quot;,&quot;cat-id&quot;,&quot;VEL-M-BUR&quot;,&quot;13200&quot;,&quot;8&quot;,&quot;M&quot;,&quot;Burgundy&quot;
            </code>
          </div>

          <label className="admin-btn">
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleImport}
              disabled={importing}
              style={{ display: "none" }}
            />
            <IoCloudUploadOutline />
            <span>{importing ? "Importing..." : "Select CSV or JSON File"}</span>
          </label>
        </div>

        <div className="import-export-card">
          <div className="import-export-card__icon">
            <IoDownloadOutline />
          </div>
          <h3>Export Products</h3>
          <p>
            Download all products with variants, SEO fields, and statuses in a flat CSV format for
            backup or bulk editing.
          </p>

          <div className="import-export-card__format">
            <h4>Exported Fields</h4>
            <ul>
              <li>status, slug, translated names and descriptions</li>
              <li>price, compare price, category, stock, featured, SEO</li>
              <li>variant SKU, variant price, variant stock, variant size, variant color</li>
            </ul>
          </div>

          <button className="admin-btn" onClick={handleExport} disabled={exporting}>
            <IoDownloadOutline />
            <span>{exporting ? "Exporting..." : "Export All Products"}</span>
          </button>
        </div>
      </div>

      {message ? (
        <div className={`import-message import-message--${message.type}`}>{message.text}</div>
      ) : null}
    </div>
  );
}

export default CatalogueImport;
