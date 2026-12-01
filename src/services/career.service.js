import fs from 'fs';
import path from 'path';
import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const VALID_JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'INTERN', 'CONTRACT'];
const VALID_JOB_STATUSES = ['OPEN', 'CLOSED'];

// ==========================================
// PUBLIC CAREER SERVICES
// ==========================================

export const getOpenJobs = async (query) => {
  const { department, location, type, search, page = 1, limit = 12 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = { status: 'OPEN', deletedAt: null };

  if (department) {
    where.department = { contains: department.trim(), mode: 'insensitive' };
  }

  if (location) {
    where.location = { contains: location.trim(), mode: 'insensitive' };
  }

  if (type && VALID_JOB_TYPES.includes(type.toUpperCase())) {
    where.type = type.toUpperCase();
  }

  if (search) {
    const term = search.trim();
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { department: { contains: term, mode: 'insensitive' } },
      { location: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.job.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    jobs,
  };
};

export const getOpenJobById = async (jobId) => {
  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      status: 'OPEN',
      deletedAt: null,
    },
  });

  if (!job) {
    throw new AppError('Job posting not found or is no longer open', 404);
  }

  return job;
};

export const applyForJob = async (jobId, payload, uploadedFile) => {
  const { fullName, email, phone, resumeUrl, coverLetter } = payload;

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError('Job posting not found', 404);
  }

  if (job.status !== 'OPEN') {
    throw new AppError('Applications are closed for this job posting', 400);
  }

  if (!fullName || !email || !phone) {
    throw new AppError('fullName, email, and phone are required', 400);
  }

  let finalResumeUrl = resumeUrl ? resumeUrl.trim() : null;
  if (uploadedFile) {
    finalResumeUrl = uploadedFile.secure_url;
  }

  if (!finalResumeUrl) {
    throw new AppError('Please provide a resume file or resumeUrl', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();

  const existingApplication = await prisma.jobApplication.findFirst({
    where: {
      jobId,
      email: {
        equals: normalizedEmail,
        mode: 'insensitive',
      },
    },
  });

  if (existingApplication) {
    throw new AppError(
      'You have already submitted an application for this job',
      400
    );
  }

  return prisma.jobApplication.create({
    data: {
      jobId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      resumeUrl: finalResumeUrl,
      coverLetter: coverLetter ? coverLetter.trim() : null,
    },
    include: {
      job: {
        select: { id: true, title: true, department: true, location: true },
      },
    },
  });
};

// ==========================================
// ADMIN CAREER SERVICES
// ==========================================

export const getAdminJobs = async (query) => {
  const { status, type, department, search, includeDeleted, page = 1, limit = 15 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {};
  if (includeDeleted !== 'true') {
    where.deletedAt = null;
  }

  if (status && VALID_JOB_STATUSES.includes(status.toUpperCase())) {
    where.status = status.toUpperCase();
  }

  if (type && VALID_JOB_TYPES.includes(type.toUpperCase())) {
    where.type = type.toUpperCase();
  }

  if (department) {
    where.department = { contains: department.trim(), mode: 'insensitive' };
  }

  if (search) {
    const term = search.trim();
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { department: { contains: term, mode: 'insensitive' } },
      { location: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { applications: true },
        },
      },
    }),
    prisma.job.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    jobs,
  };
};

export const createJob = async (payload) => {
  const {
    title,
    department,
    location,
    type = 'FULL_TIME',
    status = 'OPEN',
    description,
    requirements,
  } = payload;

  if (!title || !department || !location || !description || !requirements) {
    throw new AppError(
      'title, department, location, description, and requirements are required',
      400
    );
  }

  const normalizedType = type.toUpperCase();
  if (!VALID_JOB_TYPES.includes(normalizedType)) {
    throw new AppError(
      `Invalid job type. Must be one of: ${VALID_JOB_TYPES.join(', ')}`,
      400
    );
  }

  const normalizedStatus = status.toUpperCase();
  if (!VALID_JOB_STATUSES.includes(normalizedStatus)) {
    throw new AppError(
      `Invalid job status. Must be one of: ${VALID_JOB_STATUSES.join(', ')}`,
      400
    );
  }

  return prisma.job.create({
    data: {
      title: title.trim(),
      department: department.trim(),
      location: location.trim(),
      type: normalizedType,
      status: normalizedStatus,
      description: description.trim(),
      requirements: requirements.trim(),
    },
  });
};

export const updateJob = async (jobId, payload) => {
  const existing = await prisma.job.findUnique({ where: { id: jobId } });
  if (!existing) {
    throw new AppError('Job posting not found', 404);
  }

  const {
    title,
    department,
    location,
    type,
    status,
    description,
    requirements,
  } = payload;

  const updateData = {};

  if (title !== undefined) updateData.title = title.trim();
  if (department !== undefined) updateData.department = department.trim();
  if (location !== undefined) updateData.location = location.trim();
  if (description !== undefined) updateData.description = description.trim();
  if (requirements !== undefined) updateData.requirements = requirements.trim();

  if (type !== undefined) {
    const normalizedType = type.toUpperCase();
    if (!VALID_JOB_TYPES.includes(normalizedType)) {
      throw new AppError(
        `Invalid job type. Must be one of: ${VALID_JOB_TYPES.join(', ')}`,
        400
      );
    }
    updateData.type = normalizedType;
  }

  if (status !== undefined) {
    const normalizedStatus = status.toUpperCase();
    if (!VALID_JOB_STATUSES.includes(normalizedStatus)) {
      throw new AppError(
        `Invalid job status. Must be one of: ${VALID_JOB_STATUSES.join(', ')}`,
        400
      );
    }
    updateData.status = normalizedStatus;
  }

  return prisma.job.update({
    where: { id: jobId },
    data: updateData,
  });
};

export const deleteJob = async (jobId) => {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: { applications: true },
  });

  if (!job || job.deletedAt) {
    throw new AppError('Job posting not found', 404);
  }

  // Soft-delete if applicants exist to preserve candidate application records
  if (job.applications.length > 0) {
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: 'CLOSED',
        deletedAt: new Date(),
      },
    });
    return;
  }

  await prisma.job.delete({ where: { id: jobId } });
};

export const getAllApplicants = async (query) => {
  const { jobId, search, page = 1, limit = 15 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {};

  if (jobId) {
    where.jobId = jobId;
  }

  if (search) {
    const term = search.trim();
    where.OR = [
      { fullName: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [applicants, total] = await Promise.all([
    prisma.jobApplication.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        job: {
          select: { id: true, title: true, department: true, type: true },
        },
      },
    }),
    prisma.jobApplication.count({ where }),
  ]);

  return {
    meta: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
    applicants,
  };
};

export const getJobApplicants = async (jobId, query) => {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) {
    throw new AppError('Job posting not found', 404);
  }

  return getAllApplicants({ ...query, jobId });
};

export const getApplicantById = async (applicantId) => {
  const applicant = await prisma.jobApplication.findUnique({
    where: { id: applicantId },
    include: {
      job: true,
    },
  });

  if (!applicant) {
    throw new AppError('Applicant not found', 404);
  }

  return applicant;
};
