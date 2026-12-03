<template>
  <AdminModal
    :is-open="isOpen"
    :title="currentStepTitle"
    :subtitle="currentStepSubtitle"
    max-width="5xl"
    :close-disabled="isSubmitting || currentStep === 3"
    @close="handleClose"
  >
    <!-- Step 1: Select Target & Download Template -->
    <div v-if="currentStep === 1" class="space-y-5">
      <div class="rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-sm font-semibold text-[#0B1F4B]">Bước 1/3: Chọn đối tượng nhập & Tải file mẫu</h3>
            <p class="mt-1 text-xs text-slate-500">
              Chọn nhóm tài khoản cần nhập, tải file Excel chuẩn CTUT về máy, điền dữ liệu và quay lại để nhập.
            </p>
          </div>
        </div>
      </div>

      <!-- Target Selection Cards -->
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label
          v-for="target in importTargets"
          :key="target.key"
          class="relative group cursor-pointer rounded-lg border-2 transition hover:border-[#1E56D9] hover:bg-[#F1F7FF]/80"
          :class="[
            'p-4 flex flex-col items-center gap-2.5',
            selectedTarget === target.key
              ? 'border-[#1E56D9] bg-[#EEF4FF] ring-2 ring-[#1E56D9]/20'
              : 'border-slate-200 bg-white'
          ]"
        >
          <input
            type="radio"
            :name="target.key"
            :value="target.key"
            v-model="selectedTarget"
            class="absolute inset-0 opacity-0 pointer-events-none peer"
            aria-label="Chọn nhập {{ target.label }}"
          />
          <div class="relative z-10 flex flex-col items-center gap-2 text-center">
            <div
              class="w-14 h-14 rounded-md flex items-center justify-center transition"
              :class="[
                'text-2xl',
                selectedTarget === target.key
                  ? target.activeBg
                  : target.inactiveBg
              ]"
            >
              <div class="w-7 h-7" :class="selectedTarget === target.key ? target.activeIconColor : target.inactiveIconColor" v-html="target.icon" />
            </div>
            <span class="text-sm font-semibold text-slate-900">{{ target.label }}</span>
            <span class="text-[11px] text-slate-500">{{ target.description }}</span>
          </div>
          <div
            v-if="selectedTarget === target.key"
            class="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#1E56D9] flex items-center justify-center"
          >
            <svg class="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
            </svg>
          </div>
        </label>
      </div>

      <!-- Download Template Section -->
      <div class="rounded-lg border border-slate-200 bg-white p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-900">Tải file mẫu cho: <span class="text-[#1E56D9]">{{ selectedTargetLabel }}</span></p>
            <p class="mt-1 text-xs text-slate-500">
              File Excel (.xlsx) chuẩn CTUT với tiêu đề cột tiếng Việt, dữ liệu ví dụ và định dạng đúng.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
              @click="downloadTemplate('csv')"
            >
              Mẫu .csv
            </button>
            <button
              type="button"
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary"
              @click="downloadTemplate('xlsx')"
            >
              <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Tải file mẫu (.xlsx)
            </button>
          </div>
        </div>
      </div>

      <!-- Upload Area -->
      <div
        class="rounded-lg border-2 border-dashed transition hover:border-[#1E56D9] hover:bg-[#F1F7FF]/80"
        :class="[
          'p-6 text-center',
          isDragOver ? 'border-[#1E56D9] bg-[#EEF4FF] ring-2 ring-[#1E56D9]/20' : 'border-[#C7D7F5] bg-[#F8FAFF]'
        ]"
        @dragover.prevent="isDragOver = true"
        @dragleave="isDragOver = false"
        @drop.prevent="handleFileDrop"
      >
        <svg class="w-10 h-10 mx-auto text-[#1E56D9]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p class="mt-2.5 text-sm font-semibold text-[#0B1F4B]">Kéo thả file Excel (.xlsx, .xls) hoặc CSV vào đây</p>
        <p class="mt-1 text-xs text-slate-500">Hoặc bấm nút bên dưới để chọn tệp từ máy tính (tối đa 10 MB)</p>
        <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
          <label class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary">
            <span>Chọn tệp từ máy tính</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              class="hidden"
              @change="handleFileInput"
              :disabled="isSubmitting"
            />
          </label>
        </div>
      </div>

      <!-- File Validation Error -->
      <div
        v-if="loadError"
        class="rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900"
      >
        <p class="font-semibold">Không thể đọc tệp vừa chọn</p>
        <p class="mt-1 leading-relaxed">{{ loadError }}</p>
        <div class="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
            @click="downloadTemplate('csv')"
          >
            Tải file mẫu (.csv)
          </button>
        </div>
      </div>

      <!-- File Selected Info & Options -->
      <div v-else-if="file && !analyzed" class="space-y-4">
        <div class="rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-md bg-[#EEF4FF] flex items-center justify-center">
                <svg class="w-5 h-5 text-[#1E56D9]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p class="text-sm font-semibold text-slate-900">{{ fileName }}</p>
                <p class="text-xs text-slate-500">{{ fileSizeText }} • {{ sheetNames.length > 1 ? sheetNames.length + ' trang tính' : sheetNames[0] }}</p>
              </div>
            </div>
            <button
              type="button"
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-300 hover:text-rose-600"
              @click="resetFile"
            >
              <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              Đổi file
            </button>
          </div>

          <div v-if="sheetNames.length > 1" class="mt-3 flex items-center gap-2">
            <label class="text-xs font-semibold text-slate-600">Trang tính (Sheet):</label>
            <select
              :value="activeSheet"
              class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#1E56D9]"
              @change="handleSheetChange($event.target.value)"
            >
              <option v-for="sn in sheetNames" :key="sn" :value="sn">{{ sn }}</option>
            </select>
          </div>
        </div>

        <!-- Column Mapping -->
        <details class="rounded-md border border-slate-200 bg-white/80 p-4">
          <summary class="cursor-pointer text-sm font-semibold text-slate-700 flex items-center gap-2">
            <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
            Kiểm tra & chỉnh ghép cột từ Excel (hệ thống đã tự ghép sẵn)
          </summary>
          <p class="mt-1.5 text-[11px] text-slate-500">
            Nếu file Excel của bạn đặt tên cột khác với mẫu, chỉ cần chọn lại cột tương ứng bên dưới:
          </p>
          <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div
              v-for="field in targetProfile.fields"
              :key="field.key"
              class="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2"
            >
              <label class="block text-[11px] font-semibold text-slate-700">
                {{ field.label }}
                <span v-if="field.required" class="text-rose-500 ml-0.5">*</span>
              </label>
              <select
                :value="mapping[field.key]"
                class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-[#1E56D9]"
                @change="handleMappingChange(field.key, $event.target.value)"
              >
                <option :value="-1">— Bỏ qua / Không có cột —</option>
                <option v-for="(header, idx) in headers" :key="idx" :value="idx">
                  Cột {{ idx + 1 }}: {{ header || '(Trống)' }}
                </option>
              </select>
            </div>
          </div>
        </details>

        <!-- Duplicate Handling & Options -->
        <div class="rounded-md border border-slate-200 bg-white p-4">
          <p class="text-sm font-semibold text-slate-700">Khi gặp dòng trùng Email / Mã số đã có:</p>
          <div class="mt-2.5 flex flex-wrap gap-4">
            <label class="flex cursor-pointer items-center gap-1.5">
              <input
                v-model="wizard.duplicateMode"
                type="radio"
                value="skip"
                class="h-3.5 w-3.5 accent-[#1E56D9]"
              />
              <span class="text-xs text-slate-700">Bỏ qua dòng trùng (giữ nguyên dữ liệu cũ)</span>
            </label>
            <label v-if="selectedTarget !== 'users'" class="flex cursor-pointer items-center gap-1.5">
              <input
                v-model="wizard.duplicateMode"
                type="radio"
                value="update"
                class="h-3.5 w-3.5 accent-[#1E56D9]"
              />
              <span class="text-xs text-slate-700">Cập nhật thông tin mới từ Excel</span>
            </label>
          </div>
        </div>

        <!-- Role-specific Options -->
        <div v-if="selectedTarget === 'users'" class="space-y-3 rounded-md border border-slate-200 bg-white p-4">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-xs font-semibold text-slate-700">Vai trò mặc định (khi cột Vai trò để trống)</label>
              <select
                v-model="wizard.defaultRole"
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#1E56D9]"
                @change="reanalyzeRows"
              >
                <option v-for="(label, key) in ASSIGNABLE_ROLES" :key="key" :value="key">{{ label }}</option>
              </select>
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-semibold text-slate-700">Cách cấp mật khẩu ban đầu</label>
              <select
                v-model="wizard.passwordMode"
                class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-[#1E56D9]"
              >
                <option value="random">Tự tạo mật khẩu ngẫu nhiên cho từng người (Khuyên dùng)</option>
                <option value="shared">Dùng 1 mật khẩu tạm chung cho cả danh sách</option>
                <option value="from_file">Lấy từ cột Mật khẩu trong file (trống sẽ tự tạo)</option>
              </select>
            </div>

            <div v-if="wizard.passwordMode === 'shared'" class="sm:col-span-2">
              <label class="mb-1.5 block text-xs font-semibold text-slate-700">Mật khẩu tạm dùng chung (tối thiểu 8 ký tự)</label>
              <div class="flex flex-wrap gap-2">
                <input
                  v-model="wizard.sharedPassword"
                  type="text"
                  class="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 outline-none focus:border-[#1E56D9]"
                />
                <button
                  type="button"
                  class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
                  @click="wizard.sharedPassword = generateTempPassword()"
                >
                  Tạo ngẫu nhiên
                </button>
              </div>
            </div>
          </div>

          <div class="space-y-2">
            <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                v-model="wizard.forceChangePassword"
                type="checkbox"
                class="h-3.5 w-3.5 accent-[#1E56D9]"
              />
              <span>Bắt buộc người dùng đổi mật khẩu ngay ở lần đăng nhập đầu tiên</span>
            </label>
            <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                v-model="wizard.autoSyncWhitelist"
                type="checkbox"
                class="h-3.5 w-3.5 accent-[#1E56D9]"
              />
              <span>
                Tự động bổ sung Sinh viên / Giám khảo vào Danh sách đủ điều kiện nếu chưa có tên
                <strong v-if="analyzed?.stats.missingWhitelistCount" class="text-[#1E56D9] ml-1">
                  ({{ analyzed.stats.missingWhitelistCount }} người)
                </strong>
              </span>
            </label>
            <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                v-model="wizard.autoCreateMentor"
                type="checkbox"
                class="h-3.5 w-3.5 accent-[#1E56D9]"
              />
              <span>Tự động khởi tạo hồ sơ Cố vấn cho tài khoản có vai trò Cố vấn</span>
            </label>
          </div>
        </div>

        <div v-if="selectedTarget === 'judges'" class="rounded-md border border-slate-200 bg-white p-4">
          <label class="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
                v-model="wizard.autoGenerateStaffCode"
              type="checkbox"
              class="h-3.5 w-3.5 accent-[#1E56D9]"
              @change="reanalyzeRows"
            />
            <span>
              Tự động cấp mã tạm (<code class="font-mono text-[#1E56D9]">BGK...</code>) cho chuyên gia doanh nghiệp / ngoài trường chưa có Mã cán bộ
            </span>
          </label>
        </div>
      </div>

      <!-- Next Button -->
      <div v-if="file" class="flex justify-end pt-2">
        <button
          type="button"
          :disabled="isSubmitting"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary disabled:cursor-not-allowed disabled:opacity-40"
          @click="goToStep(2)"
        >
          <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
          Kiểm tra dữ liệu
        </button>
      </div>
    </div>

    <!-- Step 2: Preview & Validate -->
    <div v-else-if="currentStep === 2" class="space-y-4">
      <div class="rounded-md border border-slate-200 bg-[#F8FAFC] p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-sm font-semibold text-slate-900">Bước 2/3: Xem trước & Kiểm tra lỗi từng dòng</p>
            <p class="mt-0.5 text-xs text-slate-500">
              Tệp: <span class="font-medium text-[#1E56D9]">{{ fileName }}</span> •
              <span class="ml-2">{{ analyzed?.stats.total || 0 }} dòng dữ liệu</span>
            </p>
          </div>
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
            @click="goToStep(1)"
          >
            <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
            Quay lại
          </button>
        </div>
      </div>

      <!-- Summary Stats -->
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-md border border-slate-200 bg-white p-3.5">
          <p class="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Tổng số dòng</p>
          <p class="mt-1 text-2xl font-bold text-slate-900">{{ analyzed?.stats.total || 0 }}</p>
        </div>
        <div class="rounded-md border border-emerald-200 bg-emerald-50/70 p-3.5">
          <p class="text-[11px] font-medium text-emerald-700 uppercase tracking-wider">Hợp lệ (sẽ nhập)</p>
          <p class="mt-1 text-2xl font-bold text-emerald-900">{{ analyzed?.stats.valid || 0 }}</p>
        </div>
        <div class="rounded-md border border-amber-200 bg-amber-50/70 p-3.5">
          <p class="text-[11px] font-medium text-amber-700 uppercase tracking-wider">Trùng lặp</p>
          <p class="mt-1 text-2xl font-bold text-amber-900">{{ analyzed?.stats.duplicate || 0 }}</p>
        </div>
        <div class="rounded-md border border-rose-200 bg-rose-50/70 p-3.5">
          <p class="text-[11px] font-medium text-rose-700 uppercase tracking-wider">Lỗi định dạng</p>
          <p class="mt-1 text-2xl font-bold text-rose-900">{{ analyzed?.stats.error || 0 }}</p>
        </div>
      </div>

      <!-- Cột bổ sung phát hiện từ Excel -->
      <div v-if="extraFields.length > 0" class="rounded-md border border-slate-200 bg-white p-4">
        <div class="flex items-center justify-between mb-3">
          <p class="text-sm font-semibold text-slate-900">
            Phát hiện <span class="text-[#1E56D9] font-bold">{{ extraFields.length }}</span> cột bổ sung từ file Excel
          </p>
          <p class="text-[11px] text-slate-500">
            Chọn cột cần lưu và sửa tên hiển thị (mẫu giá trị từ file).
          </p>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="ef in extraFields"
            :key="ef.key"
            class="rounded-lg border border-slate-200 p-3"
          >
            <div class="flex items-center justify-between mb-2">
              <label class="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  v-model="selectedExtraKeysMap[ef.key]"
                  class="h-3.5 w-3.5 accent-[#1E56D9]"
                />
                <span class="text-xs font-semibold text-slate-700 truncate">
                  {{ ef.label || ef.key }}
                </span>
              </label>
            </div>
            <label class="block text-[11px] text-slate-500 mb-1">Tên hiển thị</label>
            <input
              v-model="customLabels[ef.key]"
              type="text"
              class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#1E56D9]"
            />
            <p class="mt-1.5 text-[10.5px] text-slate-400">
              Mẫu: {{ (ef.sampleValues || []).join(', ') }}
            </p>
          </div>
        </div>
      </div>

      <!-- Filter Tabs -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="tab in previewFilterTabs"
            :key="tab.key"
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-xs transition"
              :class="
                wizard.statusFilter === tab.key
                ? 'bg-[#1E56D9] font-semibold text-white'
                : 'border border-slate-200 bg-white font-medium text-slate-700 hover:border-[#1E56D9] hover:text-[#1E56D9]'
            "
            @click="wizard.statusFilter = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>
        <button
          v-if="analyzed?.stats.error"
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
          @click="downloadErrors"
        >
          <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Tải {{ analyzed.stats.error }} dòng lỗi về sửa
        </button>
      </div>

      <!-- Preview Table -->
      <div class="no-scrollbar max-h-[320px] overflow-auto rounded-md border border-slate-200 bg-white">
        <table class="w-full text-xs">
          <thead class="sticky top-0 z-10">
            <tr class="gov-table-head">
              <th class="whitespace-nowrap px-3 py-2">Dòng</th>
              <th class="whitespace-nowrap px-3 py-2">{{ previewHeaders[0] }}</th>
              <th class="whitespace-nowrap px-3 py-2">{{ previewHeaders[1] }}</th>
              <th class="whitespace-nowrap px-3 py-2">{{ previewHeaders[2] }}</th>
              <th class="whitespace-nowrap px-3 py-2">{{ previewHeaders[3] }}</th>
              <th class="whitespace-nowrap px-3 py-2">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in filteredPreviewRows"
              :key="row.rowNumber"
              class="border-b border-slate-100 last:border-0 hover:bg-[#F8FAFC]"
            >
              <td class="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-slate-400">#{{ row.rowNumber }}</td>
              <td class="whitespace-nowrap px-3 py-2">
                <div v-if="selectedTarget === 'users'">
                  <span class="font-medium text-slate-800">{{ row.fullName || '—' }}</span>
                  <span v-if="row.code" class="ml-1 font-mono text-[11px] text-slate-400">{{ row.code }}</span>
                </div>
                <div v-else-if="selectedTarget === 'students'">
                  <span class="font-mono font-semibold text-slate-700">{{ row.studentId || '—' }}</span>
                </div>
                <div v-else>
                  <span class="font-mono font-semibold text-slate-700">{{ row.staffCode || '—' }}</span>
                </div>
              </td>
              <td class="whitespace-nowrap px-3 py-2">
                <div v-if="selectedTarget === 'users'">
                  <p class="text-slate-600">{{ row.email || '—' }}</p>
                </div>
                <div v-else-if="selectedTarget === 'students'">
                  <p class="font-medium text-slate-800">{{ row.fullName || '—' }}</p>
                  <p class="text-[11px] text-slate-400">{{ row.email || '—' }}</p>
                </div>
                <div v-else>
                  <p class="font-medium text-slate-800">{{ row.fullName || '—' }}</p>
                  <p class="text-[11px] text-slate-400">{{ row.email || '—' }}</p>
                </div>
              </td>
              <td class="whitespace-nowrap px-3 py-2">
                <div v-if="selectedTarget === 'users'">
                  <AdminStatusBadge :label="row.roleLabel" :tone="row.roleTone" />
                </div>
                <div v-else-if="selectedTarget === 'students'">
                  <p class="text-xs font-medium text-slate-800">{{ row.className || '—' }}</p>
                  <p class="text-[11px] text-slate-400">{{ row.faculty || '—' }}</p>
                </div>
                <div v-else>
                  <p class="text-xs font-medium text-slate-800">{{ row.unit || '—' }}</p>
                </div>
              </td>
              <td class="whitespace-nowrap px-3 py-2">
                <div v-if="selectedTarget === 'users'">
                  <p class="text-xs text-slate-500">{{ [row.unit, row.phone].filter(Boolean).join(' • ') || '—' }}</p>
                </div>
                <div v-else-if="selectedTarget === 'students'">
                  <p class="text-[11px] text-slate-400">CVHT: {{ row.advisorEmail || 'Chưa gắn' }}</p>
                </div>
                <div v-else>
                  <p class="text-xs text-slate-500">{{ row.phone || '—' }}</p>
                </div>
              </td>
              <td class="px-3 py-2">
                <AdminStatusBadge
                  :label="getRowStatusLabel(row)"
                  :tone="getRowStatusTone(row)"
                />
                <p v-if="row.warnings?.length" class="mt-0.5 text-[10.5px] text-amber-700">
                  {{ row.warnings.join(' • ') }}
                </p>
                <p v-if="row.status === 'error'" class="mt-0.5 text-[10.5px] text-rose-700 font-medium">
                  {{ row.note }}
                </p>
              </td>
            </tr>

            <tr v-if="!filteredPreviewRows.length">
              <td :colspan="6" class="px-4 py-6 text-center text-slate-400">Không có dòng nào ở nhóm lọc này.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="filteredPreviewRows.length > 40" class="text-[11px] text-slate-400 text-center">
        Đang hiển thị 40/{{ filteredPreviewRows.length }} dòng đầu để xem nhanh; toàn bộ dữ liệu hợp lệ vẫn sẽ được nhập đầy đủ.
      </p>

      <!-- Next Button -->
      <div class="flex justify-end pt-2">
        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
          @click="goToStep(1)"
        >
          <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
          Quay lại
        </button>
        <button
          type="button"
          :disabled="isSubmitting || actionableCount === 0"
          class="ml-2 inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary disabled:cursor-not-allowed disabled:opacity-40"
          @click="goToStep(3)"
        >
          <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
          Xác nhận nhập ({{ actionableCount }} dòng)
        </button>
      </div>
    </div>

    <!-- Step 3: Confirm Import -->
    <div v-else-if="currentStep === 3" class="space-y-5">
      <div class="rounded-md border border-emerald-200 bg-emerald-50/70 p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-sm font-bold text-emerald-900">Bước 3/3: Xác nhận nhập vào cơ sở dữ liệu</p>
            <p class="mt-1 text-xs text-emerald-800">
              Sẽ tạo mới <strong>{{ analyzed?.stats.valid || 0 }}</strong> tài khoản
                <template v-if="updateDuplicates && analyzed?.stats.duplicate">
                • Cập nhật <strong>{{ analyzed.stats.duplicate }}</strong> tài khoản trùng
              </template>.
            </p>
          </div>
        </div>
      </div>

      <div class="rounded-md border border-slate-200 bg-white p-5 space-y-4">
        <div>
          <p class="text-sm font-semibold text-slate-900">Tóm tắt hành động sẽ thực hiện:</p>
          <ul class="mt-2 space-y-1.5 text-xs text-slate-700">
            <li class="flex items-center gap-2">
              <svg class="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
              Tạo mới {{ analyzed?.stats.valid || 0 }} tài khoản {{ targetProfile.unitLabel }}
            </li>
            <li v-if="updateDuplicates && analyzed?.stats.duplicate" class="flex items-center gap-2">
              <svg class="w-4 h-4 text-amber-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
              Cập nhật {{ analyzed.stats.duplicate }} tài khoản trùng email
            </li>
            <li v-if="analyzed?.stats.error" class="flex items-center gap-2">
              <svg class="w-4 h-4 text-rose-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
              Bỏ qua {{ analyzed.stats.error }} dòng lỗi định dạng
            </li>
            <li v-if="selectedTarget === 'users' && wizard.autoSyncWhitelist && analyzed?.stats.missingWhitelistCount" class="flex items-center gap-2">
              <svg class="w-4 h-4 text-blue-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
              Tự động thêm {{ analyzed.stats.missingWhitelistCount }} hồ sơ vào Danh sách đủ điều kiện
            </li>
            <li v-if="selectedTarget === 'users' && wizard.autoCreateMentor" class="flex items-center gap-2">
              <svg class="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
              Tự động khởi tạo hồ sơ Cố vấn cho tài khoản vai trò Cố vấn
            </li>
          </ul>
        </div>

        <div class="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
          <p class="text-xs font-semibold text-slate-700">Cấu hình mật khẩu:</p>
          <p class="mt-1 text-xs text-slate-600">
            {{ wizard.passwordMode === 'random' ? 'Tự tạo mật khẩu ngẫu nhiên cho từng người (khuyên dùng)' :
               wizard.passwordMode === 'shared' ? 'Mật khẩu chung: ' + wizard.sharedPassword :
               'Lấy từ cột Mật khẩu trong file, trống sẽ tự tạo' }}
            • {{ wizard.forceChangePassword ? 'Bắt buộc đổi mật khẩu lần đầu đăng nhập' : 'Không bắt buộc đổi mật khẩu' }}
          </p>
        </div>
      </div>

      <!-- Final Action Buttons -->
      <div class="flex justify-end gap-2 pt-2">
        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
          @click="goToStep(2)"
        >
          <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
          Quay lại sửa
        </button>
        <button
          type="button"
          :disabled="isSubmitting"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary disabled:cursor-not-allowed disabled:opacity-40"
          @click="confirmImport"
        >
          <span v-if="isSubmitting" class="flex items-center gap-1.5">
            <svg class="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" /><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
            Đang nhập...
          </span>
          <span v-else>
            <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            Xác nhận nhập {{ actionableCount }} tài khoản hợp lệ
          </span>
        </button>
      </div>
    </div>

    <!-- Result Summary (after successful import) -->
    <div v-if="completedResult" class="space-y-4 animate-fade-in">
      <div class="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-sm font-bold text-emerald-900">Kết quả nhập danh sách tài khoản</p>
            <p class="mt-1 text-xs text-emerald-800">
              Cấp mới <strong>{{ completedResult.created }}</strong> tài khoản
              • Hợp lệ <strong>{{ completedResult.valid ?? 0 }}</strong>
              • Trùng <strong>{{ completedResult.duplicates ?? 0 }}</strong>
              • Bỏ qua <strong>{{ completedResult.skipped }}</strong>
              • Lỗi <strong>{{ completedResult.failed ?? 0 }}</strong>
              <template v-if="completedResult.syncedWhitelists">
                Đã tự đồng bộ <strong>{{ completedResult.syncedWhitelists }}</strong> hồ sơ vào danh sách duyệt.
              </template>
              <template v-if="completedResult.createdMentors">
                Đã khởi tạo <strong>{{ completedResult.createdMentors }}</strong> hồ sơ Cố vấn.
              </template>
            </p>
          </div>
          <div v-if="completedResult.issuedCredentials?.length" class="flex flex-wrap gap-2">
            <button
              type="button"
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary"
              @click="$emit('export-credentials', 'xlsx')"
            >
              <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Tải bảng tài khoản & mật khẩu tạm
            </button>
            <button
              type="button"
              class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
              @click="$emit('export-credentials', 'csv')"
            >
              Tải bản .csv
            </button>
          </div>
        </div>
        <p v-if="completedResult.issuedCredentials?.length" class="mt-2 text-[11px] text-emerald-700">
          Lưu ý cho cán bộ: Hãy tải ngay tệp trên để gửi thông tin đăng nhập cho người dùng. Vì lý do bảo mật, mật khẩu tạm không hiển thị lại sau khi đóng cửa sổ này.
        </p>
      </div>

      <ul v-if="completedResult.errors?.length" class="space-y-1 rounded border border-amber-200 p-3 text-xs text-amber-900">
        <li v-for="(item, index) in completedResult.errors" :key="index">
          {{ item.email || 'Dòng ' + (item.row || '') }} — {{ item.reason === 'Email already exists' ? 'Email đã tồn tại, giữ nguyên tài khoản' : item.reason }}
        </li>
      </ul>
      <div v-if="completedResult.issuedCredentials?.length" class="no-scrollbar overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table class="w-full text-xs">
          <thead>
            <tr class="gov-table-head">
              <th class="whitespace-nowrap px-3 py-2">Họ tên</th>
              <th class="whitespace-nowrap px-3 py-2">Email đăng nhập</th>
              <th class="whitespace-nowrap px-3 py-2">Vai trò</th>
              <th class="whitespace-nowrap px-3 py-2">Mật khẩu tạm</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in completedResult.issuedCredentials.slice(0, 15)"
              :key="item.email"
              class="border-b border-slate-100 last:border-0"
            >
              <td class="whitespace-nowrap px-3 py-2 font-medium text-slate-800">
                {{ item.name }}
                <span class="font-mono text-[11px] text-slate-400">{{ item.code }}</span>
              </td>
              <td class="whitespace-nowrap px-3 py-2 text-slate-600">{{ item.email }}</td>
              <td class="whitespace-nowrap px-3 py-2">{{ item.role }}</td>
              <td class="whitespace-nowrap px-3 py-2 font-mono font-semibold text-[#1E56D9]">{{ item.tempPassword }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="completedResult.issuedCredentials.length > 15" class="border-t border-slate-100 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
          Đang xem trước 15/{{ completedResult.issuedCredentials.length }} tài khoản mới. Bấm "Tải bảng tài khoản & mật khẩu tạm" ở trên để lấy đầy đủ.
        </p>
      </div>

      <div class="flex justify-end pt-2">
        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary"
          @click="handleClose"
        >
          <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          Hoàn tất & Đóng
        </button>
      </div>
    </div>

    <template #footer>
      <div v-if="!completedResult && currentStep < 3" class="w-full flex justify-end gap-2">
        <button
          v-if="currentStep > 1"
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9]"
          @click="goToStep(currentStep - 1)"
        >
          <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
          Quay lại
        </button>
        <button
          v-if="currentStep === 1"
          type="button"
          :disabled="isSubmitting"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E56D9] hover:text-[#1E56D9] disabled:cursor-not-allowed disabled:opacity-40"
          @click="$emit('close')"
        >
          Hủy
        </button>
        <button
          v-if="currentStep === 1 && file"
          type="button"
          :disabled="isSubmitting"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary disabled:cursor-not-allowed disabled:opacity-40"
          @click="goToStep(2)"
        >
          <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
          Kiểm tra dữ liệu
        </button>
        <button
          v-if="currentStep === 2"
          type="button"
          :disabled="isSubmitting || actionableCount === 0"
          class="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap gov-btn-primary disabled:cursor-not-allowed disabled:opacity-40"
          @click="goToStep(3)"
        >
          <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
          Xác nhận nhập ({{ actionableCount }} dòng)
        </button>
      </div>
    </template>
  </AdminModal>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useToastStore } from '@/stores/toast';
import { ASSIGNABLE_ROLES } from '@/modules/administration/constants/adminConstants';
import { adminService } from '@/modules/administration/services/adminService';
import {
  IMPORT_PROFILES,
  analyzeImportRows,
  detectColumnMapping,
  formatFileSize,
  generateTempPassword,
  readSpreadsheetFile,
} from '@/modules/administration/utils/directorySpreadsheet';
import AdminModal from '@/modules/administration/common/components/ui/AdminModal.vue';
import AdminStatusBadge from '@/modules/administration/common/components/ui/AdminStatusBadge.vue';

// Icons
// Icons as inline SVG strings
const Icons = {
  UserGroup: `<svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>`,
  AcademicCap: `<svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
  ShieldCheck: `<svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>`,
  UserPlus: `<svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>`,
};

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  existingUsers: {
    type: Array,
    default: () => [],
  },
  studentWhitelist: {
    type: Array,
    default: () => [],
  },
  judgeWhitelist: {
    type: Array,
    default: () => [],
  },
  mentorWhitelist: {
    type: Array,
    default: () => [],
  },
  importMode: {
    type: String,
    default: 'ALL_USERS',
  },
  isSubmitting: {
    type: Boolean,
    default: false,
  },
  completedResult: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['close', 'submit', 'export-credentials', 'export-template', 'export-errors']);

const toastStore = useToastStore();
const isDragOver = ref(false);
const currentStep = ref(1);

// Cột bổ sung (extraFields) phát hiện từ BE ở bước xem trước
const extraFields = ref([]);
const customLabels = reactive({});
const selectedExtraKeysMap = reactive({});
const selectedExtraKeys = computed(() =>
  Object.keys(selectedExtraKeysMap).filter((key) => selectedExtraKeysMap[key]),
);

const wizard = reactive({
  file: null,
  fileName: '',
  fileSizeText: '',
  sheetNames: [],
  activeSheet: '',
  headers: [],
  rawRows: [],
  mapping: {},
  duplicateMode: 'skip',
  statusFilter: 'all',
  defaultRole: 'student',
  passwordMode: 'random',
  sharedPassword: '',
  forceChangePassword: true,
  autoSyncWhitelist: true,
  autoCreateMentor: true,
  autoGenerateStaffCode: true,
  loadError: '',
  analyzed: null,
});

const importTargets = [
  {
    key: 'users',
    label: 'Tài khoản hệ thống',
    description: 'Sinh viên, Cố vấn, Giảng viên, Giám khảo',
    icon: Icons.UserGroup,
    activeBg: 'bg-[#EEF4FF]',
    inactiveBg: 'bg-[#F1F7FF]',
    activeIconColor: 'text-[#1E56D9]',
    inactiveIconColor: 'text-[#1E56D9]/60',
  },
  {
    key: 'students',
    label: 'Sinh viên hợp lệ',
    description: 'Danh sách được phép đăng nhập cuộc thi',
    icon: Icons.AcademicCap,
    activeBg: 'bg-[#DBF0ED]',
    inactiveBg: 'bg-[#ECFDF5]',
    activeIconColor: 'text-[#0D9488]',
    inactiveIconColor: 'text-[#0D9488]/60',
  },
  {
    key: 'judges',
    label: 'Ban Giám khảo',
    description: 'Giảng viên & Chuyên gia doanh nghiệp',
    icon: Icons.ShieldCheck,
    activeBg: 'bg-[#FFF7ED]',
    inactiveBg: 'bg-[#FFFAEB]',
    activeIconColor: 'text-[#D97706]',
    inactiveIconColor: 'text-[#D97706]/60',
  },
  {
    key: 'mixed',
    label: 'Tổng hợp nhiều vai trò',
    description: 'File Excel chứa nhiều đối tượng cùng lúc',
    icon: Icons.UserPlus,
    activeBg: 'bg-[#F5F0FF]',
    inactiveBg: 'bg-[#FAF5FF]',
    activeIconColor: 'text-[#6366F1]',
    inactiveIconColor: 'text-[#6366F1]/60',
  },
];

const selectedTarget = ref('users');

const selectedTargetLabel = computed(() => {
  const target = importTargets.find((t) => t.key === selectedTarget.value);
  return target?.label || '';
});

const targetProfile = computed(() => IMPORT_PROFILES[selectedTarget.value] || IMPORT_PROFILES.users);

const file = computed(() => wizard.file);
const fileName = computed(() => wizard.fileName);
const fileSizeText = computed(() => wizard.fileSizeText);
const sheetNames = computed(() => wizard.sheetNames);
const activeSheet = computed(() => wizard.activeSheet);
const headers = computed(() => wizard.headers);
const mapping = computed(() => wizard.mapping);
const loadError = computed(() => wizard.loadError);
const analyzed = computed(() => wizard.analyzed);

const previewFilterTabs = computed(() => {
  const stats = wizard.analyzed?.stats;
  if (!stats) return [];
  return [
    { key: 'all', label: `Tất cả (${stats.total})` },
    { key: 'valid', label: `Hợp lệ (${stats.valid})` },
    { key: 'duplicate', label: `Trùng lặp (${stats.duplicate})` },
    { key: 'error', label: `Cần sửa lỗi (${stats.error})` },
  ];
});

const filteredPreviewRows = computed(() => {
  const rows = wizard.analyzed?.rows || [];
  if (wizard.statusFilter === 'all') return rows;
  return rows.filter((r) => r.status === wizard.statusFilter);
});

const updateDuplicates = computed(() => selectedTarget.value !== 'users' && wizard.duplicateMode === 'update');

const actionableCount = computed(() => {
  const stats = wizard.analyzed?.stats;
  if (!stats) return 0;
  return stats.valid + (updateDuplicates.value ? stats.duplicate : 0);
});

const previewHeaders = computed(() => {
  if (selectedTarget.value === 'users') return ['Họ tên & Mã', 'Email', 'Vai trò', 'Đơn vị / SĐT'];
  if (selectedTarget.value === 'students') return ['MSSV', 'Họ tên & Email', 'Lớp / Khoa', 'CVHT / SĐT'];
  return ['Mã CB', 'Họ tên & Email', 'Khoa / Đơn vị', 'SĐT'];
});

const currentStepTitle = computed(() => {
  if (props.completedResult) return 'Nhập danh sách hoàn tất';
  if (currentStep.value === 1) return 'Nhập danh sách tài khoản từ Excel/CSV';
  if (currentStep.value === 2) return 'Xem trước & Kiểm tra dữ liệu';
  return 'Xác nhận nhập vào cơ sở dữ liệu';
});

const currentStepSubtitle = computed(() => {
  if (props.completedResult) return 'Kết quả nhập hàng loạt tài khoản';
  if (currentStep.value === 1) return 'Chọn đối tượng, tải file mẫu, chọn tệp và cấu hình tùy chọn';
  if (currentStep.value === 2) return 'Rà soát từng dòng, lọc trạng thái, xác nhận trước khi lưu';
  return 'Xác nhận cấu hình và thực hiện nhập vào CSDL';
});

function resetWizardState() {
  isDragOver.value = false;
  currentStep.value = 1;
  selectedTarget.value = 'users';
  wizard.file = null;
  wizard.fileName = '';
  wizard.fileSizeText = '';
  wizard.sheetNames = [];
  wizard.activeSheet = '';
  wizard.headers = [];
  wizard.rawRows = [];
  wizard.mapping = {};
  wizard.duplicateMode = 'skip';
  wizard.statusFilter = 'all';
  wizard.defaultRole = 'student';
  wizard.passwordMode = 'random';
  wizard.sharedPassword = generateTempPassword();
  wizard.forceChangePassword = true;
  wizard.autoSyncWhitelist = true;
  wizard.autoCreateMentor = true;
  wizard.autoGenerateStaffCode = true;
  wizard.loadError = '';
  wizard.analyzed = null;
  extraFields.value = [];
  Object.keys(customLabels).forEach((k) => delete customLabels[k]);
  Object.keys(selectedExtraKeysMap).forEach((k) => delete selectedExtraKeysMap[k]);
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      resetWizardState();
    }
  }
);

watch(
  () => props.importMode,
  (mode) => {
    if (props.isOpen) {
      // Pre-select target based on importMode
      if (mode === 'STUDENT_WHITELIST') {
        selectedTarget.value = 'students';
      } else if (mode === 'JUDGE_WHITELIST') {
        selectedTarget.value = 'judges';
      } else if (mode === 'MENTOR') {
        selectedTarget.value = 'users';
        wizard.defaultRole = 'mentor';
      } else {
        selectedTarget.value = 'users';
        wizard.defaultRole = 'student';
      }
    }
  },
  { immediate: true }
);

watch(
  () => props.completedResult,
  (val) => {
    if (val) {
      currentStep.value = 4; // Result step
    }
  }
);

function handleFileInput(event) {
  const file = event.target?.files?.[0];
  processSelectedFile(file);
  if (event.target) event.target.value = '';
}

function handleFileDrop(event) {
  isDragOver.value = false;
  const file = event.dataTransfer?.files?.[0];
  processSelectedFile(file);
}

async function processSelectedFile(file) {
  if (!file) return;
  const result = await readSpreadsheetFile(file);
  if (!result.ok) {
    wizard.loadError = result.errorMessage;
    wizard.analyzed = null;
    return;
  }
  wizard.loadError = '';
  wizard.file = file;
  wizard.fileName = file.name;
  wizard.fileSizeText = formatFileSize(file.size);
  wizard.sheetNames = result.sheetNames;
  wizard.activeSheet = result.activeSheet;
  wizard.headers = result.headers;
  wizard.rawRows = result.rawRows;
  wizard.mapping = detectColumnMapping(result.headers, selectedTarget.value);
  wizard.statusFilter = 'all';
  wizard.sharedPassword = generateTempPassword();
  reanalyzeRows();
  await fetchExtraFieldsFromPreview();
}

async function handleSheetChange(sheetName) {
  if (!wizard.file) return;
  const result = await readSpreadsheetFile(wizard.file, sheetName);
  if (!result.ok) {
    toastStore.add({ message: result.errorMessage, type: 'error' });
    return;
  }

  wizard.activeSheet = result.activeSheet;
  wizard.headers = result.headers;
  wizard.rawRows = result.rawRows;
  wizard.mapping = detectColumnMapping(result.headers, selectedTarget.value);
  reanalyzeRows();
  await fetchExtraFieldsFromPreview();
}
function handleMappingChange(fieldKey, colValue) {
  wizard.mapping[fieldKey] = Number(colValue);
  reanalyzeRows();
}

function reanalyzeRows() {
  if (!wizard.headers.length && !wizard.rawRows.length) return;
  wizard.analyzed = analyzeImportRows(
    {
      kind: selectedTarget.value,
      rawRows: wizard.rawRows,
      mapping: wizard.mapping,
      defaultRole: wizard.defaultRole,
      autoGenerateStaffCode: wizard.autoGenerateStaffCode,
    },
    {
      existingUsers: props.existingUsers,
      studentWhitelist: props.studentWhitelist,
      judgeWhitelist: props.judgeWhitelist,
      mentorWhitelist: props.mentorWhitelist,
    }
  );
}

async function fetchExtraFieldsFromPreview() {
  if (!wizard.headers.length || !wizard.rawRows.length) {
    extraFields.value = [];
    return;
  }
  const rows = wizard.rawRows.map((cols) => {
    const obj = {};
    wizard.headers.forEach((h, i) => {
      obj[String(h || '')] = String(cols[i] ?? '');
    });
    return obj;
  });
  try {
    const res = await adminService.previewUsersImport(rows);
    const payload = res?.data?.data || res?.data || res || {};
    const ef = Array.isArray(payload.extraFields) ? payload.extraFields : [];
    extraFields.value = ef;
    Object.keys(customLabels).forEach((k) => delete customLabels[k]);
    Object.keys(selectedExtraKeysMap).forEach((k) => delete selectedExtraKeysMap[k]);
    ef.forEach((f) => {
      const key = String(f.key || '');
      if (!key) return;
      customLabels[key] = String(f.label || key);
      selectedExtraKeysMap[key] = true;
    });
  } catch {
    extraFields.value = [];
  }
}

function getRowStatusLabel(row) {
  if (row.status === 'valid') {
    return updateDuplicates.value ? 'Sẵn sàng' : row.note;
  }
  if (row.status === 'duplicate') {
    return updateDuplicates.value ? 'Sẽ cập nhật lại' : 'Bỏ qua (trùng)';
  }
  return row.note;
}

function getRowStatusTone(row) {
  if (row.status === 'valid') return 'green';
  if (row.status === 'duplicate') return updateDuplicates.value ? 'green' : 'amber';
  return 'rose';
}

function downloadTemplate(format) {
  const mode = props.importMode;
  if (mode === 'STUDENT_WHITELIST') {
    emit('export-template', { format, type: 'students' });
  } else if (mode === 'JUDGE_WHITELIST') {
    emit('export-template', { format, type: 'judges' });
  } else if (mode === 'MENTOR') {
    emit('export-template', { format, type: 'mentor' });
  } else {
    emit('export-template', { format, type: 'users' });
  }
}

function downloadErrors() {
  if (wizard.analyzed) {
    emit('export-errors', { headers: wizard.headers, rows: wizard.analyzed.rows });
  }
}

function resetFile() {
  wizard.file = null;
  wizard.fileName = '';
  wizard.fileSizeText = '';
  wizard.sheetNames = [];
  wizard.activeSheet = '';
  wizard.headers = [];
  wizard.rawRows = [];
  wizard.mapping = {};
  wizard.analyzed = null;
  wizard.loadError = '';
  extraFields.value = [];
  Object.keys(customLabels).forEach((k) => delete customLabels[k]);
  Object.keys(selectedExtraKeysMap).forEach((k) => delete selectedExtraKeysMap[k]);
}

function goToStep(step) {
  if (step === 2 && !wizard.file) {
    toastStore.add({ message: 'Vui lòng chọn tệp Excel hoặc CSV trước.', type: 'warning' });
    return;
  }
  if (step === 3 && actionableCount.value === 0) {
    toastStore.add({ message: 'Chưa có dòng dữ liệu hợp lệ để nhập.', type: 'warning' });
    return;
  }
  currentStep.value = step;
}

async function confirmImport() {
  if (!wizard.analyzed || !wizard.file) return;

  const importConfig = {
    kind: selectedTarget.value,
    file: wizard.file,
    fileName: wizard.fileName,
    analyzed: wizard.analyzed,
    headers: [...wizard.headers],
    duplicateMode: updateDuplicates.value ? 'update' : 'skip',
    defaultRole: wizard.defaultRole,
    passwordMode: wizard.passwordMode,
    sharedPassword: wizard.sharedPassword,
    forceChangePassword: wizard.forceChangePassword,
    autoSyncWhitelist: wizard.autoSyncWhitelist,
    autoCreateMentor: wizard.autoCreateMentor,
    autoGenerateStaffCode: wizard.autoGenerateStaffCode,
    selectedExtraKeys: Object.keys(selectedExtraKeysMap).filter((key) => selectedExtraKeysMap[key]),
    customLabels: { ...customLabels },
  };

  emit('submit', importConfig);
}

function handleClose() {
  emit('close');
  resetWizardState();
}
</script>

<style scoped>
@keyframes fade-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in { animation: fade-in 0.25s ease-out; }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>