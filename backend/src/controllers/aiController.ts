import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { Event } from '../models/Event.js';
import { EventRequirement } from '../models/EventRequirement.js';
import { Booking } from '../models/Booking.js';
import { Task } from '../models/Task.js';
import { Guest } from '../models/Guest.js';
import { Vendor } from '../models/Vendor.js';
import { financialService } from '../services/financialService.js';
import { vendorMatchingService } from '../services/vendorMatchingService.js';
import { Anthropic } from '@anthropic-ai/sdk';
import { config } from '../config/env.js';

/**
 * Helper to call Anthropic Claude if API key is configured, returning null if unavailable.
 * AI strictly advises and never executes payments or confirms bookings automatically.
 */
async function callClaudeIfConfigured(systemPrompt: string, userPrompt: string): Promise<string | null> {
  if (!config.anthropicApiKey) return null;
  try {
    const anthropic = new Anthropic({ apiKey: config.anthropicApiKey });
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1500,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    });
    return (response.content[0] as any)?.text || null;
  } catch {
    return null;
  }
}

export const handleAiChat = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { messages, eventId } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ message: 'Messages array is required' });
    }

    let eventContext = '';
    let eventObj = null;

    if (eventId) {
      const allowed = await canUserAccessEvent(req.user, eventId, 'view');
      if (!allowed) {
        return res.status(403).json({ message: 'Forbidden: No access to this event' });
      }
      eventObj = await Event.findById(eventId);
      if (eventObj) {
        const budget = await financialService.getEventBudgetSummary(eventObj._id);
        eventContext = `You are helping plan the event "${eventObj.title}" (${eventObj.category}).
Date: ${new Date(eventObj.date).toDateString()}
Total Budget: ₹${(eventObj.budgetMinor / 100).toLocaleString('en-IN')}
Available Budget: ₹${(budget.availableBudgetMinor / 100).toLocaleString('en-IN')}
Guest count: ${eventObj.guestCount} guests
Location: ${eventObj.location.venue || 'TBD'}, ${eventObj.location.city}
Description: ${eventObj.description || 'None'}`;
      }
    }

    const systemPrompt = `You are "HiNi AI", an intelligent event management architect.
You help event organizers and planners configure service requirements, optimize budgets (in INR ₹), generate timelines, draft invitations, and identify logistical risks.
Important constraint: Never claim to process payments or confirm bookings automatically; advise the user on next steps in HiNi.
Format responses in clear Markdown. Be actionable, concise, and structured.
${eventContext ? `\nEvent Context:\n${eventContext}` : ''}`;

    if (!config.anthropicApiKey) {
      const lastUserMsg = messages[messages.length - 1]?.content || '';
      const fallback = getDeterministicAdvice(lastUserMsg, eventObj);
      return res.json({
        content: `*[Deterministic Planning Engine — Set ANTHROPIC_API_KEY for live Claude AI]*\n\n${fallback}`,
        isSimulated: true
      });
    }

    const anthropic = new Anthropic({ apiKey: config.anthropicApiKey });
    const formatted: Anthropic.MessageParam[] = messages.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: String(m.content ?? '')
    }));

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1500,
      system: systemPrompt,
      messages: formatted
    });

    const reply = (response.content[0] as any).text;
    return res.json({ content: reply, isSimulated: false });
  } catch (error: any) {
    return res.status(500).json({ message: 'AI assistance encountered an error', error: error.message });
  }
};

