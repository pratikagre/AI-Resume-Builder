const users = new Map();
const resumes = new Map();

let userCounter = 1;
let resumeCounter = 1;

const now = () => new Date().toISOString();

const createId = (prefix, counter) => `${prefix}-${counter}`;

const clone = (value) => JSON.parse(JSON.stringify(value));

const defaultSections = () => ({
  personalInfo: {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    linkedIn: '',
    portfolio: '',
  },
  summary: '',
  experience: [],
  education: [],
  skills: {
    technical: [],
    soft: [],
    languages: [],
  },
  projects: [],
  certifications: [],
});

const defaultAtsScore = () => ({
  overall: 0,
  breakdown: {
    keywordMatch: 0,
    formatting: 0,
    sectionCompleteness: 0,
    bulletQuality: 0,
    summaryStrength: 0,
    skillCoverage: 0,
    quantification: 0,
    actionVerbs: 0,
    length: 0,
    contactInfo: 0,
  },
  missingKeywords: [],
  suggestions: [],
});

export const memoryStore = {
  createUser({ name, email, password = '', picture = '', googleId = '' }) {
    const timestamp = now();
    const user = {
      _id: createId('user', userCounter++),
      name,
      email: email.toLowerCase(),
      password,
      picture,
      googleId,
      createdAt: timestamp,
      updatedAt: timestamp,
      lastLogin: timestamp,
    };
    users.set(user._id, user);
    return clone(user);
  },

  findUserByEmail(email) {
    const normalized = email.toLowerCase();
    const user = [...users.values()].find((item) => item.email === normalized);
    return user ? clone(user) : null;
  },

  findUserByGoogleId(googleId) {
    const user = [...users.values()].find((item) => item.googleId === googleId);
    return user ? clone(user) : null;
  },

  findUserById(id) {
    const user = users.get(id);
    return user ? clone(user) : null;
  },

  updateUser(id, updates) {
    const existing = users.get(id);
    if (!existing) return null;
    const nextUser = {
      ...existing,
      ...updates,
      updatedAt: now(),
    };
    users.set(id, nextUser);
    return clone(nextUser);
  },

  upsertGoogleUser({ googleId, email, name, picture }) {
    const existing = [...users.values()].find(
      (item) => item.googleId === googleId || item.email === email.toLowerCase()
    );

    if (!existing) {
      return this.createUser({ googleId, email, name, picture });
    }

    return this.updateUser(existing._id, {
      googleId,
      email: email.toLowerCase(),
      name,
      picture,
      lastLogin: now(),
    });
  },

  createResume(userId, data = {}) {
    const timestamp = now();
    const resume = {
      _id: createId('resume', resumeCounter++),
      userId,
      title: data.title || 'Untitled Resume',
      templateId: data.templateId || 'classic',
      targetRole: data.targetRole || '',
      jobDescription: data.jobDescription || '',
      sections: data.sections ? clone(data.sections) : defaultSections(),
      atsScore: data.atsScore ? clone(data.atsScore) : defaultAtsScore(),
      isActive: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    resumes.set(resume._id, resume);
    return clone(resume);
  },

  getResumesByUser(userId) {
    return [...resumes.values()]
      .filter((item) => item.userId === userId)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .map(clone);
  },

  getResumeById(resumeId, userId) {
    const resume = resumes.get(resumeId);
    if (!resume || resume.userId !== userId) return null;
    return clone(resume);
  },

  updateResume(resumeId, userId, updates) {
    const existing = resumes.get(resumeId);
    if (!existing || existing.userId !== userId) return null;
    const nextResume = {
      ...existing,
      ...clone(updates),
      updatedAt: now(),
    };
    resumes.set(resumeId, nextResume);
    return clone(nextResume);
  },

  deleteResume(resumeId, userId) {
    const existing = resumes.get(resumeId);
    if (!existing || existing.userId !== userId) return null;
    resumes.delete(resumeId);
    return clone(existing);
  },
};
