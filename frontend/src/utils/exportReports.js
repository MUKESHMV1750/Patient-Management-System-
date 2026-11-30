/**
 * MediCare Clinical PMS - Professional Excel & PDF Report Exporter
 */

export function exportToExcel({ title, filename, headers, rows }) {
  const dateStr = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  
  // Format CSV content with BOM for Excel UTF-8 support
  let csvContent = '\uFEFF';
  
  // Hospital Header Banner in Excel
  csvContent += `"${title.toUpperCase()} - MEDICARE HOSPITAL CLINICAL PMS"\n`;
  csvContent += `"Generated On: ${dateStr}","Total Records: ${rows.length}"\n\n`;
  
  // Column Headers
  csvContent += headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(',') + '\n';
  
  // Data Rows
  rows.forEach((row) => {
    const formattedRow = row.map((cell) => {
      const val = cell === null || cell === undefined ? '' : String(cell);
      return `"${val.replace(/"/g, '""')}"`;
    });
    csvContent += formattedRow.join(',') + '\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename || 'medicare-report'}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPdf({ title, subtitle, headers, rows, filterSummary }) {
  const dateStr = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate and download the PDF report.');
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${title} | MediCare PMS</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #1e293b;
          margin: 0;
          padding: 24px;
          background: #fff;
          font-size: 11px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #087f78;
          padding-bottom: 12px;
          margin-bottom: 16px;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .badge {
          background: #087f78;
          color: white;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: grid;
          place-items: center;
          font-weight: 800;
          font-size: 16px;
        }
        .brand h1 {
          margin: 0;
          font-size: 20px;
          color: #087f78;
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .brand span { color: #183334; }
        .meta-box {
          text-align: right;
          font-size: 10px;
          color: #64748b;
        }
        .meta-box b { color: #0f172a; }
        .report-title-box {
          background: #f0fdfa;
          border: 1px solid #ccfbf1;
          border-radius: 8px;
          padding: 10px 14px;
          margin-bottom: 16px;
        }
        .report-title-box h2 {
          margin: 0;
          font-size: 15px;
          color: #0f766e;
        }
        .report-title-box p {
          margin: 4px 0 0;
          font-size: 10px;
          color: #475569;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 8px;
        }
        th {
          background: #0f766e;
          color: white;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          padding: 8px 10px;
          text-align: left;
          border: 1px solid #0f766e;
        }
        td {
          padding: 7px 10px;
          border: 1px solid #e2e8f0;
          font-size: 10px;
        }
        tr:nth-child(even) {
          background: #f8fafc;
        }
        .footer {
          margin-top: 24px;
          border-top: 1px solid #e2e8f0;
          padding-top: 10px;
          display: flex;
          justify-content: space-between;
          font-size: 9px;
          color: #94a3b8;
        }
        @media print {
          body { padding: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand">
          <div class="badge">✚</div>
          <div>
            <h1>Medi<span>Care.</span></h1>
            <small style="color:#627777; font-weight:700;">HOSPITAL &amp; CLINICAL RECORDS MANAGEMENT SYSTEM</small>
          </div>
        </div>
        <div class="meta-box">
          <div>Report Date: <b>${dateStr}</b></div>
          <div>Total Records: <b>${rows.length}</b></div>
          ${filterSummary ? `<div>Filter: <b>${filterSummary}</b></div>` : ''}
        </div>
      </div>

      <div class="report-title-box">
        <h2>${title}</h2>
        <p>${subtitle || 'Official clinical and administrative export from MediCare PMS.'}</p>
      </div>

      <table>
        <thead>
          <tr>
            ${headers.map((h) => `<th>${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) =>
                `<tr>${r.map((c) => `<td>${c === null || c === undefined ? '' : c}</td>`).join('')}</tr>`
            )
            .join('')}
        </tbody>
      </table>

      <div class="footer">
        <span>Confidential Healthcare Record · Authorized Personnel Only · MediCare Clinical PMS</span>
        <span>Generated by MediCare Clinical Management System</span>
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
