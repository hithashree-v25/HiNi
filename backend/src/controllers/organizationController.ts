import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Organization } from '../models/Organization.js';
import { OrganizationMembership } from '../models/OrganizationMembership.js';
import { Client } from '../models/Client.js';

export const createOrganization = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const { name, slug } = req.body;
    const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]/g, '-');

    const organization = new Organization({
      name,
      slug: finalSlug,
      ownerId: req.user._id,
      plan: 'pro'
    });
    await organization.save();

    await OrganizationMembership.create({
      organizationId: organization._id,
      userId: req.user._id,
      role: 'owner'
    });

    req.user.activeOrganizationId = organization._id;
    await req.user.save();

    return res.status(201).json(organization);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create organization', error: error.message });
  }
};

export const getMyOrganizations = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const memberships = await OrganizationMembership.find({ userId: req.user._id })
      .populate('organizationId');

    return res.json(memberships);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get organizations', error: error.message });
  }
};

export const createClient = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const orgId = req.body.organizationId || req.user.activeOrganizationId;
    if (!orgId) {
      return res.status(400).json({ message: 'Organization ID is required' });
    }

    const membership = await OrganizationMembership.findOne({
      organizationId: orgId,
      userId: req.user._id
    });
    if (!membership) {
      return res.status(403).json({ message: 'Forbidden: You do not belong to this organization' });
    }

    const client = new Client({
      ...req.body,
      organizationId: orgId
    });
    await client.save();
    return res.status(201).json(client);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create client', error: error.message });
  }
};

export const getClients = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const memberships = await OrganizationMembership.find({ userId: req.user._id });
    const memberOrgIds = memberships.map(m => m.organizationId.toString());

    const requestedOrgId = req.query.organizationId ? String(req.query.organizationId) : undefined;
    if (requestedOrgId && !memberOrgIds.includes(requestedOrgId)) {
      return res.status(403).json({ message: 'Forbidden: You do not belong to this organization' });
    }

    const query: any = {
      organizationId: requestedOrgId ? requestedOrgId : { $in: memberships.map(m => m.organizationId) }
    };

    const clients = await Client.find(query).sort({ name: 1 });
    return res.json(clients);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get clients', error: error.message });
  }
};

export const toggleSavedVendor = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const orgId = req.body.organizationId || req.user.activeOrganizationId;
    if (!orgId) return res.status(400).json({ message: 'Organization ID is required' });

    const membership = await OrganizationMembership.findOne({
      organizationId: orgId,
      userId: req.user._id
    });
    if (!membership) {
      return res.status(403).json({ message: 'Forbidden: Not a member of this organization' });
    }

    const org = await Organization.findById(orgId).populate('savedVendorIds');
    if (!org) return res.status(404).json({ message: 'Organization not found' });

    const { vendorId } = req.body;
    const exists = org.savedVendorIds.some((v: any) => (v._id || v).toString() === vendorId);
    if (exists) {
      org.savedVendorIds = org.savedVendorIds.filter((v: any) => (v._id || v).toString() !== vendorId);
    } else {
      org.savedVendorIds.push(vendorId);
    }
    await org.save();

    const updated = await Organization.findById(orgId).populate('savedVendorIds');
    return res.json({ savedVendors: updated?.savedVendorIds || [] });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update saved vendors', error: error.message });
  }
};

export const getSavedVendors = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const orgId = (req.query.organizationId as string) || req.user.activeOrganizationId?.toString();
    if (!orgId) return res.json([]);

    const membership = await OrganizationMembership.findOne({
      organizationId: orgId,
      userId: req.user._id
    });
    if (!membership) {
      return res.status(403).json({ message: 'Forbidden: Not a member of this organization' });
    }

    const org = await Organization.findById(orgId).populate('savedVendorIds');
    return res.json(org?.savedVendorIds || []);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get saved vendors', error: error.message });
  }
};
