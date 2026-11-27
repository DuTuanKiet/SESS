<template>
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" @click.self="emit('close')">
      <div class="w-full max-w-3xl bg-white rounded-xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4 sticky top-0 bg-white z-10">
          <h3 class="text-lg font-semibold text-slate-900">Chi tiết giảng viên cố vấn</h3>
          <div class="flex items-center gap-2">
            <button type="button" class="gov-btn-secondary text-xs" @click="emit('edit', mentor.id)">Chỉnh sửa</button>
            <button type="button" class="gov-btn-danger text-xs" @click="emit('toggle-status', mentor.id)">
              {{ mentor.status === 'ACTIVE' ? 'Tạm khóa' : 'Mở khóa' }}
            </button>
            <button type="button" class="text-slate-400 hover:text-slate-600 text-xl leading-none" @click="emit('close')">×</button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-5 space-y-5">
          <!-- Thông tin cơ bản -->
          <div class="gov-panel p-5">
            <h4 class="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <span class="w-1.5 h-1.5 rounded-full bg-[#0B1F3A]"></span>
              Thông tin cơ bản
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p class="text-slate-400 text-xs uppercase tracking-wider mb-0.5">Họ và tên</p>
                <p class="font-semibold text-slate-900">{{ mentor.fullName || mentor.name }}</p>
              </div>
              <div>
                <p class="text-slate-400 text-xs uppercase tracking-wider mb-0.5">Mã giảng viên</p>
                <p class="font-mono text-slate-700">{{ mentor.staffCode || mentor.code || 'Chưa có mã' }}</p>
              </div>
              <div>
                <p class="text-slate-400 text-xs uppercase tracking-wider mb-0.5">Email</p>
                <p class="text-slate-700">{{ mentor.email }}</p>
              </div>
              <div>
                <p class="text-slate-400 text-xs uppercase tracking-wider mb-0.5">Số điện thoại</p>
                <p class="text-slate-700">{{ mentor.phone || 'Chưa cập nhật' }}</p>
              </div>
              <div>
                <p class="text-slate-400 text-xs uppercase tracking-wider mb-0.5">Khoa / Đơn vị</p>
                <p class="text-slate-700">{{ mentor.faculty || mentor.unit || 'Chưa cập nhật' }}</p>
              </div>
              <div>
                <p class="text-slate-400 text-xs uppercase tracking-wider mb-0.5">Trạng thái</p>
                <span
                  class="gov-status-dot inline-flex"
                  :class="mentor.status === 'ACTIVE' ? 'gov-status-active' : 'gov-status-suspended'"
                >
                  {{ mentor.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm khóa' }}
                </span>
              </div>
            </div>
          </div>

          <!-- Chuyên môn -->
          <div class="gov-panel p-5">
            <h4 class="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <span class="w-1.5 h-1.5 rounded-full bg-[#0B1F3A]"></span>
              Chuyên môn / Lĩnh vực hướng dẫn
            </h4>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="(exp, idx) in (mentor.expertise || mentor.fields || [])"
                :key="idx"
                class="gov-tag"
              >
                {{ exp }}
              </span>
              <span v-if="!(mentor.expertise?.length || mentor.fields?.length)" class="text-slate-400 italic">
                Chưa cập nhật
              </span>
            </div>
          </div>

          <!-- Dự án đang hướng dẫn -->
          <div class="gov-panel p-5">
            <div class="flex items-center justify-between mb-4">
              <h4 class="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <span class="w-1.5 h-1.5 rounded-full bg-[#0B1F3A]"></span>
                Dự án đang hướng dẫn
              </h4>
              <span class="text-xs text-slate-500">{{ mentor.activeProjectsCount || mentor.activeProjects || 0 }} / {{ mentor.maxProjects || 2 }} dự án</span>
            </div>
            <div v-if="mentor.activeProjects?.length" class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead>
                  <tr class="gov-table-head text-left">
                    <th class="px-4 py-2.5">Mã dự án</th>
                    <th class="px-4 py-2.5">Tên dự án</th>
                    <th class="px-4 py-2.5">Lĩnh vực</th>
                    <th class="px-4 py-2.5">Trạng thái</th>
                    <th class="px-4 py-2.5">Ngày phân công</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="proj in mentor.activeProjects" :key="proj.projectId || proj._id" class="border-b border-slate-100 last:border-0">
                    <td class="px-4 py-2.5 font-mono text-slate-700">{{ proj.projectId?.code || proj.code || '—' }}</td>
                    <td class="px-4 py-2.5 text-slate-900">{{ proj.projectId?.name || proj.projectId?.title || proj.name || '—' }}</td>
                    <td class="px-4 py-2.5 text-slate-600">{{ proj.projectId?.field || proj.field || '—' }}</td>
                    <td class="px-4 py-2.5">
                      <span class="gov-status-dot gov-status-active">Đang cố vấn</span>
                    </td>
                    <td class="px-4 py-2.5 text-slate-500">{{ proj.assignedAt ? new Date(proj.assignedAt).toLocaleDateString('vi-VN') : '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="text-center py-6 text-slate-400">
              Giảng viên này chưa hướng dẫn dự án nào.
            </div>
          </div>

          <!-- Dự án đã kết thúc -->
          <div class="gov-panel p-5" v-if="mentor.pastProjects?.length">
            <h4 class="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <span class="w-1.5 h-1.5 rounded-full bg-[#0B1F3A]"></span>
              Dự án đã kết thúc ({{ mentor.pastProjects.length }})
            </h4>
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead>
                  <tr class="gov-table-head text-left">
                    <th class="px-4 py-2.5">Mã dự án</th>
                    <th class="px-4 py-2.5">Tên dự án</th>
                    <th class="px-4 py-2.5">Trạng thái kết thúc</th>
                    <th class="px-4 py-2.5">Ngày kết thúc</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="proj in mentor.pastProjects" :key="proj.projectId || proj._id" class="border-b border-slate-100 last:border-0">
                    <td class="px-4 py-2.5 font-mono text-slate-700">{{ proj.projectId?.code || proj.code || '—' }}</td>
                    <td class="px-4 py-2.5 text-slate-900">{{ proj.projectId?.name || proj.projectId?.title || proj.name || '—' }}</td>
                    <td class="px-4 py-2.5 text-slate-500">{{ proj.assignmentStatus || proj.status }}</td>
                    <td class="px-4 py-2.5 text-slate-500">{{ proj.endedAt ? new Date(proj.endedAt).toLocaleDateString('vi-VN') : '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
const props = defineProps({
  isOpen: Boolean,
  mentor: { type: Object, required: true },
});

const emit = defineEmits(['close', 'edit', 'toggle-status']);
</script>