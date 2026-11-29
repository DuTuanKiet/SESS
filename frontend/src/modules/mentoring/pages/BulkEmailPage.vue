<template>
  <div class="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)] sm:p-6">
    <h2 class="text-base font-semibold tracking-tight text-[#0f172a]">Gửi Email Hàng Loạt đến Sinh viên</h2>
    <div>
      <p class="mb-2 text-xs font-medium text-slate-500">Chọn nhóm nhận</p>
      <div class="space-y-2">
        <label v-for="p in projects" :key="p.id || p._id" class="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" v-model="selected" :value="p.id || p._id" class="accent-[#1e3a8a]" /> {{ p.title || p.name }}
        </label>
      </div>
    </div>
    <div>
      <p class="mb-1 text-xs font-medium text-slate-500">Tiêu đề</p>
      <input v-model="subject" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0f172a] outline-none transition focus:border-[#1e3a8a] focus:ring-2 focus:ring-blue-500/15" />
    </div>
    <div>
      <p class="mb-1 text-xs font-medium text-slate-500">Nội dung</p>
      <textarea v-model="body" rows="6" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0f172a] outline-none transition focus:border-[#1e3a8a] focus:ring-2 focus:ring-blue-500/15"></textarea>
    </div>
    <button @click="send" class="rounded-lg bg-[#1e3a8a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#172554] focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/20">Gửi hàng loạt đến sinh viên</button>
    <p v-if="status" class="text-sm text-emerald-600">{{ status }}</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue"
import mentorService from "../common/services/mentorService"

const projects = ref([])
const groups = ref([])
const selected = ref([])
const subject = ref("")
const body = ref("")
const status = ref("")

const normalizeList = (res) => {
  if (Array.isArray(res)) return res
  if (res && Array.isArray(res.data)) return res.data
  if (res && Array.isArray(res.items)) return res.items
  return []
}

const fetchData = async () => {
  try {
    const res = await mentorService.getAssignedProjects()
    projects.value = normalizeList(res)
    groups.value = projects.value.map((p) => p.id || p._id)
  } catch (e) {
    projects.value = []
    groups.value = []
  }
}

const send = async () => {
  if (selected.value.length === 0) return
  try {
    const payload = {
      projectIds: selected.value,
      subject: subject.value,
      content: body.value,
    }
    await mentorService.sendBulkEmail(payload)
    status.value = "Đã gửi thành công"
  } catch (e) {
    status.value = "Gửi thất bại: " + (e.response?.data?.message || "")
  }
}

onMounted(fetchData)
</script>