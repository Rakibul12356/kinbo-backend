import * as careerService from '../services/career.service.js';

// ==========================================
// PUBLIC CAREER CONTROLLERS
// ==========================================

// @desc    List all open job postings
// @route   GET /api/v1/jobs
export const getOpenJobs = async (req, res, next) => {
  try {
    const { meta, jobs } = await careerService.getOpenJobs(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: jobs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single open job details
// @route   GET /api/v1/jobs/:id
export const getOpenJobById = async (req, res, next) => {
  try {
    const job = await careerService.getOpenJobById(req.params.id);

    return res.status(200).json({
      success: true,
      data: job,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit job application with resume file or URL
// @route   POST /api/v1/jobs/:id/apply
export const applyForJob = async (req, res, next) => {
  try {
    const application = await careerService.applyForJob(
      req.params.id,
      req.body,
      req.file
    );

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN CAREER CONTROLLERS
// ==========================================

// @desc    Get all job postings (Open & Closed)
// @route   GET /api/v1/admin/jobs
export const getAdminJobs = async (req, res, next) => {
  try {
    const { meta, jobs } = await careerService.getAdminJobs(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: jobs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new job posting
// @route   POST /api/v1/admin/jobs
export const createJob = async (req, res, next) => {
  try {
    const job = await careerService.createJob(req.body);

    return res.status(201).json({
      success: true,
      message: 'Job posting created successfully',
      data: job,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Edit an existing job posting
// @route   PUT /api/v1/admin/jobs/:id
export const updateJob = async (req, res, next) => {
  try {
    const job = await careerService.updateJob(req.params.id, req.body);

    return res.status(200).json({
      success: true,
      message: 'Job posting updated successfully',
      data: job,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a job posting
// @route   DELETE /api/v1/admin/jobs/:id
export const deleteJob = async (req, res, next) => {
  try {
    await careerService.deleteJob(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Job posting deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all applicants (filterable by jobId)
// @route   GET /api/v1/admin/applicants
export const getAllApplicants = async (req, res, next) => {
  try {
    const { meta, applicants } = await careerService.getAllApplicants(req.query);

    return res.status(200).json({
      success: true,
      meta,
      data: applicants,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get applicants for a specific job
// @route   GET /api/v1/admin/jobs/:id/applicants
export const getJobApplicants = async (req, res, next) => {
  try {
    const { meta, applicants } = await careerService.getJobApplicants(
      req.params.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      meta,
      data: applicants,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single applicant details
// @route   GET /api/v1/admin/applicants/:id
export const getApplicantById = async (req, res, next) => {
  try {
    const applicant = await careerService.getApplicantById(req.params.id);

    return res.status(200).json({
      success: true,
      data: applicant,
    });
  } catch (error) {
    next(error);
  }
};
