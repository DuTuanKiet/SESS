const ExcelJS = require('exceljs');
const statistics = require('./statisticsService');

const reports = [
  ['Cuoc_Thi', 'competitionsStats', [['code', 'Mã'], ['name', 'Cuộc thi'], ['season', 'Mùa'], ['status', 'Trạng thái'], ['projectCount', 'Số dự án', true]]],
  ['Vinh_Danh_Co_Van_GV', 'mentorsStats', [['mentorName', 'Cố vấn'], ['projectName', 'Dự án'], ['status', 'Trạng thái']]],
  ['Giam_Khao', 'judgesStats', [['judgeName', 'Giám khảo'], ['projectName', 'Dự án'], ['roundName', 'Vòng chấm'], ['totalScore', 'Điểm']]],
  ['Sinh_Vien', 'studentsStats', [['ownerName', 'Chủ đề tài'], ['code', 'Mã đề tài'], ['title', 'Đề tài'], ['status', 'Trạng thái']]],
  ['Doi_Soat_Vinh_Danh_Tai_Tro', 'sponsorsStats', [['sponsorName', 'Nhà tài trợ'], ['competitionName', 'Cuộc thi'],
    ['committedCash', 'Cam kết (VNĐ)', true], ['receivedCash', 'Thực nhận (VNĐ)', true],
    ['outstandingCash', 'Còn phải thu (VNĐ)', true], ['inKindValue', 'Hiện vật quy đổi (VNĐ)', true], ['disbursementStatus', 'Trạng thái']]],
];
const overviewLabels = {
  competitions: 'Cuộc thi', students: 'Sinh viên tham gia', mentors: 'Cố vấn', judges: 'Giám khảo',
  mentorAssignments: 'Lượt phân công cố vấn',
  evaluations: 'Lượt nộp phiếu chấm', committedCash: 'Tiền mặt cam kết (VNĐ)',
  receivedCash: 'Tiền mặt thực nhận (VNĐ)', outstandingCash: 'Còn phải thu (VNĐ)', inKindValue: 'Hiện vật quy đổi (VNĐ)',
};

function addSheet(workbook, name, years, columns) {
  const sheet = workbook.addWorksheet(name);
  sheet.addRow(['TRƯỜNG ĐẠI HỌC KỸ THUẬT - CÔNG NGHỆ CẦN THƠ']);
  sheet.addRow(['Báo cáo SESS-CTUT', years.year, 'Năm so sánh', years.compareYear]);
  sheet.addRow(['Ngày xuất', new Date()]).getCell(2).numFmt = 'dd/mm/yyyy';
  const header = sheet.addRow(columns);
  header.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B2545' } };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
  });
  columns.forEach((label, index) => { sheet.getColumn(index + 1).width = Math.max(18, label.length + 5); });
  return sheet;
}

function addSignatures(sheet) {
  sheet.addRow([]);
  sheet.addRow(['Người lập biểu', 'Phòng Kế hoạch - Tài chính', 'Trưởng Ban Tổ chức']);
}

const build = async ({ year, compareYear, res }) => {
  const workbook = new ExcelJS.Workbook();
  const scope = { year, compareYear };
  const [summary, ranking, ...details] = await Promise.all([
    statistics.overviewStats(scope),
    statistics.sponsorRanking(scope),
    ...reports.map(([, method]) => statistics[method](scope)),
  ]);
  const overview = addSheet(workbook, 'Tong_Hop_YoY', scope, ['Chỉ tiêu', 'Năm báo cáo', 'Năm so sánh', 'Chênh lệch', 'Tăng / giảm']);
  for (const [key, label] of Object.entries(overviewLabels)) {
    const metric = summary[key];
    if (!metric) continue;
    const number = overview.rowCount + 1;
    const row = overview.addRow([label, metric.current, metric.previous,
      { formula: 'B' + number + '-C' + number, result: metric.diff },
      metric.previous ? { formula: 'D' + number + '/C' + number, result: metric.growthPercent / 100 } : metric.isNewGrowth ? 'Mới' : null]);
    row.getCell(5).numFmt = '0.0%';
    for (const index of [2, 3, 4]) row.getCell(index).numFmt = '#,##0';
  }
  addSignatures(overview);

  reports.forEach(([name, , specs], index) => {
    const sheet = addSheet(workbook, name, scope, specs.map(([, label]) => label));
    const entries = details[index];
    for (const entry of entries) sheet.addRow(specs.map(([key]) => entry[key] ?? null));
    const last = sheet.rowCount;
    if (entries.length && specs.some(([, , sum]) => sum)) {
      const total = sheet.addRow(['Tổng cộng']);
      specs.forEach(([key, , sum], i) => {
        if (!sum) return;
        const column = sheet.getColumn(i + 1);
        column.numFmt = '#,##0';
        total.getCell(i + 1).value = {
          formula: 'SUM(' + column.letter + '5:' + column.letter + last + ')',
          result: entries.reduce((value, entry) => value + (Number(entry[key]) || 0), 0),
        };
      });
    }
    if (!entries.length) sheet.addRow(['Không có dữ liệu trong kỳ báo cáo']);
    if (name === 'Doi_Soat_Vinh_Danh_Tai_Tro' && ranking.length) {
      sheet.addRow([]);
      sheet.addRow(['Thực nhận lũy kế đến năm ' + year]);
      sheet.addRow(['Nhà tài trợ', 'Số năm đồng hành', 'Cam kết (VNĐ)', 'Thực nhận (VNĐ)', 'Hạng tài trợ cao nhất']);
      const tierLabels = { BRONZE: 'Đồng', SILVER: 'Bạc', GOLD: 'Vàng', DIAMOND: 'Kim cương' };
      for (const row of ranking) {
        const line = sheet.addRow([row.sponsorName, row.years, row.committedCash, row.receivedCash, tierLabels[row.highestTier] || 'Chưa ghi nhận hạng']);
        for (const index of [3, 4]) line.getCell(index).numFmt = '#,##0';
      }
    }
    addSignatures(sheet);
  });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=Bao_Cao_Thong_Ke_SESS_' + year + '_vs_' + compareYear + '.xlsx');
  await workbook.xlsx.write(res);
  res.end();
};

module.exports = { build };
