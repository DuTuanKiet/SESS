import { defineStore } from 'pinia';
import evaluatorService from '@/services/evaluatorService';

export const useEvaluatorStore = defineStore('evaluator', {
  state: () => ({
    assignments: [],
    currentEvaluation: null,
    currentProject: null,
    currentRubric: null,
    currentMeta: null,
    loading: false,
    error: null,
    ndaRequired: false,
  }),

  getters: {
    isSubmitted: (state) => state.currentEvaluation?.status === 'SUBMITTED',
    totalScore: (state) => state.currentEvaluation?.totalScore || 0,
    ndaRequired: (state) => state.ndaRequired,
  },

  actions: {
    setError(message) {
      this.error = message || 'Đã xảy ra lỗi.';
    },
    clearError() {
      this.error = null;
    },

    async fetchAssignments() {
      this.loading = true;
      this.clearError();
      this.ndaRequired = false;
      try {
        const res = await evaluatorService.getAssignments();
        this.assignments = Array.isArray(res?.data) ? res.data : [];
        return this.assignments;
      } catch (e) {
        const status = e?.response?.status || e?.status;
        if (status === 403 || e?.code === 'NDA_NOT_ACCEPTED') {
          this.ndaRequired = true;
          this.assignments = [];
          return this.assignments;
        }
        this.setError(e?.response?.data?.message || e.message || 'Không tải được danh sách phân công.');
        throw e;
      } finally {
        this.loading = false;
      }
    },

    async fetchWorkspace(evaluationId) {
      this.loading = true;
      this.clearError();
      try {
        const res = await evaluatorService.getWorkspace(evaluationId);
        const data = res?.data || {};
        this.currentEvaluation = data.evaluation || null;
        this.currentProject = data.project || null;
        this.currentRubric = data.rubric || null;
        this.currentMeta = data.meta || null;
        return data;
      } catch (e) {
        this.setError(e?.response?.data?.message || e.message || 'Không tải được không gian chấm điểm.');
        throw e;
      } finally {
        this.loading = false;
      }
    },

    async submitEvaluation(evaluationId, payload) {
      this.loading = true;
      this.clearError();
      try {
        // BR06: optimistic concurrency – send current evaluation version with save/submit
        const versionPayload = { ...payload };
        if (this.currentEvaluation && (versionPayload.expectedVersion ?? versionPayload.__v ?? versionPayload.evaluationVersion) == null) {
          if (this.currentEvaluation.__v != null) versionPayload.__v = this.currentEvaluation.__v;
          if (this.currentEvaluation.updatedAt) versionPayload.lastKnownUpdatedAt = this.currentEvaluation.updatedAt;
        }
        const res = await evaluatorService.submitEvaluation(evaluationId, versionPayload);
        this.currentEvaluation = res?.data || res;
        this.ndaRequired = false;
        return res;
      } catch (e) {
        this.setError(e?.response?.data?.message || e.message || 'Không lưu được phiếu chấm điểm.');
        throw e;
      } finally {
        this.loading = false;
      }
    },

    resetWorkspace() {
      this.currentEvaluation = null;
      this.currentProject = null;
      this.currentRubric = null;
      this.currentMeta = null;
      this.clearError();
    },
  },
});
