/* ==========================================================================
   GRIDSIFT — Interactive In-Browser Extraction Simulator
   Demonstrates table, directory, and paginated list capture into styled
   Excel preview, CSV output, or clipboard — 100% locally in the browser.
   ========================================================================== */

(function () {
  'use strict';

  const DATASETS = {
    table: {
      url: 'https://cloud.example.io/compute/pricing-matrix',
      selector: 'table.pricing-grid > tbody > tr',
      detectedLabel: 'HTML <table> · 6 rows detected (4 columns)',
      totalSimulatedRows: 6,
      headers: ['Instance Tier', 'vCPU / RAM', 'Region', 'Monthly EUR'],
      rows: [
        ['NX-Nano', '2 vCPU · 4 GB', 'EU-West (Dublin)', '€18.00'],
        ['NX-Core', '4 vCPU · 16 GB', 'EU-Central (Frankfurt)', '€49.00'],
        ['NX-Vector', '8 vCPU · 32 GB', 'EU-North (Stockholm)', '€94.00'],
        ['NX-Pulse', '16 vCPU · 64 GB', 'US-East (Virginia)', '€182.00'],
        ['NX-Titan', '32 vCPU · 128 GB', 'EU-West (Dublin)', '€340.00'],
        ['NX-Quantum', '64 vCPU · 256 GB', 'AP-East (Tokyo)', '€660.00']
      ]
    },
    directory: {
      url: 'https://directory.example.org/robotics-studios',
      selector: 'div.card-grid > article.studio-card',
      detectedLabel: 'Card Directory · 5 repeating DOM cards matched',
      totalSimulatedRows: 5,
      headers: ['Studio', 'Focus Area', 'Location', 'Team Size'],
      rows: [
        ['Kestrel Dynamics', 'Autonomous Drones', 'Munich, DE', '42'],
        ['Helios Foundry', 'Precision Sensors', 'Zurich, CH', '28'],
        ['Valkyrie Labs', 'Industrial Vision', 'Dublin, IE', '19'],
        ['Solstice Robotics', 'Warehouse Cobots', 'Eindhoven, NL', '64'],
        ['Aether Motion', 'Micro-Actuators', 'Stockholm, SE', '31']
      ]
    },
    paginated: {
      url: 'https://catalog.example.com/components?page=1..4',
      selector: 'ul.catalog-feed > li.sku-item [Auto-Next: a.page-next]',
      detectedLabel: 'Paginated List · 4 pages stitched (142 total rows in full run)',
      totalSimulatedRows: 142,
      headers: ['SKU', 'Component', 'Page', 'Unit Price'],
      rows: [
        ['SH-1042', 'Optical Encoder Module', 'Page 1', '€24.50'],
        ['SH-1043', 'Low-Noise LDO Regulator', 'Page 1', '€6.20'],
        ['SH-1088', 'CAN-FD Transceiver IC', 'Page 2', '€9.80'],
        ['SH-1091', 'Carbon Gimbal Bracket', 'Page 2', '€38.00'],
        ['SH-1124', 'IMU 9-Axis MEMS Board', 'Page 3', '€31.40'],
        ['SH-1160', 'LiDAR Time-of-Flight Array', 'Page 4', '€129.00']
      ]
    }
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toCsv(headers, rows) {
    const quote = (cell) => {
      const s = String(cell);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [headers.map(quote).join(','), ...rows.map((r) => r.map(quote).join(','))].join('\n');
  }

  function toTsv(headers, rows) {
    return [headers.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n');
  }

  function initSimulator() {
    const shell = document.getElementById('gridsift-simulator');
    if (!shell) return;

    const sourceTabs = Array.from(shell.querySelectorAll('[data-source]'));
    const formatBtns = Array.from(shell.querySelectorAll('[data-format]'));
    const rescanBtn = document.getElementById('sim-rescan');
    const copyBtn = document.getElementById('sim-copy');
    const downloadBtn = document.getElementById('sim-download');

    const sourcePane = document.getElementById('sim-source-pane');
    const sourceUrl = document.getElementById('sim-source-url');
    const sourceSelector = document.getElementById('sim-source-selector');
    const sourceNodes = document.getElementById('sim-source-nodes');

    const outputBody = document.getElementById('sim-output-body');
    const outputMeta = document.getElementById('sim-output-meta');
    const statusText = document.getElementById('sim-status-text');

    let currentSource = 'table';
    let currentFormat = 'xlsx';

    function renderSource(data) {
      if (sourceUrl) sourceUrl.textContent = data.url;
      if (sourceSelector) sourceSelector.textContent = data.selector;
      if (!sourceNodes) return;

      sourceNodes.innerHTML = data.rows
        .map(
          (row, idx) => `
          <div class="mock-dom-item highlighted" data-row-idx="${idx}">
            <div class="mock-dom-title">${escapeHtml(row[0])}</div>
            <div class="mock-dom-meta">${row
              .slice(1)
              .map((cell) => escapeHtml(cell))
              .join('  ·  ')}</div>
          </div>`
        )
        .join('');
    }

    function renderOutput(data) {
      if (!outputBody) return;

      if (currentFormat === 'xlsx') {
        const ths = data.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
        const trs = data.rows
          .map(
            (r) =>
              `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
          )
          .join('');

        outputBody.innerHTML = `
          <table class="excel-preview-table" aria-label="Styled Excel Workbook Preview">
            <thead><tr>${ths}</tr></thead>
            <tbody>${trs}</tbody>
          </table>
        `;
        if (outputMeta) {
          outputMeta.textContent = `STYLED .XLSX PREVIEW · AUTO-WIDTH · FROZEN HEADER`;
        }
      } else {
        const csv = toCsv(data.headers, data.rows);
        outputBody.innerHTML = `<pre class="csv-preview-block">${escapeHtml(csv)}</pre>`;
        if (outputMeta) {
          outputMeta.textContent = `RFC-4180 .CSV OUTPUT · UTF-8 BOM READY`;
        }
      }

      if (statusText) {
        const tierHint =
          data.totalSimulatedRows > 50
            ? 'Free captures 50 rows · Pro captures all 142 rows locally'
            : `Captured ${data.rows.length} rows in 14ms · 100% local`;
        statusText.textContent = `${data.detectedLabel} — ${tierHint}`;
      }
    }

    function triggerScanAnimation() {
      if (!sourcePane) return;
      sourcePane.classList.remove('scanning');
      // Force reflow so animation restarts cleanly
      void sourcePane.offsetWidth;
      sourcePane.classList.add('scanning');

      const items = sourcePane.querySelectorAll('.mock-dom-item');
      items.forEach((item, idx) => {
        item.classList.remove('highlighted');
        setTimeout(() => {
          item.classList.add('highlighted');
        }, 120 + idx * 85);
      });
    }

    function updateAll(animate) {
      const data = DATASETS[currentSource];
      if (!data) return;
      renderSource(data);
      renderOutput(data);
      if (animate) triggerScanAnimation();
    }

    sourceTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        sourceTabs.forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        currentSource = tab.dataset.source;
        updateAll(true);
      });
    });

    formatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        formatBtns.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        currentFormat = btn.dataset.format;
        renderOutput(DATASETS[currentSource]);
      });
    });

    if (rescanBtn) {
      rescanBtn.addEventListener('click', () => {
        triggerScanAnimation();
        if (window.ShinobiUI) {
          window.ShinobiUI.showToast('DOM rescan complete — local extraction ready');
        }
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const data = DATASETS[currentSource];
        const tsv = toTsv(data.headers, data.rows);
        try {
          await navigator.clipboard.writeText(tsv);
        } catch {
          const temp = document.createElement('textarea');
          temp.value = tsv;
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          temp.remove();
        }
        if (window.ShinobiUI) {
          window.ShinobiUI.showToast('Copied table to clipboard (paste straight into Excel or Sheets)');
        }
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const data = DATASETS[currentSource];
        const csv = '\uFEFF' + toCsv(data.headers, data.rows);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `gridsift-sample-${currentSource}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        if (window.ShinobiUI) {
          window.ShinobiUI.showToast(`Downloaded gridsift-sample-${currentSource}.csv locally`);
        }
      });
    }

    updateAll(false);
  }

  document.addEventListener('DOMContentLoaded', initSimulator);
})();