export const suggestBudget = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { eventId, category: rawCategory, totalBudgetMinor: rawBudget, guestCount: rawGuests } = req.body;

    let event = null;
    if (eventId) {
      const allowed = await canUserAccessEvent(req.user, eventId, 'view');
      if (!allowed) return res.status(403).json({ message: 'Forbidden: No access to this event' });
      event = await Event.findById(eventId);
    }

    const category = event?.category || rawCategory || 'wedding';
    const totalBudgetMinor = event?.budgetMinor || rawBudget || 50000000;
    const guestCount = event?.guestCount || rawGuests || 150;

    const splitByCategory: Record<string, { category: string; label: string; pct: number }[]> = {
      wedding: [
        { category: 'venue', label: 'Venue & Banquet', pct: 0.28 },
        { category: 'catering', label: 'Catering & Beverages', pct: 0.34 },
        { category: 'decoration', label: 'Floral & Styling', pct: 0.14 },
        { category: 'photography', label: 'Photography & Film', pct: 0.12 },
        { category: 'dj_music', label: 'Entertainment & Sound', pct: 0.05 },
        { category: 'other', label: 'Contingency Reserve', pct: 0.07 }
      ],
      corporate: [
        { category: 'venue', label: 'Conference Venue & AV', pct: 0.35 },
        { category: 'catering', label: 'Executive Catering', pct: 0.30 },
        { category: 'equipment_rental', label: 'Stage & Tech Production', pct: 0.15 },
        { category: 'photography', label: 'Media Coverage', pct: 0.10 },
        { category: 'other', label: 'Contingency Reserve', pct: 0.10 }
      ],
      birthday: [
        { category: 'catering', label: 'Food, Cake & Beverages', pct: 0.35 },
        { category: 'venue', label: 'Party Venue', pct: 0.25 },
        { category: 'decoration', label: 'Theme Decor & Balloons', pct: 0.20 },
        { category: 'dj_music', label: 'Music & Activities', pct: 0.12 },
        { category: 'other', label: 'Contingency Reserve', pct: 0.08 }
      ]
    };

    const template = splitByCategory[category] || splitByCategory.wedding;
    const suggestions = template.map(item => ({
      category: item.category,
      label: item.label,
      percentage: Math.round(item.pct * 100),
      suggestedMinor: Math.round(totalBudgetMinor * item.pct)
    }));

    const aiSummary = await callClaudeIfConfigured(
      'You are HiNi AI financial event strategist. Provide a concise 2-sentence budget strategy note.',
      `Category: ${category}, Budget: ₹${totalBudgetMinor / 100}, Guests: ${guestCount}. Allocation: ${JSON.stringify(suggestions)}`
    );

    return res.json({
      isSimulated: !aiSummary,
      category,
      totalBudgetMinor,
      guestCount,
      perGuestMinor: Math.round(totalBudgetMinor / Math.max(1, guestCount)),
      suggestions,
      narrative:
        aiSummary ||
        `Recommended ${category} budget split for ${guestCount} guests (~₹${Math.round(totalBudgetMinor / 100 / Math.max(1, guestCount)).toLocaleString('en-IN')}/guest), preserving a contingency buffer before locking vendor commitments.`
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to generate budget suggestions', error: error.message });
  }
};

export const suggestVendors = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { eventId, requirementId } = req.body;
    if (!eventId) return res.status(400).json({ message: 'eventId is required' });

    const allowed = await canUserAccessEvent(req.user, eventId, 'view');
    if (!allowed) return res.status(403).json({ message: 'Forbidden: No access to this event' });

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    if (requirementId) {
      const matches = await vendorMatchingService.matchVendorsForRequirement(
        requirementId,
        event.location.city,
        event.date
      );
      const top = matches.filter(m => m.eligibilityPassed).slice(0, 3);
      return res.json({
        isSimulated: !config.anthropicApiKey,
        advisoryOnly: true,
        matches: top,
        summary:
          top.length > 0
            ? `Top recommendation: ${top[0].vendorName} (${top[0].totalScore}/100 match score). Review terms and submit a quotation request manually.`
            : 'No eligible vendors passed all hard filters; consider adjusting budget cap or city.'
      });
    }

    const activeVendors = await Vendor.find({
      status: 'active',
      cities: new RegExp(event.location.city, 'i')
    })
      .sort({ rating: -1 })
      .limit(5);

    return res.json({
      isSimulated: !config.anthropicApiKey,
      advisoryOnly: true,
      vendors: activeVendors,
      summary: `Found ${activeVendors.length} active vendors in ${event.location.city} aligned with "${event.title}".`
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to suggest vendors', error: error.message });
  }
};

