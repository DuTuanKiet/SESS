import axiosClient from '@/services/api/axiosClient';

export const votingService = {
  async getPublicCampaigns(params = {}) {
    const res = await axiosClient.get('/public/votes', { params });
    return res.data;
  },

  async getCampaignDetail(campaignId, params = {}) {
    const res = await axiosClient.get(`/public/votes/campaigns/${campaignId}`, { params });
    return res.data;
  },

  async getVotedStatus(params = {}) {
    const res = await axiosClient.get('/public/votes/voted-status', { params });
    return res.data;
  },

  async getLeaderboard(params = {}) {
    const res = await axiosClient.get('/public/votes/leaderboard', { params });
    return res.data;
  },

  async getProjectVoteSummary(projectId) {
    const res = await axiosClient.get(`/public/votes/${projectId}/summary`);
    return res.data;
  },

  async castVote(payload) {
    const res = await axiosClient.post('/public/votes', payload);
    return res.data;
  },
};
