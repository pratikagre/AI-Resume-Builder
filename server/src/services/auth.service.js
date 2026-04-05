// ============================================
// auth.service.js - Authentication Service
// ============================================
// Business logic for registration, login,
// Google OAuth, and user profile retrieval.
// ============================================

import bcrypt from 'bcryptjs';
import User from '../models/User.model.js';
import { verifyGoogleToken } from '../config/google.config.js';
import { isDatabaseConnected } from '../config/db.config.js';
import { memoryStore } from '../dev/memory-store.js';
import { generateToken } from '../utils/jwt.utils.js';

export const register = async (name, email, password) => {
  const existing = isDatabaseConnected()
    ? await User.findOne({ email })
    : memoryStore.findUserByEmail(email);
  if (existing) {
    const error = new Error('Email already registered.');
    error.statusCode = 409;
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, 10); // bcrypt password hashing (Express.js: Authentication)
  const user = isDatabaseConnected()
    ? await User.create({ name, email, password: hashedPassword })
    : memoryStore.createUser({ name, email, password: hashedPassword });
  const token = generateToken(user); // JWT token generation (Express.js: Authentication)

  return {
    token,
    user: { id: user._id, email: user.email, name: user.name, picture: user.picture },
  };
};

export const emailLogin = async (email, password) => {
  const user = isDatabaseConnected()
    ? await User.findOne({ email })
    : memoryStore.findUserByEmail(email);
  if (!user || !user.password) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401;
    throw error;
  }

  const isMatch = await bcrypt.compare(password, user.password); // bcrypt password comparison (Express.js: Authentication)
  if (!isMatch) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401;
    throw error;
  }

  const lastLogin = new Date();
  let activeUser;
  if (isDatabaseConnected()) {
    user.lastLogin = lastLogin;
    await user.save();
    activeUser = user;
  } else {
    activeUser = memoryStore.updateUser(user._id, { lastLogin });
  }
  const token = generateToken(activeUser);

  return {
    token,
    user: {
      id: activeUser._id,
      email: activeUser.email,
      name: activeUser.name,
      picture: activeUser.picture,
    },
  };
};

export const googleLogin = async (credential) => {
  const googleUser = await verifyGoogleToken(credential);

  const user = isDatabaseConnected()
    ? await User.findOneAndUpdate(
        { googleId: googleUser.googleId },
        {
          googleId: googleUser.googleId,
          email: googleUser.email,
          name: googleUser.name,
          picture: googleUser.picture,
          lastLogin: new Date(),
        },
        {
          returnDocument: 'after',
          upsert: true,
        }
      )
    : memoryStore.upsertGoogleUser(googleUser);

  const token = generateToken(user);

  return {
    token,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      picture: user.picture,
    },
  };
};

export const getUserProfile = async (userId) => {
  const user = isDatabaseConnected()
    ? await User.findById(userId).select('-__v -googleId')
    : memoryStore.findUserById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  return {
    id: user._id,
    email: user.email,
    name: user.name,
    picture: user.picture,
    createdAt: user.createdAt,
    lastLogin: user.lastLogin,
  };
};
