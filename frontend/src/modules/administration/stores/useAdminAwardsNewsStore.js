import { computed, reactive, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { useToastStore } from '@/stores/toast';
import { adminService } from '@/modules/administration/services/adminService';
import { REWARD_CLAIM_STATUS } from '@/modules/administration/constants/adminConstants';
import { useAdminAuditLogsStore } from '@/modules/administration/stores/useAdminAuditLogsStore';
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

const VALID_AWARDS_TABS = new Set(['awards-claims', 'awards-votes', 'awards-news']);

function createEmptyAwardsNewsState() {
  return {
    competitions: [],
    projects: [],
    rewardClaims: [],
    votingCampaigns: [],
    newsItems: [],
  };
}

/**
 * Pinia store quản lý Trao giải, Bình chọn công khai và Tin tức & Thông báo.
 */
export const useAdminAwardsNewsStore = defineStore('adminAwardsNews', () => {
  const toastStore = useToastStore();

  const isLiveApiEnabled = ref(true);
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

  const newsFilters = reactive({
    keyword: '',
    category: '',
  });

  const pagination = reactive({
    rewardClaims: { page: 1, pageSize: 5 },
    votingCampaigns: { page: 1, pageSize: 6 },
    campaignProjects: { page: 1, pageSize: 5 },
    newsItems: { page: 1, pageSize: 5 },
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

  function notify(message, type = 'success') {
    toastStore.add({ message, type });
  }

  function recordAudit(entry) {
    useAdminAuditLogsStore().appendAuditLog(entry);
  }

  // Đọc danh sách cuộc thi & dự án theo phiên từ store tương ứng (fallback về snapshot mock nếu cần)
  const competitionOptions = computed(() => {
    const storeList = useAdminCompetitionsStore().competitions;
    return storeList?.length ? storeList : rawState.value.competitions || [];
  });

  const projectsLookup = computed(() => {
    const storeList = useAdminProjectsStore().projects;
    return storeList?.length ? storeList : rawState.value.projects || [];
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

  function normalizeRewardClaimFromApi(raw = {}) {
    const project = raw.projectId || {};
    const user = raw.submittedBy || {};
    return {
      id: String(raw._id || raw.id),
      projectCode: project.code || raw.projectCode || '—',
      awardRank: raw.awardRank || project.award || '—',
      prizeAmount: raw.prizeAmount || '—',
      submittedBy: user.fullName || user.email || raw.submittedBy || 'Sinh viên',
      accountNumber: raw.accountNumber || '—',
      accountHolder: raw.accountHolder || '—',
      bankName: raw.bankName || '—',
      idCardNumber: raw.idCardNumber || '—',
      status: raw.status || 'PENDING',
      note: raw.reviewNote || raw.note || '',
      submittedAt: raw.submittedAt || '',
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
      const res = await adminService.listVotingCampaigns({ limit: 100 });
      rawState.value.votingCampaigns = extractItems(res).map(normalizeVotingCampaignFromApi);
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

      recordAudit({
        action: 'REWARD_REVIEW',
        targetEntity: 'RewardClaims',
        targetId: target.projectCode,
        summary: `Cập nhật hồ sơ nhận giải ${target.projectCode} sang ${REWARD_CLAIM_STATUS[target.status]?.label || target.status}`,
        oldValues: { status: target.status },
        newValues: { status: target.status, note: target.note },
      });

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
    const oldStatus = campaign.status;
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

      recordAudit({
        action: 'COMPETITION_UPDATE',
        targetEntity: 'VotingCampaigns',
        targetId: campaign.id,
        summary: `${campaign.isPublic ? 'Công khai' : 'Đóng bình chọn'} cuộc bình chọn «${campaign.title}»`,
        oldValues: { isPublic: oldPublic, status: oldStatus },
        newValues: { isPublic: campaign.isPublic, status: campaign.status },
      });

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
        recordAudit({
          action: 'COMPETITION_UPDATE',
          targetEntity: 'VotingCampaigns',
          targetId: campaignId,
          summary: `Cập nhật cuộc bình chọn «${title}»`,
          oldValues: null,
          newValues: { title, isPublic, projectCount: projectIds.length },
        });
        notify(`Đã lưu cập nhật cuộc bình chọn «${title}».`);
      } else {
        await adminService.createVotingCampaign({ ...apiPayload, status: apiStatus });
        recordAudit({
          action: 'COMPETITION_CREATE',
          targetEntity: 'VotingCampaigns',
          targetId: title.slice(0, 36),
          summary: `Tạo mới cuộc bình chọn «${title}»`,
          oldValues: null,
          newValues: { title, isPublic, projectCount: projectIds.length },
        });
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

  function toggleVoteLock(voteId) {
    let targetProject = null;
    rawState.value.votingCampaigns.forEach((vc) => {
      const found = (vc.projects || []).find((p) => p.id === voteId);
      if (found) targetProject = found;
    });
    if (!targetProject) return false;

    targetProject.isLocked = !targetProject.isLocked;
    notify(
      targetProject.isLocked
        ? `Đã tạm khóa bình chọn cho ${targetProject.projectCode}.`
        : `Đã mở lại bình chọn cho ${targetProject.projectCode}.`
    );
    return true;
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
    };

    isSubmitting.value = true;
    try {
      if (newsId) {
        await adminService.updateNews(newsId, apiPayload);
        recordAudit({
          action: 'NEWS_PUBLISH',
          targetEntity: 'News',
          targetId: title.slice(0, 36),
          summary: `Cập nhật bản tin «${title}»`,
          oldValues: null,
          newValues: { category: apiPayload.category, status: payload.status },
        });
      } else {
        await adminService.createNews(apiPayload);
        recordAudit({
          action: 'NEWS_PUBLISH',
          targetEntity: 'News',
          targetId: title.slice(0, 36),
          summary: `Đăng bản tin «${title}»`,
          oldValues: null,
          newValues: { category: apiPayload.category, status: payload.status },
        });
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
      recordAudit({
        action: 'NEWS_PUBLISH',
        targetEntity: 'News',
        targetId: target.title.slice(0, 36),
        summary: `Xóa bản tin «${target.title}»`,
        oldValues: { title: target.title },
        newValues: null,
      });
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

  function toggleNewsPin(newsId) {
    const item = rawState.value.newsItems.find((n) => n.id === newsId);
    if (!item) return false;

    item.isPinned = !item.isPinned;
    notify(item.isPinned ? 'Đã ghim bản tin lên đầu cổng thông tin.' : 'Đã bỏ ghim bản tin.');
    return true;
  }

  return {
    isLiveApiEnabled,
    isSubmitting,
    activeTab,
    selectedCampaignId,
    rewardFilters,
    voteFilters,
    voteProjectKeyword,
    newsFilters,
    pagination,
    competitionOptions,
    projectsLookup,
    rewardClaims,
    votingCampaigns,
    publicVotes,
    newsItems,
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
    setActiveTab,
    loadAwardsNewsData,
    loadRewardClaims,
    loadVotingCampaigns,
    loadNews,
    loadReferenceData,
    setRewardFilter,
    resetRewardFilters,
    setVoteFilter,
    resetVoteFilters,
    setVoteProjectKeyword,
    setNewsFilter,
    resetNewsFilters,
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
  };
});
