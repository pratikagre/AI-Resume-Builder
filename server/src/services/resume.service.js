import mongoose from 'mongoose';
import Resume from '../models/Resume.model.js';
import { isDatabaseConnected } from '../config/db.config.js';
import { memoryStore } from '../dev/memory-store.js';

// Strip invalid _id fields from subdocument arrays before saving.
// The client generates temporary _id values (e.g., Date.now().toString())
// that are not valid ObjectIds and cause Mongoose CastErrors.
const sanitizeSections = (sections) => {
  if (!sections) return sections;
  const cleaned = { ...sections };
  const arrayFields = ['experience', 'education', 'projects', 'certifications'];

  for (const field of arrayFields) {
    if (Array.isArray(cleaned[field])) {
      cleaned[field] = cleaned[field].map(({ _id, ...rest }) => {
        if (_id && mongoose.Types.ObjectId.isValid(_id)) {
          return { _id, ...rest };
        }
        return rest;
      });
    }
  }
  return cleaned;
};

export const createResume = async (userId, data = {}) => {
  if (!isDatabaseConnected()) {
    return memoryStore.createResume(userId, data);
  }
  const resume = await Resume.create({
    userId,
    title: data.title || 'Untitled Resume',
    templateId: data.templateId || 'classic',
    targetRole: data.targetRole || '',
  });
  return resume;
};

export const getResumesByUser = async (userId) => {
  if (!isDatabaseConnected()) {
    return memoryStore.getResumesByUser(userId);
  }
  const resumes = await Resume.find({ userId })
    .sort({ updatedAt: -1 })
    .select('-__v');
  return resumes;
};

export const getResumeById = async (resumeId, userId) => {
  if (!isDatabaseConnected()) {
    const resume = memoryStore.getResumeById(resumeId, userId);
    if (!resume) {
      const error = new Error('Resume not found.');
      error.statusCode = 404;
      throw error;
    }
    return resume;
  }
  const resume = await Resume.findOne({ _id: resumeId, userId }).select('-__v');
  if (!resume) {
    const error = new Error('Resume not found.');
    error.statusCode = 404;
    throw error;
  }
  return resume;
};

export const updateResume = async (resumeId, userId, updateData) => {
  if (!isDatabaseConnected()) {
    const resume = memoryStore.updateResume(resumeId, userId, updateData);
    if (!resume) {
      const error = new Error('Resume not found.');
      error.statusCode = 404;
      throw error;
    }
    return resume;
  }
  if (updateData.sections) {
    updateData.sections = sanitizeSections(updateData.sections);
  }
  const resume = await Resume.findOneAndUpdate(
    { _id: resumeId, userId },
    { $set: updateData },
    { returnDocument: 'after' }
  );
  if (!resume) {
    const error = new Error('Resume not found.');
    error.statusCode = 404;
    throw error;
  }
  return resume;
};

export const updateSection = async (resumeId, userId, sectionName, sectionData) => {
  if (!isDatabaseConnected()) {
    const existing = memoryStore.getResumeById(resumeId, userId);
    if (!existing) {
      const error = new Error('Resume not found.');
      error.statusCode = 404;
      throw error;
    }

    const nextSections = {
      ...existing.sections,
      [sectionName]: cleanSectionData(sectionName, sectionData),
    };
    return memoryStore.updateResume(resumeId, userId, { sections: nextSections });
  }
  const arrayFields = ['experience', 'education', 'projects', 'certifications'];
  let cleanData = sectionData;
  if (arrayFields.includes(sectionName) && Array.isArray(sectionData)) {
    cleanData = sectionData.map(({ _id, ...rest }) => {
      if (_id && mongoose.Types.ObjectId.isValid(_id)) {
        return { _id, ...rest };
      }
      return rest;
    });
  }
  const updateKey = `sections.${sectionName}`;
  const resume = await Resume.findOneAndUpdate(
    { _id: resumeId, userId },
    { $set: { [updateKey]: cleanData } },
    { returnDocument: 'after' }
  );
  if (!resume) {
    const error = new Error('Resume not found.');
    error.statusCode = 404;
    throw error;
  }
  return resume;
};

export const updateTemplate = async (resumeId, userId, templateId) => {
  if (!isDatabaseConnected()) {
    const resume = memoryStore.updateResume(resumeId, userId, { templateId });
    if (!resume) {
      const error = new Error('Resume not found.');
      error.statusCode = 404;
      throw error;
    }
    return resume;
  }
  const resume = await Resume.findOneAndUpdate(
    { _id: resumeId, userId },
    { $set: { templateId } },
    { returnDocument: 'after' }
  );
  if (!resume) {
    const error = new Error('Resume not found.');
    error.statusCode = 404;
    throw error;
  }
  return resume;
};

export const createFromUpload = async (userId, parsedSections, title = 'Uploaded Resume') => {
  if (!isDatabaseConnected()) {
    return memoryStore.createResume(userId, {
      title,
      templateId: 'classic',
      sections: parsedSections,
    });
  }
  const resume = await Resume.create({
    userId,
    title,
    templateId: 'classic',
    sections: parsedSections,
  });
  return resume;
};

export const deleteResume = async (resumeId, userId) => {
  if (!isDatabaseConnected()) {
    const resume = memoryStore.deleteResume(resumeId, userId);
    if (!resume) {
      const error = new Error('Resume not found.');
      error.statusCode = 404;
      throw error;
    }
    return resume;
  }
  const resume = await Resume.findOneAndDelete({ _id: resumeId, userId });
  if (!resume) {
    const error = new Error('Resume not found.');
    error.statusCode = 404;
    throw error;
  }
  return resume;
};

const cleanSectionData = (sectionName, sectionData) => {
  const arrayFields = ['experience', 'education', 'projects', 'certifications'];
  if (!arrayFields.includes(sectionName) || !Array.isArray(sectionData)) {
    return sectionData;
  }

  return sectionData.map(({ _id, ...rest }) => {
    if (_id && mongoose.Types.ObjectId.isValid(_id)) {
      return { _id, ...rest };
    }
    return rest;
  });
};
