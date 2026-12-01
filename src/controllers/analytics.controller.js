import * as analyticsService from '../services/analytics.service.js';

// @desc    Get Admin Dashboard Overview KPIs & recent activity
// @route   GET /api/v1/admin/analytics/overview
export const getOverviewAnalytics = async (req, res, next) => {
  try {
    const data = await analyticsService.getOverviewAnalytics();

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get time-series charts with date filters (7d, 1m, 3m, 6m, 12m)
// @route   GET /api/v1/admin/analytics/charts
export const getChartAnalytics = async (req, res, next) => {
  try {
    const data = await analyticsService.getChartAnalytics(req.query.filter);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed Business Reports (KPIs, Status counts, Top Products, Top Cities)
// @route   GET /api/v1/admin/analytics/reports
export const getReportsAnalytics = async (req, res, next) => {
  try {
    const data = await analyticsService.getReportsAnalytics(req.query.filter);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};
