const { z } = require('zod');
const { USER_ROLES, USER_STATUS } = require('../utils/constants');

const allUserRoles = Object.values(USER_ROLES);
const allUserStatuses = Object.values(USER_STATUS);

const optionalUrlSchema = z.string().trim().refine(
  (value) => value === '' || z.string().url().safeParse(value).success,
  'URL không hợp lệ.',
);

const socialLinksSchema = z.object({
  facebook: optionalUrlSchema.optional(),
  github: optionalUrlSchema.optional(),
  linkedin: optionalUrlSchema.optional(),
  website: optionalUrlSchema.optional(),
}).strict();

const updateMyProfileBodySchema = z.object({
  bio: z.string().max(1000).optional(),
  skills: z.array(z.string().trim().min(1)).max(100).optional(),
  phone: z.string().trim().max(40).optional(),
  avatarUrl: optionalUrlSchema.optional(),
  socialLinks: socialLinksSchema.optional(),
}).strict();

/** POST /admin/users - admin tạo tài khoản mới */
const createUserBodySchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(8, '"password" phải có tối thiểu 8 ký tự'),
  role: z.enum(allUserRoles, { message: `Vai trò không hợp lệ. Chỉ chấp nhận: ${allUserRoles.join(', ')}` }).optional().default(USER_ROLES.STUDENT),
  fullName: z.string().trim().optional().default(''),
  studentId: z.string().trim().optional().default(''),
  isEmailVerified: z.boolean().optional().default(false),
}).strict();

/** PATCH /admin/users/:id/role - admin đổi vai trò */
const updateUserRoleBodySchema = z.object({
  role: z.enum(allUserRoles, { message: `Vai trò không hợp lệ. Chỉ chấp nhận: ${allUserRoles.join(', ')}` }),
  reason: z.string().trim().optional().default(''),
  force: z.boolean().optional().default(false),
}).strict();

/** PATCH /admin/users/:id/status - admin khóa/mở khóa tài khoản */
const updateUserStatusBodySchema = z.object({
  status: z.enum(allUserStatuses, { message: `Trạng thái không hợp lệ. Chỉ chấp nhận: ${allUserStatuses.join(', ')}` }),
  reason: z.string().trim().optional().default(''),
  force: z.boolean().optional().default(false),
}).strict();

/** POST /admin/users/:id/reset-password - admin đặt lại mật khẩu */
const resetUserPasswordBodySchema = z.object({
  password: z.string().min(8, '"password" phải có tối thiểu 8 ký tự').optional(),
  sendResetEmail: z.boolean().optional().default(false),
  reason: z.string().trim().optional().default(''),
}).strict();

module.exports = {
  updateMyProfileBodySchema,
  createUserBodySchema,
  updateUserRoleBodySchema,
  updateUserStatusBodySchema,
  resetUserPasswordBodySchema,
};