export const generateTasks = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { eventId, category: rawCategory } = req.body;

    let event = null;
    if (eventId) {
      const allowed = await canUserAccessEvent(req.user, eventId, 'view');
      if (!allowed) return res.status(403).json({ message: 'Forbidden: No access to this event' });
      event = await Event.findById(eventId);
    }

    const category = event?.category || rawCategory || 'event';
    const eventDate = event ? new Date(event.date) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const daysOut = (d: number) => {
      const dt = new Date(eventDate.getTime() - d * 24 * 60 * 60 * 1000);
      return dt > new Date() ? dt.toISOString() : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    };

    const tasks = [
      {
        title: `Lock core ${category} service requirements & budget caps`,
        description: 'Define must-have categories and set realistic upper budget limits.',
        priority: 'urgent',
        dueDate: daysOut(25)
      },
      {
        title: 'Shortlist & request quotations from top-matched vendors',
        description: 'Compare inclusions, cancellation terms, and date availability.',
        priority: 'high',
        dueDate: daysOut(18)
      },
      {
        title: 'Finalize guest list & dispatch unique RSVP links',
        description: 'Collect dietary and accessibility preferences without requiring guest sign-up.',
        priority: 'high',
        dueDate: daysOut(14)
      },
      {
        title: 'Conduct vendor arrival & floor-plan briefing',
        description: 'Confirm load-in schedule, power backup, and stage setup.',
        priority: 'medium',
        dueDate: daysOut(3)
      },
      {
        title: 'Prepare QR check-in desk & backup attendee list',
        description: 'Test QR scanning workflow for smooth gate entry.',
        priority: 'medium',
        dueDate: daysOut(1)
      }
    ];

    return res.json({
      isSimulated: !config.anthropicApiKey,
      category,
      tasks
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to generate tasks', error: error.message });
  }
};

export const generateInvitation = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { eventId, tone = 'warm', guestName = 'Valued Guest' } = req.body;
    if (!eventId) return res.status(400).json({ message: 'eventId is required' });

    const allowed = await canUserAccessEvent(req.user, eventId, 'view');
    if (!allowed) return res.status(403).json({ message: 'Forbidden: No access to this event' });

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const dateStr = new Date(event.date).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const venueStr = [event.location.venue, event.location.city].filter(Boolean).join(', ');

    const aiCopy = await callClaudeIfConfigured(
      'You write graceful, concise event invitations in Markdown.',
      `Write a ${tone} invitation for "${event.title}" (${event.category}) on ${dateStr} at ${venueStr} addressed to ${guestName}. Include a placeholder [RSVP_LINK].`
    );

    const fallbackCopy =
      tone === 'formal'
        ? `Dear ${guestName},\n\nYou are cordially invited to **${event.title}** on **${dateStr}** at **${venueStr}**.\n\nKindly confirm your attendance and share any dietary preferences using your personal invitation link: [RSVP_LINK].\n\nWe look forward to welcoming you.`
        : `Hi ${guestName}! ✨\n\nWe would love for you to celebrate **${event.title}** with us on **${dateStr}** at **${venueStr}**.\n\nTap your personal link to RSVP in seconds (no account needed): [RSVP_LINK]\n\nHope to see you there!`;

    return res.json({
      isSimulated: !aiCopy,
      subject: `You're Invited: ${event.title}`,
      content: aiCopy || fallbackCopy
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to generate invitation content', error: error.message });
  }
};

export const getEventSummary = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { eventId } = req.body;
    if (!eventId) return res.status(400).json({ message: 'eventId is required' });

    const allowed = await canUserAccessEvent(req.user, eventId, 'view');
    if (!allowed) return res.status(403).json({ message: 'Forbidden: No access to this event' });

    const [event, budget, requirements, bookings, tasks, guests] = await Promise.all([
      Event.findById(eventId),
      financialService.getEventBudgetSummary(eventId),
      EventRequirement.find({ eventId }),
      Booking.find({ eventId }),
      Task.find({ eventId }),
      Guest.find({ eventId })
    ]);

    if (!event) return res.status(404).json({ message: 'Event not found' });

    const unbookedEssential = requirements.filter(r => r.isEssential && r.status !== 'booked');
    const overdueTasks = tasks.filter(
      t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate).getTime() < Date.now()
    );
    const attendingGuests = guests.filter(g => g.rsvpStatus === 'attending').length;
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed').length;

    const risks: string[] = [];
    if (budget.isOverBudget) {
      risks.push('Total commitments + pending exposure exceed the total event budget.');
    }
    if (unbookedEssential.length > 0) {
      risks.push(`${unbookedEssential.length} essential service requirement(s) are not yet booked.`);
    }
    if (overdueTasks.length > 0) {
      risks.push(`${overdueTasks.length} task(s) are currently overdue.`);
    }

    const aiInsight = await callClaudeIfConfigured(
      'You are HiNi AI executive event advisor. Summarize readiness and top priorities concisely.',
      `Event: ${event.title}, Budget available: ₹${budget.availableBudgetMinor / 100}, Confirmed bookings: ${confirmedBookings}/${bookings.length}, Guests attending: ${attendingGuests}/${guests.length}, Risks: ${risks.join('; ')}`
    );

    return res.json({
      isSimulated: !aiInsight,
      metrics: {
        confirmedBookings,
        totalBookings: bookings.length,
        requirementsBooked: requirements.filter(r => r.status === 'booked').length,
        totalRequirements: requirements.length,
        completedTasks: tasks.filter(t => t.status === 'completed').length,
        totalTasks: tasks.length,
        attendingGuests,
        totalGuests: guests.length,
        isOverBudget: budget.isOverBudget,
        availableBudgetMinor: budget.availableBudgetMinor
      },
      risks,
      summary:
        aiInsight ||
        `${event.title} has ${confirmedBookings} confirmed booking(s), ${tasks.filter(t => t.status === 'completed').length}/${tasks.length} tasks complete, and ${attendingGuests}/${guests.length} invited guests attending.${risks.length > 0 ? ` Attention needed: ${risks.join(' ')}` : ' All core milestones are on track.'}`
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to generate event summary', error: error.message });
  }
};

