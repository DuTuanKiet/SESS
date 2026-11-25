const { z } = require('zod');

/** Schema query cho GET /public/search - tim kiem cong khai cuoc thi va tin tuc */
const publicSearchQuerySchema = z
  .object({
    q: z.string().trim().min(1, 'Thieu tu khoa tim kiem').max(100, 'Tu khoa tim kiem toi da 100 ky tu'),
  })
  .strict();

module.exports = { publicSearchQuerySchema };
