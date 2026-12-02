import { computed, reactive, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { useToastStore } from '@/stores/toast';
import { adminService } from '@/modules/administration/services/adminService';
import { useAdminCompetitionsStore } from '@/modules/administration/stores/useAdminCompetitionsStore';
import { useAdminProjectsStore } from '@/modules/administration/stores/useAdminProjectsStore';
import {
  computeVotingKpis,
  filterNewsItems,
  filterRewardClaims,
  filterVotingCampaigns,
  getCampaignProjectCandidates,
  sortAndFilterCampaignProjects,
} from '@/modules/administration/utils/awardsNewsHelpers';
import {
  slicePaginatedItems,
} from '@/modules/administration/utils/projectManagementHelpers';

const VALID_AWARDS_TABS = new Set(['awards-claims', 'awards-votes', 'awards-appeals', 'awards-news']);

function createEmptyAwardsNewsState() {
  return {
    rewardClaims: [],
    votingCampaigns: [],
    newsItems: [],
    appeals: [],
  };
}

/**
 * Pinia store quản lý Trao giải, Bình chọn công khai và Tin tức & Thông báo.
 */
export const useAdminAwardsNewsStore = defineStore('adminAwardsNews', () => {
  const toastStore = useToastStore();

  const rawState = ref(createEmptyAwardsNewsState());
  const isSubmitting = ref(false);

  const activeTab = ref('awards-claims');
  const selectedCampaignId = ref('');

  const rewardFilters = reactive({
    keyword: '',
    status: '',
  });

  const voteFilters = reactive({
    keyword: '',
    status: '',
    competitionId: '',
  });

  const voteProjectKeyword = ref('');

  // Đối soát danh sách Gmail bình chọn
  const campaignVoters = reactive({
    campaignId: '',
    campaignTitle: '',
    items: [],
    pagination: { currentPage: 1, totalPages: 1, totalRecords: 0 },
    filters: { keyword: '' },
    loading: false,
  });

  const newsFilters = reactive({
    keyword: '',
    category: '',
  });

  const appealFilters = reactive({
    keyword: '',
    status: '',
  });

  const pagination = reactive({
    rewardClaims: { page: 1, pageSize: 5 },
    votingCampaigns: { page: 1, pageSize: 6 },
    campaignProjects: { page: 1, pageSize: 5 },
    newsItems: { page: 1, pageSize: 5 },
    appeals: { page: 1, pageSize: 5 },
  });

  watch(rewardFilters, () => {
    pagination.rewardClaims.page = 1;
  });

  watch(voteFilters, () => {
    pagination.votingCampaigns.page = 1;
  });

  watch(voteProjectKeyword, () => {
    pagination.campaignProjects.page = 1;
  });

  watch(newsFilters, () => {
    pagination.newsItems.page = 1;
  });

  watch(appealFilters, () => {
    pagination.appeals.page = 1;
  });

  function notify(message, type = 'success') {
    toastStore.add({ message, type });
  }

  // Đọc danh sách cuộc thi & dự án trực tiếp từ store tương ứng
  const competitionOptions = computed(() => {
    const storeList = useAdminCompetitionsStore().competitions;
    return Array.isArray(storeList) ? storeList : [];
  });

  const projectsLookup = computed(() => {
    const storeList = useAdminProjectsStore().projects;
    return Array.isArray(storeList) ? storeList : [];
  });

  const rewardClaims = computed(() => rawState.value.rewardClaims || []);
  const votingCampaigns = computed(() => rawState.value.votingCampaigns || []);
  const newsItems = computed(() => rawState.value.newsItems || []);

  // Dẫn xuất trực tiếp từ votingCampaigns để tránh lệch trạng thái giữa list chiến dịch và dự án
  const publicVotes = computed(() => votingCampaigns.value.flatMap((vc) => vc.projects || []));

  const hasRewardFilters = computed(() =>
    Boolean(rewardFilters.keyword.trim() || rewardFilters.status)
  );
  const filteredRewardClaims = computed(() =>
    filterRewardClaims(rewardClaims.value, rewardFilters)
  );
  const paginatedRewardClaims = computed(() =>
    slicePaginatedItems(
      filteredRewardClaims.value,
      pagination.rewardClaims.page,
      pagination.rewardClaims.pageSize
    )
  );

  const votingKpis = computed(() => computeVotingKpis(votingCampaigns.value));
  const hasVoteFilters = computed(() =>
    Boolean(voteFilters.keyword.trim() || voteFilters.status || voteFilters.competitionId)
  );
  const filteredVotingCampaigns = computed(() =>
    filterVotingCampaigns(votingCampaigns.value, voteFilters)
  );
  const paginatedVotingCampaigns = computed(() =>
    slicePaginatedItems(
      filteredVotingCampaigns.value,
      pagination.votingCampaigns.page,
      pagination.votingCampaigns.pageSize
    )
  );

  const selectedCampaign = computed(
    () => votingCampaigns.value.find((vc) => vc.id === selectedCampaignId.value) || null
  );

  const selectedCampaignDetail = computed(() =>
    sortAndFilterCampaignProjects(
      selectedCampaign.value,
      voteProjectKeyword.value,
      projectsLookup.value
    )
  );

  const paginatedCampaignProjects = computed(() =>
    slicePaginatedItems(
      selectedCampaignDetail.value.rows,
      pagination.campaignProjects.page,
      pagination.campaignProjects.pageSize
    )
  );

  const hasNewsFilters = computed(() =>
    Boolean(newsFilters.keyword.trim() || newsFilters.category)
  );
  const filteredNewsItems = computed(() => filterNewsItems(newsItems.value, newsFilters));
  const paginatedNewsItems = computed(() =>
    slicePaginatedItems(
      filteredNewsItems.value,
      pagination.newsItems.page,
      pagination.newsItems.pageSize
    )
  );

  const appeals = computed(() => rawState.value.appeals || []);
  const hasAppealFilters = computed(() =>
    Boolean(appealFilters.keyword.trim() || appealFilters.status)
  );
  const filteredAppeals = computed(() => {
    const list = appeals.value;
    const kw = appealFilters.keyword.trim().toLowerCase();
    const st = appealFilters.status;
    return list.filter((a) => {
      const matchStatus = !st || a.status === st;
      const matchKeyword = !kw || (a.applicantName || '').toLowerCase().includes(kw) || (a.reason || '').toLowerCase().includes(kw) || (a.projectCode || '').toLowerCase().includes(kw);
      return matchStatus && matchKeyword;
    });
  });
  const paginatedAppeals = computed(() =>
    slicePaginatedItems(
      filteredAppeals.value,
      pagination.appeals.page,
      pagination.appeals.pageSize
    )
  );

  function setActiveTab(tabKey) {
    if (!VALID_AWARDS_TABS.has(tabKey)) return;
    activeTab.value = tabKey;
  }

  // ---- Live API adapters ----
  function extractItems(response) {
    const payload = response?.data;
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.records)) return payload.records;
    if (Array.isArray(payload?.newsItems)) return payload.newsItems;
    if (Array.isArray(payload?.campaigns)) return payload.campaigns;
    if (Array.isArray(response?.items)) return response.items;
    return [];
  }

  function ddmmyyyyToIsoStart(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/.exec(str);
    if (!m) return '';
    const [, d, mo, y, h, mi] = m;
    return new Date(
      Number(y),
      Number(mo) - 1,
      Number(d),
      Number(h),
      Number(mi)
    ).toISOString();
  }

  function parseAwardRank(raw) {
    if (!raw) return { rank: '—', prizeName: '', cashAmount: 0, decisionNumber: '' };
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
        return { rank: raw, prizeName: '', cashAmount: 0, decisionNumber: '' };
      } catch {
        return { rank: raw, prizeName: '', cashAmount: 0, decisionNumber: '' };
      }
    }
    if (typeof raw === 'object') return raw;
    return { rank: '—', prizeName: '', cashAmount: 0, decisionNumber: '' };
  }

  function formatVnDate(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      const pad = (n) => String(n).padStart(2, '0');
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return String(iso);
    }
  }

  function normalizeRewardClaimFromApi(raw = {}) {
    const project = raw.projectId || {};
    const user = raw.submittedBy || {};
    const awardObj = parseAwardRank(raw.awardRank || project.award);
    return {
      id: String(raw._id || raw.id),
      projectCode: project.code || raw.projectCode || '—',
      awardRank: awardObj.rank || '—',
      prizeName: awardObj.prizeName || '',
      cashAmount: Number(awardObj.cashAmount) || 0,
      decisionNumber: awardObj.decisionNumber || '',
      submittedBy: user.fullName || user.email || raw.submittedBy || 'Sinh viên',
      accountNumber: raw.accountNumber || '—',
      accountHolder: raw.accountHolder || '—',
      bankName: raw.bankName || '—',
      idCardNumber: raw.idCardNumber || '—',
      taxCode: raw.taxCode || '',
      status: raw.status || 'PENDING',
      note: raw.reviewNote || raw.note || '',
      submittedAt: formatVnDate(raw.submittedAt),
    };
  }

  function normalizeVotingCampaignFromApi(raw = {}) {
    const isPublic = Boolean(raw.isPublic);
    const status = raw.status || (isPublic ? 'ACTIVE' : 'DRAFT');
    return {
      id: String(raw._id || raw.id),
      title: raw.title || 'Cuộc bình chọn chưa đặt tên',
      slug: raw.slug || '',
      competitionId: String(raw.competitionId?._id || raw.competitionId || ''),
      competitionTitle: raw.competitionTitle || '',
      startDate: raw.startAt || '',
      endDate: raw.endAt || '',
      isPublic,
      status,
      description: raw.description || '',
      totalVoters: Number(raw.totalVoters) || 0,
      votes24h: Number(raw.votes24h) || 0,
      projects: [],
    };
  }

  function normalizeNewsFromApi(raw = {}) {
    return {
      id: String(raw._id || raw.id),
      title: raw.title || 'Bản tin chưa đặt tên',
      category: raw.category || 'Thông báo',
      status: raw.isPublished === false ? 'DRAFT' : 'PUBLISHED',
      isPublished: raw.isPublished !== false,
      summary: raw.summary || '',
      publishedAt: raw.publishedAt
        ? new Date(raw.publishedAt).toLocaleDateString('vi-VN')
        : '',
      isPinned: Boolean(raw.isPinned),
    };
  }

  async function loadAwardsNewsData({ silent = true } = {}) {
    isSubmitting.value = true;
    try {
      await Promise.all([
        loadRewardClaims({ silent }),
        loadVotingCampaigns({ silent }),
        loadNews({ silent }),
        loadReferenceData({ silent }),
      ]);
      if (!silent) notify('Đã đồng bộ dữ liệu Trao giải, Bình chọn & Tin tức.');
      return true;
    } catch (error) {
      if (!silent) notify(error?.message || 'Không tải được dữ liệu.', 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function loadReferenceData({ silent = true } = {}) {
    try {
      const projectsStore = useAdminProjectsStore();
      if (typeof projectsStore.loadProjectsData === 'function') {
        await projectsStore.loadProjectsData({ silent });
      }
    } catch {
      if (!silent) notify('Không tải được danh sách dự án tham chiếu.', 'warning');
    }
  }

  async function loadRewardClaims({ silent = true } = {}) {
    try {
      const res = await adminService.listRewardClaims({ limit: 100 });
      const records = res?.data?.records || extractItems(res);
      rawState.value.rewardClaims = records.map(normalizeRewardClaimFromApi);
      return true;
    } catch (error) {
      if (!silent) notify(error?.message || 'Không tải được hồ sơ nhận giải.', 'error');
      return false;
    }
  }

  async function loadVotingCampaigns({ silent = true } = {}) {
    try {
      const [res, projectsRes, votesRes] = await Promise.all([
        adminService.listVotingCampaigns({ limit: 100 }),
        adminService.listAdminProjects({ limit: 200 }).catch(() => null),
        adminService.listVotes({ limit: 500 }).catch(() => null),
      ]);

      // Bản đồ số phiếu thật theo projectId
      const voteCountByProject = new Map();
      extractItems(votesRes).forEach((v) => {
        const pid = String(v.projectId?._id || v.projectId || '');
        if (pid) voteCountByProject.set(pid, (voteCountByProject.get(pid) || 0) + 1);
      });
      const projectMeta = new Map();
      extractItems(projectsRes).forEach((p) => {
        projectMeta.set(String(p._id || p.id), { code: p.code || '', title: p.title || p.name || '' });
      });

      rawState.value.votingCampaigns = extractItems(res).map((raw) => {
        const vc = normalizeVotingCampaignFromApi(raw);
        const lockedSet = new Set((raw.lockedProjectIds || []).map((id) => String(id)));
        vc.projects = (raw.projectIds || []).map((pid) => {
          const key = String(pid?._id || pid);
          const meta = projectMeta.get(key) || {};
          return {
            id: key,
            projectCode: meta.code || '—',
            projectTitle: meta.title || '',
            totalVotes: voteCountByProject.get(key) || 0,
            votes24h: 0,
            anomalyStatus: 'NORMAL',
            isLocked: lockedSet.has(key),
          };
        });
        return vc;
      });
      return true;
    } catch (error) {
      if (!silent) notify(error?.message || 'Không tải được chiến dịch bình chọn.', 'error');
      return false;
    }
  }

  async function loadNews({ silent = true } = {}) {
    try {
      const res = await adminService.listNews({ limit: 100 });
      rawState.value.newsItems = extractItems(res).map(normalizeNewsFromApi);
      return true;
    } catch (error) {
      if (!silent) notify(error?.message || 'Không tải được bản tin.', 'error');
      return false;
    }
  }

  async function loadAppeals({ silent = true } = {}) {
    try {
      const res = await adminService.listAppeals({ limit: 100 });
      rawState.value.appeals = extractItems(res).map(normalizeAppealFromApi);
      return true;
    } catch (error) {
      if (!silent) notify(error?.message || 'Không tải được danh sách phúc khảo.', 'error');
      return false;
    }
  }

  function normalizeAppealFromApi(raw = {}) {
    const project = raw.projectId || {};
    const user = raw.applicantId || raw.userId || {};
    return {
      id: String(raw._id || raw.id),
      projectCode: project.code || raw.projectCode || '—',
      projectTitle: project.title || project.name || '',
      applicantName: user.fullName || user.name || raw.applicantName || '',
      applicantEmail: user.email || raw.applicantEmail || '',
      reason: raw.reason || raw.content || '',
      status: raw.status || 'PENDING',
      adminResponse: raw.adminResponse || raw.response || '',
      createdAt: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString('vi-VN') : '',
      updatedAt: raw.updatedAt ? new Date(raw.updatedAt).toLocaleDateString('vi-VN') : '',
    };
  }

  function setRewardFilter(key, value) {
    if (!(key in rewardFilters)) return;
    rewardFilters[key] = String(value ?? '');
  }

  function resetRewardFilters() {
    rewardFilters.keyword = '';
    rewardFilters.status = '';
    pagination.rewardClaims.page = 1;
  }

  function setVoteFilter(key, value) {
    if (!(key in voteFilters)) return;
    voteFilters[key] = String(value ?? '');
  }

  function resetVoteFilters() {
    voteFilters.keyword = '';
    voteFilters.status = '';
    voteFilters.competitionId = '';
    pagination.votingCampaigns.page = 1;
  }

  function setVoteProjectKeyword(value) {
    voteProjectKeyword.value = String(value ?? '');
  }

  function setNewsFilter(key, value) {
    if (!(key in newsFilters)) return;
    newsFilters[key] = String(value ?? '');
  }

  function resetNewsFilters() {
    newsFilters.keyword = '';
    newsFilters.category = '';
    pagination.newsItems.page = 1;
  }

  function setAppealFilter(key, value) {
    if (!(key in appealFilters)) return;
    appealFilters[key] = String(value ?? '');
  }

  function resetAppealFilters() {
    appealFilters.keyword = '';
    appealFilters.status = '';
    pagination.appeals.page = 1;
  }

  function setPage(kind, nextPage) {
    if (!pagination[kind]) return;
    pagination[kind].page = Math.max(1, Number(nextPage) || 1);
  }

  function setPageSize(kind, nextSize) {
    if (!pagination[kind]) return;
    pagination[kind].pageSize = Math.max(1, Number(nextSize) || 5);
    pagination[kind].page = 1;
  }

  function openVotingDetail(campaignId) {
    const target = votingCampaigns.value.find((vc) => vc.id === campaignId);
    if (!target) return false;
    selectedCampaignId.value = target.id;
    voteProjectKeyword.value = '';
    pagination.campaignProjects.page = 1;
    return true;
  }

  function closeVotingDetail() {
    selectedCampaignId.value = '';
    voteProjectKeyword.value = '';
    pagination.campaignProjects.page = 1;
  }

  function getProjectCandidatesByCompetition(competitionId) {
    return getCampaignProjectCandidates(
      competitionOptions.value,
      projectsLookup.value,
      competitionId
    );
  }

  function findProjectByIdOrCode(identifier) {
    const key = String(identifier || '').trim();
    if (!key) return null;
    return projectsLookup.value.find((p) => p.id === key || p.code === key) || null;
  }

  async function reviewRewardClaim(claimId, { status, note } = {}) {
    const target = rawState.value.rewardClaims.find((rc) => rc.id === claimId);
    if (!target) return false;

    isSubmitting.value = true;
    try {
      await adminService.reviewRewardClaim(claimId, {
        status: String(status || target.status),
        reviewNote: String(note ?? '').trim(),
      });
      target.status = String(status || target.status);
      target.note = String(note ?? '').trim();

      notify(`Đã cập nhật hồ sơ nhận giải ${target.projectCode}.`);
      await loadRewardClaims({ silent: true });
      return true;
    } catch (error) {
      notify(error?.message || 'Không cập nhật được hồ sơ nhận giải.', 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function toggleCampaignPublic(campaignId) {
    const campaign = rawState.value.votingCampaigns.find((vc) => vc.id === campaignId);
    if (!campaign) return false;

    const oldPublic = campaign.isPublic;
    const nextIsPublic = !campaign.isPublic;

    isSubmitting.value = true;
    try {
      await adminService.updateVotingCampaign(campaignId, { isPublic: nextIsPublic });
      if (nextIsPublic !== oldPublic) {
        await adminService.updateVotingCampaignStatus(campaignId, {
          status: nextIsPublic ? 'ACTIVE' : 'CLOSED',
        });
      }
      campaign.isPublic = nextIsPublic;
      campaign.status = nextIsPublic ? 'ACTIVE' : 'CLOSED';

      notify(
        campaign.isPublic
          ? `Đã công khai cuộc bình chọn «${campaign.title}».`
          : `Đã đóng bình chọn «${campaign.title}».`
      );
      await loadVotingCampaigns({ silent: true });
      return true;
    } catch (error) {
      notify(error?.message || 'Không cập nhật được trạng thái bình chọn.', 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function saveVotingCampaign(campaignId, payload = {}) {
    const title = String(payload.title || '').trim();
    const competitionId = String(payload.competitionId || '').trim();
    const status = String(payload.status || 'PUBLISHED').trim();
    const startDate = String(payload.startDate || '').trim();
    const endDate = String(payload.endDate || '').trim();
    const description = String(payload.description || '').trim();
    const selectedCodes = Array.isArray(payload.selectedCodes)
      ? payload.selectedCodes.map(String).filter(Boolean)
      : [];

    if (!title) {
      notify('Vui lòng nhập tiêu đề cuộc bình chọn.', 'warning');
      return false;
    }
    if (!startDate || !endDate) {
      notify('Vui lòng nhập đầy đủ thời gian bắt đầu và kết thúc bình chọn.', 'warning');
      return false;
    }
    if (!selectedCodes.length) {
      notify('Vui lòng chọn ít nhất một dự án tham gia cuộc bình chọn.', 'warning');
      return false;
    }

    const startAt = ddmmyyyyToIsoStart(startDate);
    const endAt = ddmmyyyyToIsoStart(endDate);
    if (!startAt || !endAt) {
      notify('Thời gian bình chọn không đúng định dạng DD/MM/YYYY HH:mm.', 'warning');
      return false;
    }

    const projectIds = selectedCodes
      .map((code) => findProjectByIdOrCode(code)?.id)
      .filter(Boolean);
    if (projectIds.length !== selectedCodes.length) {
      notify('Một số dự án đã chọn không hợp lệ. Vui lòng tải lại danh sách.', 'warning');
      return false;
    }

    const isPublic = status === 'PUBLISHED';
    const apiStatus = isPublic ? 'ACTIVE' : status === 'CLOSED' ? 'CLOSED' : 'DRAFT';
    const apiPayload = {
      title,
      competitionId: competitionId || null,
      projectIds,
      description,
      startAt,
      endAt,
      isPublic,
    };

    isSubmitting.value = true;
    try {
      if (campaignId) {
        await adminService.updateVotingCampaign(campaignId, apiPayload);
        if (apiStatus) {
          await adminService.updateVotingCampaignStatus(campaignId, { status: apiStatus });
        }
        notify(`Đã lưu cập nhật cuộc bình chọn «${title}».`);
      } else {
        await adminService.createVotingCampaign({ ...apiPayload, status: apiStatus });
        notify(`Đã tạo thành công cuộc bình chọn «${title}».`);
      }
      await loadVotingCampaigns({ silent: true });
      return true;
    } catch (error) {
      notify(error?.message || 'Không lưu được cuộc bình chọn.', 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function toggleVoteLock(voteId) {
    const campaignId = selectedCampaignId.value;
    let targetProject = null;
    let owningCampaign = null;
    rawState.value.votingCampaigns.forEach((vc) => {
      const found = (vc.projects || []).find((p) => p.id === voteId);
      if (found) {
        targetProject = found;
        owningCampaign = vc;
      }
    });
    if (!targetProject || !owningCampaign) {
      notify('Không tìm thấy dự án trong cuộc bình chọn.', 'warning');
      return false;
    }

    const nextLocked = !targetProject.isLocked;
    try {
      await adminService.toggleProjectVoteLock(owningCampaign.id, voteId, nextLocked);
      notify(
        nextLocked
          ? `Đã tạm khóa bình chọn cho ${targetProject.projectCode}.`
          : `Đã mở lại bình chọn cho ${targetProject.projectCode}.`
      );
      await loadVotingCampaigns({ silent: true });
      return true;
    } catch (error) {
      notify(error?.message || 'Không thể cập nhật trạng thái khóa bình chọn.', 'error');
      return false;
    }
  }

  async function loadCampaignVoters(campaignId, campaignTitle = '') {
    campaignVoters.campaignId = campaignId;
    campaignVoters.campaignTitle = campaignTitle;
    campaignVoters.filters.keyword = '';
    campaignVoters.pagination.currentPage = 1;
    campaignVoters.loading = true;
    try {
      const res = await adminService.listCampaignVoters(campaignId, {
        page: campaignVoters.pagination.currentPage,
        limit: 50,
      });
      campaignVoters.items =
        Array.isArray(res?.data?.items) ? res.data.items : Array.isArray(res?.items) ? res.items : [];
      const pag = res?.data?.pagination || res?.pagination || {};
      campaignVoters.pagination = {
        currentPage: Number(pag.currentPage || 1),
        totalPages: Number(pag.totalPages || 1),
        totalRecords: Number(pag.totalRecords || 0),
      };
      return true;
    } catch (error) {
      notify(error?.message || 'Không tải được danh sách người bình chọn.', 'error');
      return false;
    } finally {
      campaignVoters.loading = false;
    }
  }

  function setCampaignVotersFilter(keyword) {
    campaignVoters.filters.keyword = String(keyword || '');
    campaignVoters.pagination.currentPage = 1;
  }

  async function refreshCampaignVoters() {
    if (!campaignVoters.campaignId) return false;
    campaignVoters.loading = true;
    try {
      const res = await adminService.listCampaignVoters(campaignVoters.campaignId, {
        page: campaignVoters.pagination.currentPage,
        limit: 50,
        keyword: campaignVoters.filters.keyword || undefined,
      });
      campaignVoters.items =
        Array.isArray(res?.data?.items) ? res.data.items : Array.isArray(res?.items) ? res.items : [];
      const pag = res?.data?.pagination || res?.pagination || {};
      campaignVoters.pagination = {
        currentPage: Number(pag.currentPage || 1),
        totalPages: Number(pag.totalPages || 1),
        totalRecords: Number(pag.totalRecords || 0),
      };
      return true;
    } catch (error) {
      notify(error?.message || 'Không tải được danh sách người bình chọn.', 'error');
      return false;
    } finally {
      campaignVoters.loading = false;
    }
  }

  function exportCampaignVotersExcel() {
    if (!campaignVoters.items.length) {
      notify('Không có dữ liệu để xuất Excel.', 'warning');
      return;
    }
    const XLSX = require('xlsx');
    const wsData = [
      ['STT', 'Email Gmail', 'Dự án đã chọn', 'Thời gian bình chọn', 'Trạng thái', 'IP'],
    ];
    campaignVoters.items.forEach((v, idx) => {
      wsData.push([
        idx + 1,
        v.email || '',
        v.projectTitle || '',
        v.votedAt ? new Date(v.votedAt).toLocaleString('vi-VN') : '',
        v.isValid ? 'Hợp lệ' : 'Không',
        v.ipHash || '',
      ]);
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'Danh_sach_Gmail_binh_chon');
    const filename = `Danh_sach_Gmail_binh_chon_${campaignVoters.campaignTitle || 'cuoc_binh_chon'}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, filename);
    notify('Đã xuất danh sách đối soát Gmail ra Excel.');
  }

  async function saveNewsItem(newsId, payload = {}) {
    const title = String(payload.title || '').trim();
    if (!title) {
      notify('Vui lòng nhập tiêu đề bản tin.', 'warning');
      return false;
    }

    const apiPayload = {
      title,
      category: String(payload.category || 'Thông báo'),
      summary: String(payload.summary || '').trim(),
      isPublished: String(payload.status || 'PUBLISHED') === 'PUBLISHED',
      isPinned: Boolean(payload.isPinned),
    };

    isSubmitting.value = true;
    try {
      if (newsId) {
        await adminService.updateNews(newsId, apiPayload);
      } else {
        await adminService.createNews(apiPayload);
      }
      await loadNews({ silent: true });
      notify(`Đã lưu bản tin «${title}».`);
      return true;
    } catch (error) {
      notify(error?.message || 'Không lưu được bản tin.', 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function deleteNewsItem(newsId) {
    const target = rawState.value.newsItems.find((n) => n.id === newsId);
    if (!target) return false;

    isSubmitting.value = true;
    try {
      await adminService.deleteNews(newsId);
      await loadNews({ silent: true });
      notify(`Đã xóa bản tin «${target.title}».`);
      return true;
    } catch (error) {
      notify(error?.message || 'Không xóa được bản tin.', 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function toggleNewsPin(newsId) {
    const item = rawState.value.newsItems.find((n) => n.id === newsId);
    if (!item) return false;

    isSubmitting.value = true;
    try {
      await adminService.pinNews(newsId);
      item.isPinned = !item.isPinned;
      notify(item.isPinned ? 'Đã ghim bản tin lên đầu cổng thông tin.' : 'Đã bỏ ghim bản tin.');
      await loadNews({ silent: true });
      return true;
    } catch (error) {
      notify(error?.message || 'Không cập nhật được trạng thái ghim.', 'error');
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  // Xuất Excel danh sách phúc khảo
  async function exportAppealsExcel() {
    try {
      isSubmitting.value = true;
      const res = await adminService.exportAppealsExcel();
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Danh_sach_phuc_khao_${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(link.href);
      notify('Đã xuất danh sách phúc khảo ra Excel chuẩn CTUT.');
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Xuất Excel thất bại.';
      notify(msg, 'error');
      throw err;
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    isSubmitting,
    activeTab,
    selectedCampaignId,
    rewardFilters,
    voteFilters,
    voteProjectKeyword,
    campaignVoters,
    newsFilters,
    appealFilters,
    pagination,
    competitionOptions,
    projectsLookup,
    rewardClaims,
    votingCampaigns,
    publicVotes,
    newsItems,
    appeals,
    hasRewardFilters,
    filteredRewardClaims,
    paginatedRewardClaims,
    votingKpis,
    hasVoteFilters,
    filteredVotingCampaigns,
    paginatedVotingCampaigns,
    selectedCampaign,
    selectedCampaignDetail,
    paginatedCampaignProjects,
    hasNewsFilters,
    filteredNewsItems,
    paginatedNewsItems,
    hasAppealFilters,
    filteredAppeals,
    paginatedAppeals,
    setActiveTab,
    loadAwardsNewsData,
    loadRewardClaims,
    loadVotingCampaigns,
    loadNews,
    loadAppeals,
    loadReferenceData,
    setRewardFilter,
    resetRewardFilters,
    setVoteFilter,
    resetVoteFilters,
    setVoteProjectKeyword,
    setNewsFilter,
    resetNewsFilters,
    setAppealFilter,
    resetAppealFilters,
    setPage,
    setPageSize,
    openVotingDetail,
    closeVotingDetail,
    getProjectCandidatesByCompetition,
    findProjectByIdOrCode,
    reviewRewardClaim,
    toggleCampaignPublic,
    saveVotingCampaign,
    toggleVoteLock,
    saveNewsItem,
    deleteNewsItem,
    toggleNewsPin,
    loadCampaignVoters,
    setCampaignVotersFilter,
    refreshCampaignVoters,
    exportCampaignVotersExcel,
    exportAppealsExcel,
  };
});
