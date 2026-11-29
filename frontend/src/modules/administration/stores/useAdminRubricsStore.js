import { computed, reactive, ref } from 'vue';
import { defineStore } from 'pinia';
import { useToastStore } from '@/stores/toast';
import { adminService } from '@/modules/administration/services/adminService';
import { httpClient } from '@/services/http/httpClient';

/**
 * Store Pinia quản lý trạng thái nghiệp vụ Bộ tiêu chí đánh giá (Rubrics)
 */
export const useAdminRubricsStore = defineStore('adminRubrics', () => {
  const toastStore = useToastStore();

  // Khởi tạo state rỗng (chờ kết nối BE)
  const rubrics = ref([]);
  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const errorMessage = ref('');

  // Chế độ hiển thị: 'grid' (danh sách thẻ) hoặc 'detail' (chi tiết 1 bộ tiêu chí)
  const viewMode = ref('grid');
  const selectedRubricId = ref('');

  // Bộ lọc tìm kiếm & trạng thái
  const filters = reactive({
    keyword: '',
    status: 'ALL',
  });

  // Thông báo toast tiện ích
  function notify(message, type = 'success') {
    toastStore.add({ message, type });
  }

  // Đảm bảo cấu trúc mảng hợp lệ khi khởi tạo
  function initialize() {
    if (!Array.isArray(rubrics.value)) {
      rubrics.value = [];
    }
  }

  // Thống kê KPI tổng quan
  const kpiStats = computed(() => {
    const list = rubrics.value || [];
    return {
      total: list.length,
      active: list.filter((r) => r.status === 'Active').length,
      draft: list.filter((r) => r.status === 'Draft').length,
      deprecated: list.filter((r) => r.status === 'Deprecated').length,
    };
  });

  // Danh sách đã lọc theo từ khóa và trạng thái, sắp xếp 3 mẫu theo thứ tự vòng thi
  const filteredRubrics = computed(() => {
    const list = rubrics.value || [];
    const kw = filters.keyword.trim().toLowerCase();
    const st = filters.status;

    const formTypeRank = { ARTICLE: 0, POSTER: 1, PITCHING: 2 };

    return list
      .filter((r) => {
        const matchStatus = st === 'ALL' || !st || r.status === st;
        const matchKeyword =
          !kw ||
          r.name.toLowerCase().includes(kw) ||
          String(r.version).includes(kw) ||
          (r.description && r.description.toLowerCase().includes(kw));
        return matchStatus && matchKeyword;
      })
      .sort((a, b) => {
        const ra = formTypeRank[a.formType] ?? 99;
        const rb = formTypeRank[b.formType] ?? 99;
        if (ra !== rb) return ra - rb;
        return String(a.code || a.name || '').localeCompare(String(b.code || b.name || ''));
      });
  });

  // Bộ tiêu chí đang được chọn trong Detail View
  const selectedRubric = computed(() => {
    const list = rubrics.value || [];
    return list.find((r) => r.id === selectedRubricId.value) || list[0] || null;
  });

  // Tổng trọng số của bộ tiêu chí đang chọn
  const selectedRubricTotalWeight = computed(() => {
    if (!selectedRubric.value || !Array.isArray(selectedRubric.value.criteria)) return 0;
    return selectedRubric.value.criteria.reduce(
      (sum, c) => sum + (Number(c.weight) || 0),
      0
    );
  });

  // Kiểm tra bộ tiêu chí đã hoàn thiện đủ 100% trọng số chưa
  const isSelectedRubricComplete = computed(() => selectedRubricTotalWeight.value === 100);

  // Kiểm tra bộ tiêu chí có cho phép chỉnh sửa không (không cho phép nếu đã Deprecated)
  const isSelectedRubricEditable = computed(
    () => selectedRubric.value?.status !== 'Deprecated'
  );

  // Kiểm tra xem có bộ lọc nào đang được kích hoạt hay không
  const hasFilters = computed(
    () => Boolean(filters.keyword.trim()) || (filters.status && filters.status !== 'ALL')
  );

  // Điều hướng giữa Grid và Detail
  function openDetail(id) {
    selectedRubricId.value = id;
    viewMode.value = 'detail';
  }

  function backToGrid() {
    viewMode.value = 'grid';
  }

  function clearFilters() {
    filters.keyword = '';
    filters.status = 'ALL';
  }

  // Chuẩn hóa 1 bản ghi rubric từ API (đồng bộ _id/id, description/desc, minScore/min, maxScore/max)
  function normalizeRubric(raw = {}) {
    const id = String(raw._id || raw.id || '');
    const criteria = Array.isArray(raw.criteria)
      ? raw.criteria
          .map((c, idx) => ({
            id: String(c._id || c.id || `c-${idx}`),
            code: c.code || '',
            groupNo: Number(c.groupNo ?? 0),
            groupTitle: c.groupTitle || '',
            name: c.name || '',
            description: c.description || c.desc || '',
            desc: c.description || c.desc || '',
            weight: Number(c.weight) || 0,
            minScore: Number(c.minScore ?? c.min ?? 0),
            maxScore: Number(c.maxScore ?? c.max ?? 10),
            min: Number(c.minScore ?? c.min ?? 0),
            max: Number(c.maxScore ?? c.max ?? 10),
            order: Number(c.order ?? idx),
          }))
          .sort((a, b) => a.order - b.order)
      : [];
    return {
      id,
      _id: raw._id || id,
      code: raw.code || '',
      formType: raw.formType || '',
      name: raw.name || '',
      description: raw.description || '',
      version: Number(raw.version ?? 1),
      status: raw.status || 'Draft',
      maxTotalScore: Number(raw.maxTotalScore ?? 100),
      totalWeight:
        raw.totalWeight != null ? Number(raw.totalWeight) : criteria.reduce((s, c) => s + c.weight, 0),
      criteria,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    };
  }

  async function loadRubrics() {
    isLoading.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.listRubrics({ limit: 100 });
      // adminService trả về res.data (body) = { success, code, message, data: { rubrics, pagination } }
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data?.rubrics)
          ? res.data.rubrics
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.rubrics)
              ? res.rubrics
              : [];
      rubrics.value = list.map(normalizeRubric);
    } catch (err) {
      errorMessage.value = err.message || 'Không tải được danh sách bộ tiêu chí.';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function getRubric(id) {
    isLoading.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.getRubric(id);
      const raw = res?.data || res;
      return normalizeRubric(raw);
    } catch (err) {
      errorMessage.value = err.message || 'Không tải được chi tiết bộ tiêu chí.';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function getRubricVersions(id) {
    isLoading.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.getRubricVersions(id);
      return res;
    } catch (err) {
      errorMessage.value = err.message || 'Không tải được danh sách phiên bản.';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  // Thêm bộ tiêu chí mới (gọi BE)
  async function createRubric({ name, description, code = '', formType = '' }) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const payload = {
        name: name.trim(),
        description: (description || '').trim(),
      };
      if (code) payload.code = code.trim();
      if (formType) payload.formType = formType;
      const res = await adminService.createRubric(payload);
      await loadRubrics();
      const created = res?.data || res;
      notify(`Đã tạo mới bộ tiêu chí «${created?.name || name}» (Bản nháp).`);
      return created;
    } catch (err) {
      errorMessage.value = err.message || 'Không tạo được bộ tiêu chí.';
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  // Cập nhật thông tin cơ bản bộ tiêu chí (gọi BE)
  async function updateRubric(id, { name, description }) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.updateRubric(id, {
        name: name.trim(),
        description: (description || '').trim(),
      });
      // Nếu rubric đang ACTIVE, BE tự nhân bản sang Version mới → làm mới danh sách
      await loadRubrics();
      const updated = res?.data || res;
      notify(`Đã cập nhật thông tin bộ tiêu chí «${updated?.name || name}».`);
      return updated;
    } catch (err) {
      errorMessage.value = err.message || 'Không cập nhật được bộ tiêu chí.';
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  // Kích hoạt áp dụng bộ tiêu chí (gọi BE; hiển thị rõ lỗi từ BE nếu tổng trọng số != 100%)
  async function activateRubric(id) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.activateRubric(id);
      await loadRubrics();
      notify(`Đã kích hoạt bộ tiêu chí thành công.`);
      return res;
    } catch (err) {
      errorMessage.value = err.message || 'Không kích hoạt được bộ tiêu chí.';
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  // Thêm tiêu chí con vào bộ tiêu chí (gọi BE)
  async function addCriterion(rubricId, criterionData) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.addCriterion(rubricId, {
        name: criterionData.name.trim(),
        description: (criterionData.desc || criterionData.description || '').trim(),
        weight: Number(criterionData.weight) || 0,
        minScore: Number.isFinite(Number(criterionData.min ?? criterionData.minScore))
          ? Number(criterionData.min ?? criterionData.minScore)
          : 0,
        maxScore: Number.isFinite(Number(criterionData.max ?? criterionData.maxScore))
          ? Number(criterionData.max ?? criterionData.maxScore)
          : 10,
        order: Number(criterionData.order) || 0,
      });
      await loadRubrics();
      const created = res?.data || res;
      notify(`Đã thêm tiêu chí «${created?.name || criterionData.name}».`);
      return created;
    } catch (err) {
      errorMessage.value = err.message || 'Không thêm được tiêu chí.';
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  // Cập nhật tiêu chí con (gọi BE)
  async function updateCriterion(rubricId, criterionId, criterionData) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      const res = await adminService.updateCriterion(rubricId, criterionId, {
        name: criterionData.name.trim(),
        description: (criterionData.desc || criterionData.description || '').trim(),
        weight: Number(criterionData.weight) || 0,
        minScore: Number.isFinite(Number(criterionData.min ?? criterionData.minScore))
          ? Number(criterionData.min ?? criterionData.minScore)
          : 0,
        maxScore: Number.isFinite(Number(criterionData.max ?? criterionData.maxScore))
          ? Number(criterionData.max ?? criterionData.maxScore)
          : 10,
      });
      await loadRubrics();
      const updated = res?.data || res;
      notify(`Đã cập nhật tiêu chí «${updated?.name || criterionData.name}».`);
      return updated;
    } catch (err) {
      errorMessage.value = err.message || 'Không cập nhật được tiêu chí.';
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  // Xóa tiêu chí con (gọi BE)
  async function deleteCriterion(rubricId, criterionId) {
    isSubmitting.value = true;
    errorMessage.value = '';
    try {
      await adminService.deleteCriterion(rubricId, criterionId);
      await loadRubrics();
      notify(`Đã xóa tiêu chí.`);
    } catch (err) {
      errorMessage.value = err.message || 'Không xóa được tiêu chí.';
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  // Tải file mẫu CSV
  function downloadTemplate() {
    const headers = ['STT', 'Tên tiêu chí', 'Mô tả', 'Trọng số (%)', 'Điểm tối thiểu', 'Điểm tối đa'];
    const sampleRows = [
      ['1', 'Tính mới & sáng tạo', 'Mức độ đột phá và độc đáo', '30', '0', '10'],
      ['2', 'Tính khả thi', 'Nguồn lực, lộ trình kỹ thuật', '25', '0', '10'],
      ['3', 'Mô hình kinh doanh', 'Doanh thu, thị trường mục tiêu', '25', '0', '10'],
      ['4', 'Năng lực đội ngũ', 'Phân bổ vai trò thành viên', '20', '0', '10'],
    ];

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...sampleRows.map((r) => r.map((c) => `"${c}"`).join(','))].join(
        '\n'
      );

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'mau-nhap-bo-tieu-chi.csv';
    link.click();
    URL.revokeObjectURL(link.href);

    notify('Đã tải xuống file CSV mẫu.');
  }

  // Xuất danh sách tiêu chí ra file CSV
  function exportRubricCsv(rubricId) {
    const rubric = rubrics.value.find((r) => r.id === rubricId) || selectedRubric.value;
    if (!rubric) return;

    if (!rubric.criteria || !rubric.criteria.length) {
      notify('Bộ tiêu chí hiện chưa có tiêu chí nào để xuất.', 'warning');
      return;
    }

    const safeName = rubric.name.toLowerCase().replace(/[^a-z0-9]/gi, '-');
    const fileName = `bo-tieu-chi-${safeName}-v${rubric.version}.csv`;
    const headers = ['STT', 'Tên tiêu chí', 'Mô tả', 'Trọng số (%)', 'Điểm tối thiểu', 'Điểm tối đa'];
    const rows = rubric.criteria.map((c, idx) => [
      String(idx + 1),
      c.name || '',
      c.desc || '',
      String(c.weight || 0),
      String(c.min ?? 0),
      String(c.max ?? 10),
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(link.href);

    notify(`Đã xuất ${rubric.criteria.length} tiêu chí ra file ${fileName}.`);
  }

  // Xuất phiếu chấm mẫu Excel chuẩn CTUT (mẫu trống hoặc đã điền)
  async function exportRubricExcel(rubricId, filled = false) {
    try {
      isSubmitting.value = true;
      const url = `/evaluation-rubrics/${rubricId}/export-excel${filled ? '?filled=true' : ''}`;
      const res = await httpClient.get(url, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      const rubric = rubrics.value.find((r) => r.id === rubricId) || selectedRubric.value;
      const suffix = filled ? '_da_cham' : '_mau';
      link.download = `Phieu_Danh_Gia_${rubric?.formType || 'Mau'}_${rubric?.name || 'rubric'}_v${rubric?.version || 1}${suffix}.xlsx`;
      link.click();
      URL.revokeObjectURL(link.href);
      notify(filled ? 'Đã xuất phiếu chấm đã điền (.xlsx).' : 'Đã xuất phiếu chấm mẫu (.xlsx).');
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Xuất Excel thất bại.';
      errorMessage.value = msg;
      notify(msg, 'error');
    } finally {
      isSubmitting.value = false;
    }
  }

  // Xuất trọn bộ 3 mẫu phiếu chấm Excel
  async function exportAllRubricsExcel() {
    try {
      isSubmitting.value = true;
      const res = await httpClient.get('/evaluation-rubrics/export-all-excel', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Phieu_Danh_Gia_Tron_Bo_3_Mau_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(link.href);
      notify('Đã xuất trọn bộ 3 mẫu phiếu chấm (.xlsx).');
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Xuất Excel thất bại.';
      errorMessage.value = msg;
      notify(msg, 'error');
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    rubrics,
    isLoading,
    isSubmitting,
    errorMessage,
    viewMode,
    selectedRubricId,
    filters,
    kpiStats,
    filteredRubrics,
    selectedRubric,
    selectedRubricTotalWeight,
    isSelectedRubricComplete,
    isSelectedRubricEditable,
    hasFilters,
    initialize,
    loadRubrics,
    getRubric,
    getRubricVersions,
    openDetail,
    backToGrid,
    clearFilters,
    createRubric,
    updateRubric,
    activateRubric,
    addCriterion,
    updateCriterion,
    deleteCriterion,
    downloadTemplate,
    exportRubricCsv,
    exportRubricExcel,
    exportAllRubricsExcel,
  };
});
