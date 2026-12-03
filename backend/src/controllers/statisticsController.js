const statisticsService = require('../services/statisticsService');

const overview = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const compareYear = Number(req.query.compareYear) || year - 1;
  const data = await statisticsService.overviewStats({ year, compareYear });
  res.json({ success: true, data });
};
const competitions = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const data = await statisticsService.competitionsStats({ year });
  res.json({ success: true, data });
};
const students = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const data = await statisticsService.studentsStats({ year });
  res.json({ success: true, data });
};
const mentors = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const data = await statisticsService.mentorsStats({ year });
  res.json({ success: true, data });
};
const judges = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const data = await statisticsService.judgesStats({ year });
  res.json({ success: true, data });
};
const sponsors = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const data = await statisticsService.sponsorsStats({ year });
  res.json({ success: true, data });
};
const sponsorRanking = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  res.json({ success: true, data: await statisticsService.sponsorRanking({ year }) });
};
const builder = require('../services/statisticsExcelBuilder');
const exportExcel = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const compareYear = Number(req.query.compareYear) || year - 1;
  await builder.build({ year, compareYear, res });
};

module.exports = { overview, competitions, students, mentors, judges, sponsors, sponsorRanking, exportExcel };
