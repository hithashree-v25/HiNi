import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { OrganizationMembership } from '../models/OrganizationMembership.js';
import { Proposal } from '../models/Proposal.js';
import { ProposalVersion } from '../models/ProposalVersion.js';
import { ClientApproval } from '../models/ClientApproval.js';

export const getProposals = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const memberships = await OrganizationMembership.find({ userId: req.user._id });
    const orgIds = memberships.map(m => m.organizationId);

    const query: any = { organizationId: { $in: orgIds } };
    if (req.query.eventId) {
      const allowed = await canUserAccessEvent(req.user, String(req.query.eventId), 'view');
      if (!allowed) return res.status(403).json({ message: 'Forbidden: No access to this event' });
      query.eventId = req.query.eventId;
    }

    const proposals = await Proposal.find(query)
      .populate('clientId', 'name email phone')
      .populate('eventId', 'title date budgetMinor location guestCount')
      .sort({ updatedAt: -1 });

    return res.json(proposals);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to list proposals', error: error.message });
  }
};

export const createProposal = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const { organizationId, eventId, clientId, title, summary, items, totalEstimatedCostMinor, clientNotes } = req.body;

    const allowed = await canUserAccessEvent(req.user, eventId, 'edit');
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: You cannot create proposals for this event' });
    }

    const proposal = new Proposal({
      organizationId: organizationId || req.user.activeOrganizationId,
      eventId,
      clientId,
      title,
      currentVersion: 1,
      status: 'submitted'
    });
    await proposal.save();

    const normalizedItems = (items || []).map((item: any) => ({
      serviceCategory: item.serviceCategory || 'other',
      vendorId: item.vendorId || undefined,
      packageId: item.packageId || undefined,
      title: item.title || item.label || 'Proposal Item',
      description: item.description || '',
      costMinor: item.costMinor ?? item.amountMinor ?? 0,
      isOptional: Boolean(item.isOptional)
    }));

    const version = new ProposalVersion({
      proposalId: proposal._id,
      versionNumber: 1,
      summary: summary || '',
      items: normalizedItems,
      totalEstimatedCostMinor,
      clientNotes: clientNotes || '',
      createdByUserId: req.user._id
    });
    await version.save();

    return res.status(201).json({ proposal, version });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create proposal', error: error.message });
  }
};

export const getProposalById = async (req: Request, res: Response) => {
  try {
    const proposal = await Proposal.findById(req.params.id)
      .populate('clientId', 'name email phone')
      .populate('eventId', 'title date budgetMinor location guestCount');

    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    const versions = await ProposalVersion.find({ proposalId: proposal._id }).sort({ versionNumber: -1 });
    const approvals = await ClientApproval.find({ proposalId: proposal._id }).sort({ createdAt: -1 });

    return res.json({ proposal, versions, approvals });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get proposal', error: error.message });
  }
};

export const createNewVersion = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    const allowed = await canUserAccessEvent(req.user, proposal.eventId.toString(), 'edit');
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: You cannot edit this proposal' });
    }

    const newVersionNumber = proposal.currentVersion + 1;
    const { summary, items, totalEstimatedCostMinor, clientNotes } = req.body;

    const normalizedItems = (items || []).map((item: any) => ({
      serviceCategory: item.serviceCategory || 'other',
      vendorId: item.vendorId || undefined,
      packageId: item.packageId || undefined,
      title: item.title || item.label || 'Proposal Item',
      description: item.description || '',
      costMinor: item.costMinor ?? item.amountMinor ?? 0,
      isOptional: Boolean(item.isOptional)
    }));

    const version = new ProposalVersion({
      proposalId: proposal._id,
      versionNumber: newVersionNumber,
      summary: summary || '',
      items: normalizedItems,
      totalEstimatedCostMinor,
      clientNotes: clientNotes || '',
      createdByUserId: req.user._id
    });
    await version.save();

    proposal.currentVersion = newVersionNumber;
    proposal.status = 'submitted';
    await proposal.save();

    return res.status(201).json({ proposal, version });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create new proposal version', error: error.message });
  }
};

export const submitClientApproval = async (req: Request, res: Response) => {
  try {
    const { proposalId, proposalVersionId, clientId, status, feedback } = req.body;

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) return res.status(404).json({ message: 'Proposal not found' });

    if (!['approved', 'rejected', 'revision_requested'].includes(status)) {
      return res.status(400).json({ message: 'Invalid approval status' });
    }

    const approval = new ClientApproval({
      proposalId,
      proposalVersionId,
      clientId: clientId || proposal.clientId,
      status,
      feedback: feedback || '',
      ipAddress: req.ip,
      approvedAt: status === 'approved' ? new Date() : undefined
    });
    await approval.save();

    proposal.status = status;
    await proposal.save();

    return res.json({ approval, proposal });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to submit client approval', error: error.message });
  }
};
