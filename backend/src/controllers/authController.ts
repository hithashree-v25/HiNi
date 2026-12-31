import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { OrganizationMembership } from '../models/OrganizationMembership.js';
import { Vendor } from '../models/Vendor.js';
import { config } from '../config/env.js';
import { AuthRequest } from '../middleware/auth.js';

function signAuthToken(userId: unknown, role: string): string {
  const options: SignOptions = {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn']
  };
  return jwt.sign({ id: userId, role }, config.jwtSecret, options);
}

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, phone } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = new User({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'individual_organizer',
      phone: phone || ''
    });

    await user.save();

    // If professional planner, create default organization
    if (user.role === 'professional_planner') {
      const orgSlug = `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;
      const organization = await Organization.create({
        name: `${name}'s Planning Studio`,
        slug: orgSlug,
        ownerId: user._id,
        plan: 'pro'
      });
      await OrganizationMembership.create({
        organizationId: organization._id,
        userId: user._id,
        role: 'owner'
      });
      user.activeOrganizationId = organization._id;
      await user.save();
    }

    // If vendor, create a starter Vendor profile so vendor dashboard works immediately
    if (user.role === 'vendor') {
      const vendorSlug = `${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;
      await Vendor.create({
        userId: user._id,
        businessName: `${name} Studio`,
        slug: vendorSlug,
        contactName: name,
        phone: phone || '+91 00000 00000',
        email: user.email,
        description: 'New HiNi vendor partner. Update your profile and service packages to receive booking requests.',
        serviceCategories: ['other'],
        cities: ['Bengaluru'],
        status: 'active'
      });
    }

    const token = signAuthToken(user._id, user.role);

    res.cookie('token', token, {
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(201).json({
      message: 'Account created successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        activeOrganizationId: user.activeOrganizationId
      }
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'Your account is suspended. Please contact support.' });
    }

    const token = signAuthToken(user._id, user.role);

    res.cookie('token', token, {
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.json({
      message: 'Signed in successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        activeOrganizationId: user.activeOrganizationId
      }
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  return res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      phone: req.user.phone,
      avatar: req.user.avatar,
      activeOrganizationId: req.user.activeOrganizationId
    }
  });
};

export const logout = async (req: Request, res: Response) => {
  res.clearCookie('token');
  return res.json({ message: 'Logged out successfully' });
};