function getDeterministicAdvice(query: string, event: any) {
  const q = query.toLowerCase();
  const title = event ? event.title : 'your event';
  const category = event ? event.category : 'event';
  const budgetMajor = event ? event.budgetMinor / 100 : 250000;
  const guests = event ? event.guestCount : 100;

  if (q.includes('budget') || q.includes('cost') || q.includes('allocation')) {
    const venue = Math.round(budgetMajor * 0.3);
    const catering = Math.round(budgetMajor * 0.35);
    const photo = Math.round(budgetMajor * 0.15);
    const decor = Math.round(budgetMajor * 0.12);
    const buffer = Math.round(budgetMajor * 0.08);

    return `### Recommended Budget Allocation for **${title}** (₹${budgetMajor.toLocaleString('en-IN')})
- **Catering & Beverages (35%)**: ₹${catering.toLocaleString('en-IN')} (₹${Math.round(catering / (guests || 1))} per guest)
- **Venue & Banquets (30%)**: ₹${venue.toLocaleString('en-IN')}
- **Photography & Video (15%)**: ₹${photo.toLocaleString('en-IN')}
- **Decor & Styling (12%)**: ₹${decor.toLocaleString('en-IN')}
- **Contingency Reserve (8%)**: ₹${buffer.toLocaleString('en-IN')}

*Use the HiNi Budget Ledger to lock commitments and prevent double-counting.*`;
  }

  if (q.includes('timeline') || q.includes('schedule') || q.includes('task')) {
    return `### Planning Roadmap for **${title}** (${category})
1. **Milestone 1 — Requirements Freezing**: Declare essential requirements with maximum budget caps in HiNi.
2. **Milestone 2 — Vendor Selection**: Match with verified vendors and compare proposals side-by-side.
3. **Milestone 3 — Slot Confirmation**: Reserve dates and confirm bookings to lock vendor slots.
4. **Milestone 4 — Guest Invitations**: Distribute unguessable RSVP links and monitor real-time dietary replies.
5. **Event Day — Live QR Check-in**: Use organizer check-in to verify attendees instantly without duplicate scans.`;
  }

  if (q.includes('invit') || q.includes('rsvp') || q.includes('guest')) {
    return `### Guest & RSVP Guidance for **${title}**
- Share each guest's unique invitation link so they can RSVP without creating an account.
- Ask about **dietary preferences** (Veg, Vegan, Jain, Allergies) and **accessibility needs** early.
- Keep your QR Check-in console open at the venue entrance to prevent duplicate scans.`;
  }

  return `### HiNi Planning Assistant
I can assist you with your **${category}** event: **"${title}"** (Budget: ₹${budgetMajor.toLocaleString('en-IN')}, ${guests} guests).

Try asking:
- *"How should I allocate my ₹${budgetMajor.toLocaleString('en-IN')} budget across vendors?"*
- *"What are the critical checklist tasks for a ${category}?"*
- *"Draft invitation messaging and RSVP tips for my guests."*`;
}
