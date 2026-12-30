import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Event } from '../models/Event.js';
import { EventRequirement } from '../models/EventRequirement.js';
import { Task } from '../models/Task.js';
import { BudgetAllocation } from '../models/BudgetAllocation.js';
import { OrganizationMembership } from '../models/OrganizationMembership.js';
import { eventDependencyService } from '../services/eventDependencyService.js';
import { financialService } from '../services/financialService.js';

export const createEvent = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const startDate = new Date(req.body.date);
    if (Number.isNaN(startDate.getTime())) {
      return res.status(400).json({ message: 'Invalid event date' });
    }
    if (req.body.endDate) {
      const endDate = new Date(req.body.endDate);
      if (Number.isNaN(endDate.getTime()) || endDate.getTime() < startDate.getTime()) {
        return res.status(400).json({ message: 'End date must be on or after the event start date' });
      }
    }

    let organizationId = req.user.activeOrganizationId;
    if (req.body.organizationId) {
      // Verify membership
      const membership = await OrganizationMembership.findOne({
        organizationId: req.body.organizationId,
        userId: req.user._id
      });
      if (membership) {
        organizationId = req.body.organizationId;
      }
    }

    const event = new Event({
      ...req.body,
      ownerId: req.user._id,
      organizationId: organizationId || undefined
    });

    await event.save();
    return res.status(201).json(event);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create event', error: error.message });
  }
};

export const getEvents = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Find events owned by user OR in organizations the user belongs to
    const memberships = await OrganizationMembership.find({ userId: req.user._id });
    const orgIds = memberships.map(m => m.organizationId);

    const query: Record<string, unknown> = {
      $or: [{ ownerId: req.user._id }, { organizationId: { $in: orgIds } }]
    };

    if (req.query.isTemplate === 'true') {
      query.isTemplate = true;
    } else if (req.query.isTemplate === 'false') {
      query.isTemplate = { $ne: true };
    }

    const events = await Event.find(query)
      .populate('clientId', 'name email phone')
      .sort({ date: 1 });

    return res.json(events);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to retrieve events', error: error.message });
  }
};

export const getEventById = async (req: AuthRequest, res: Response) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('ownerId', 'name email avatar')
      .populate('clientId', 'name email phone');

    if (!event) return res.status(404).json({ message: 'Event not found' });

    const budgetSummary = await financialService.getEventBudgetSummary(event._id);

    return res.json({
      event,
      budgetSummary
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get event details', error: error.message });
  }
};

export const updateEvent = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const existing = await Event.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Event not found' });

    const nextDate = req.body.date ? new Date(req.body.date) : new Date(existing.date);
    if (Number.isNaN(nextDate.getTime())) {
      return res.status(400).json({ message: 'Invalid event date' });
    }
    if (req.body.endDate) {
      const nextEnd = new Date(req.body.endDate);
      if (Number.isNaN(nextEnd.getTime()) || nextEnd.getTime() < nextDate.getTime()) {
        return res.status(400).json({ message: 'End date must be on or after the event start date' });
      }
    }
    if (req.body.guestCount !== undefined && Number(req.body.guestCount) < 1) {
      return res.status(400).json({ message: 'Guest count must be at least 1' });
    }

    if (req.body.status === 'cancelled' && existing.status !== 'cancelled') {
      const result = await eventDependencyService.cancelEvent({
        eventId: existing._id,
        actorId: req.user._id,
        actorRole: req.user.role,
        reason: req.body.cancellationReason || 'Cancelled by organizer'
      });
      return res.json(result.event);
    }

    const dateChanged = req.body.date && nextDate.getTime() !== new Date(existing.date).getTime();
    const guestCountChanged = req.body.guestCount && req.body.guestCount !== existing.guestCount;

    const updated = await Event.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (dateChanged && req.body.date) {
      await eventDependencyService.handleEventDateChanged(existing._id, nextDate);
    }

    if (guestCountChanged && req.body.guestCount) {
      await eventDependencyService.handleGuestCountChanged(existing._id, req.body.guestCount);
    }

    return res.json(updated);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update event', error: error.message });
  }
};

export const cancelEvent = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const result = await eventDependencyService.cancelEvent({
      eventId: req.params.id,
      actorId: req.user._id,
      actorRole: req.user.role,
      reason: req.body.reason || 'Cancelled by organizer'
    });

    return res.json({
      message: 'Event cancelled and active bookings updated',
      event: result.event,
      cancelledBookingsCount: result.cancelledBookingsCount
    });
  } catch (error: any) {
    return res.status(400).json({ message: error.message || 'Failed to cancel event' });
  }
};

export const cloneEventTemplate = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const template = await Event.findById(req.params.id);
    if (!template) return res.status(404).json({ message: 'Template event not found' });

    const { title, date, clientId, guestCount, budgetMinor, city } = req.body;
    const clonedEvent = await Event.create({
      title: title || `${template.title} (Copy)`,
      category: template.category,
      description: template.description,
      date: date ? new Date(date) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      timezone: template.timezone,
      location: {
        ...template.location,
        city: city || template.location.city
      },
      budgetMinor: budgetMinor ?? template.budgetMinor,
      currency: template.currency,
      guestCount: guestCount ?? template.guestCount,
      status: 'planning',
      ownerId: req.user._id,
      organizationId: req.user.activeOrganizationId || template.organizationId,
      clientId: clientId || undefined,
      isTemplate: false
    });

    // Clone requirements, tasks, and allocations
    const [reqs, tasks, allocations] = await Promise.all([
      EventRequirement.find({ eventId: template._id }),
      Task.find({ eventId: template._id }),
      BudgetAllocation.find({ eventId: template._id })
    ]);

    if (reqs.length > 0) {
      await EventRequirement.insertMany(
        reqs.map(r => ({
          eventId: clonedEvent._id,
          serviceCategory: r.serviceCategory,
          title: r.title,
          description: r.description,
          priority: r.priority,
          isEssential: r.isEssential,
          minBudgetMinor: r.minBudgetMinor,
          maxBudgetMinor: r.maxBudgetMinor,
          estimatedCostMinor: r.estimatedCostMinor,
          requiredCapacity: r.requiredCapacity,
          status: 'open',
          notes: r.notes
        }))
      );
    }

    if (tasks.length > 0) {
      await Task.insertMany(
        tasks.map(t => ({
          eventId: clonedEvent._id,
          title: t.title,
          description: t.description,
          priority: t.priority,
          status: 'pending'
        }))
      );
    }

    if (allocations.length > 0) {
      await BudgetAllocation.insertMany(
        allocations.map(a => ({
          eventId: clonedEvent._id,
          category: a.category,
          allocatedAmountMinor: a.allocatedAmountMinor,
          notes: a.notes
        }))
      );
    }

    return res.status(201).json(clonedEvent);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to clone template', error: error.message });
  }
};

export const deleteEvent = async (req: AuthRequest, res: Response) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    event.status = 'archived';
    await event.save();

    return res.json({ message: 'Event archived successfully' });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to delete event', error: error.message });
  }
};
