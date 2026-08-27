const ExcelJS = require('exceljs');

/**
 * Stream a generic worksheet of rows to the response as .xlsx.
 * columns: [{ header, key, width, format }]
 */
async function generateExcel(res, { filename, sheetName, columns, rows }) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName || 'Sheet1');

  sheet.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width || 20 }));
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };

  rows.forEach((row) => {
    const values = {};
    columns.forEach((c) => {
      const raw = typeof c.dataKey === 'function' ? c.dataKey(row) : row[c.dataKey || c.key];
      values[c.key] = c.format ? c.format(raw, row) : raw;
    });
    sheet.addRow(values);
  });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  await workbook.xlsx.write(res);
  res.end();
}

module.exports = { generateExcel };
