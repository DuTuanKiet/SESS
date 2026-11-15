const JudgeWhitelist = require('../models/JudgeWhitelist');
const ApiError = require('../utils/apiError');
const { normalizeEmail } = require('../utils/validation');

/** TÃ¬m thÃ´ng tin giÃ¡m kháº£o trong danh sÃ¡ch tráº¯ng (null náº¿u khÃ´ng tá»“n táº¡i) */
const findJudgeByEmail = (email) =>
  JudgeWhitelist.findOne({ email: normalizeEmail(email) });

const findJudgeByStaffCode = (staffCode) =>
  JudgeWhitelist.findOne({ staffCode: String(staffCode ?? '').trim().toUpperCase() });

/**
 * Báº®T BUá»˜C: email pháº£i cÃ³ trong danh sÃ¡ch tráº¯ng Ban GiÃ¡m kháº£o
 * má»›i Ä‘Æ°á»£c phÃ©p giá»¯/trá»Ÿ thÃ nh vai trÃ² JUDGE.
 * Fail fast: cháº·n ngay vá»›i 403 náº¿u khÃ´ng cÃ³ trong whitelist.
 */
const assertJudgeInWhitelist = async (email) => {
  const normalized = normalizeEmail(email);
  const judge = await findJudgeByEmail(normalized);

  if (!judge) {
    throw ApiError.forbidden(
      'Email cá»§a báº¡n khÃ´ng cÃ³ trong danh sÃ¡ch tráº¯ng Ban GiÃ¡m kháº£o. Vui lÃ²ng liÃªn há»‡ phÃ²ng Ä‘Ã o táº¡o Ä‘á»ƒ Ä‘Æ°á»£c bá»• sung.',
      'JUDGE_NOT_IN_WHITELIST',
    );
  }

  return judge;
};

/** Kiá»ƒm tra xem email Ä‘Ã£ cÃ³ trong whitelist hay chÆ°a (khÃ´ng nÃ©m lá»—i) */
const isJudgeInWhitelist = async (email) => {
  const judge = await findJudgeByEmail(email);
  return Boolean(judge);
};

/** Danh sach whitelist BGK (phan trang) */
const getJudgeWhitelist = async ({ page = 1, limit = 20, keyword, faculty } = {}) => {
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;
  const escapeRegex = (v) => String(v).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const query = {};
  if (keyword) {
    const re = new RegExp(escapeRegex(keyword), 'i');
    query.$or = [{ fullName: re }, { email: re }, { staffCode: re }];
  }
  if (faculty) {
    query.faculty = new RegExp(escapeRegex(faculty), 'i');
  }

  const [records, total] = await Promise.all([
    JudgeWhitelist.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    JudgeWhitelist.countDocuments(query),
  ]);

  return {
    records,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalRecords: total,
    },
  };
};
/** Import danh sÃ¡ch BGK tá»« dá»¯ liá»‡u Ä‘Ã£ parse cá»§a Excel (array of rows) */
const importJudgeWhitelistFromRows = async (rows, importedByUserId) => {
  const normalizedRows = rows.map((row) => ({
    fullName: String(row.fullName ?? row['Há» tÃªn'] ?? row['há» tÃªn'] ?? '').trim(),
    staffCode: String(row.staffCode ?? row['MÃ£ sá»‘ cÃ¡n bá»™'] ?? row['mÃ£ sá»‘ cÃ¡n bá»™'] ?? '').trim().toUpperCase(),
    email: String(row.email ?? row['Email'] ?? row['email'] ?? '').trim().toLowerCase(),
    phone: String(row.phone ?? row['SÄT'] ?? row['sÄ‘t'] ?? row['Sá»‘ Ä‘iá»‡n thoáº¡i'] ?? '').trim(),
    faculty: String(row.faculty ?? row['Khoa'] ?? row['khoa'] ?? row['ÄÆ¡n vá»‹'] ?? '').trim(),
    isImported: true,
    importedAt: new Date(),
    importedBy: importedByUserId,
  }));

  // Loáº¡i bá» dÃ²ng trá»‘ng
  const validRows = normalizedRows.filter(
    (r) => r.fullName && r.staffCode && r.email,
  );

  if (!validRows.length) {
    throw ApiError.badRequest('File Excel khÃ´ng chá»©a dá»¯ liá»‡u há»£p lá»‡ (thiáº¿u Há» tÃªn / MÃ£ sá»‘ cÃ¡n bá»™ / Email)', 'INVALID_EXCEL_DATA');
  }

  const results = { imported: 0, skipped: 0, errors: [] };

  for (const row of validRows) {
    try {
      await JudgeWhitelist.findOneAndUpdate(
        { email: row.email },
        { $setOnInsert: row },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      results.imported += 1;
    } catch (error) {
      results.skipped += 1;
      results.errors.push({ email: row.email, reason: error.message });
    }
  }

  return results;
};

/** XÃ³a má»™t báº£n ghi whitelist BGK */
const removeJudgeWhitelist = async (judgeWhitelistId) => {
  const deleted = await JudgeWhitelist.findByIdAndDelete(judgeWhitelistId);
  if (!deleted) {
    throw ApiError.notFound('KhÃ´ng tÃ¬m tháº¥y báº£n ghi whitelist giÃ¡m kháº£o', 'JUDGE_WHITELIST_NOT_FOUND');
  }
  return deleted;
};

/** Kiá»ƒm tra user cÃ³ pháº£i JUDGE vÃ  cÃ³ trong whitelist khÃ´ng */
const assertUserEligibleAsJudge = async (user) => {
  if (!user) {
    throw ApiError.forbidden('KhÃ´ng tÃ¬m tháº¥y tÃ i khoáº£n', 'USER_NOT_FOUND');
  }
  if (user.role !== 'judge' && user.systemRole !== 'judge') {
    return; // KhÃ´ng pháº£i JUDGE thÃ¬ khÃ´ng cáº§n kiá»ƒm tra whitelist BGK
  }
  await assertJudgeInWhitelist(user.email);
  return user;
};

module.exports = {
  findJudgeByEmail,
  findJudgeByStaffCode,
  assertJudgeInWhitelist,
  isJudgeInWhitelist,
  getJudgeWhitelist,
  importJudgeWhitelistFromRows,
  removeJudgeWhitelist,
  assertUserEligibleAsJudge,
};


