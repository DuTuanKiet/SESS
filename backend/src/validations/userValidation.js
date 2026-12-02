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
  fullName: z.string().trim().max(200).optional().default(''),
  studentId: z.string().trim().max(50).optional().default(''),
  dateOfBirth: z.string().trim().optional().default(''),
  gender: z.enum(['M', 'F', 'OTHER']).optional(),
  citizenId: z.string().trim().max(50).optional().default(''),
  bankAccountNumber: z.string().trim().max(100).optional().default(''),
  bankName: z.string().trim().max(200).optional().default(''),
  bankBranch: z.string().trim().max(200).optional().default(''),
  accountHolderName: z.string().trim().max(200).optional().default(''),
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

const passwordStrength = z.string().min(8).refine((v) =>
  /[A-Z]/.test(v) && /[a-z]/.test(v) && /[0-9]/.test(v) && /[^A-Za-z0-9]/.test(v), 'Mật khẩu phải có chữ hoa, chữ thường, số và ký tự đặc biệt.');

/** POST /admin/users/:id/reset-password - admin đặt lại mật khẩu */
const resetUserPasswordBodySchema = z.object({
  newPassword: passwordStrength.optional(),
  password: passwordStrength.optional(),
  mustChangePassword: z.boolean().optional().default(false),
  mustChangeOnNextLogin: z.boolean().optional(),
  sendEmail: z.boolean().optional().default(false),
  sendResetEmail: z.boolean().optional(),
  notifyEmail: z.boolean().optional(),
  reason: z.string().trim().optional().default(''),
}).strict().transform((data) => {
  if (data.password && !data.newPassword) data.newPassword = data.password;
  if (data.mustChangeOnNextLogin !== undefined) data.mustChangePassword = data.mustChangeOnNextLogin;
  if (data.notifyEmail !== undefined) data.sendEmail = data.notifyEmail;
  if (data.sendResetEmail !== undefined) data.sendEmail = data.sendResetEmail;
  return data;
});

/** PATCH /admin/users/:id - admin cập nhật thông tin tài khoản (fullName, studentId, className, faculty, phoneNumber, advisorEmail) */
const updateUserBodySchema = z.object({
  fullName: z.string().trim().max(200).optional(),
  studentId: z.string().trim().max(50).optional(),
  className: z.string().trim().max(100).optional(),
  faculty: z.string().trim().max(200).optional(),
  phoneNumber: z.string().trim().max(40).optional(),
  advisorEmail: z.string().trim().toLowerCase().email('Email cố vấn không hợp lệ.').optional().or(z.literal('')),
  code: z.string().trim().max(50).optional(),
  phone: z.string().trim().max(40).optional(),
  dateOfBirth: z.string().trim().optional(),
  gender: z.enum(['M', 'F', 'OTHER']).optional(),
  citizenId: z.string().trim().max(50).optional(),
  bankAccountNumber: z.string().trim().max(100).optional(),
  bankName: z.string().trim().max(200).optional(),
  bankBranch: z.string().trim().max(200).optional(),
  accountHolderName: z.string().trim().max(200).optional(),
  extraFields: z.record(z.any()).optional(),
  extraFieldLabels: z.record(z.string()).optional(),
}).strict().transform((data) => {
  if (data.code && !data.studentId) data.studentId = data.code;
  if (data.phone && !data.phoneNumber) data.phoneNumber = data.phone;
  return data;
});

module.exports = {
  updateMyProfileBodySchema,
  createUserBodySchema,
  updateUserRoleBodySchema,
  updateUserStatusBodySchema,
  resetUserPasswordBodySchema,
  updateUserBodySchema,
};
