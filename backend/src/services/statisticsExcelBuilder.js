const ExcelJS = require('exceljs');

const build = async ({ year, compareYear, res }) => {
  const wb = new ExcelJS.Workbook();
  const sheets = ['Tong_Hop_YoY', 'Cuoc_Thi', 'Vinh_Danh_Co_Van_GV', 'Giam_Khao', 'Sinh_Vien', 'Doi_Soat_Tai_Tro'];
  sheets.forEach((s) => {
    const ws = wb.addWorksheet(s);
    ws.addRow(['SESS - CTUT', `Kỳ báo cáo: ${year} vs ${compareYear}`]);
  });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=Bao_Cao_Thong_Ke_SESS_${year}_vs_${compareYear}.xlsx`);
  await wb.xlsx.write(res);
  res.end();
};

module.exports = { build };
