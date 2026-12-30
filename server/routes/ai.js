const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const Event = require('../models/Event');
const { Anthropic } = require('@anthropic-ai/sdk');

// @route   POST /api/ai/chat
router.post('/chat', auth, async (req, res) => {
  try {
    const { messages, eventId } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ message: 'Messages are required' });
    }

    let eventContext = '';
    let eventObj = null;

    if (eventId) {
      eventObj = await Event.findOne({ _id: eventId, owner: req.user.id });
      if (eventObj) {
        eventContext = `You are helping plan the event "${eventObj.title}" which is a "${eventObj.type}" event.
Date: ${new Date(eventObj.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
Budget: ₹${eventObj.budget.toLocaleString('en-IN')}
Guest count: ${eventObj.guestCount} guests
Location: ${eventObj.location.venue || 'Not specified'}${eventObj.location.city ? `, ${eventObj.location.city}` : ''}
Description: ${eventObj.description || 'None'}`;
      }
    }

    const systemPrompt = `You are "HiNi AI", a professional and creative event planning assistant built into the HiNi platform. Your goal is to guide the user in organizing traditional Indian and modern events (weddings, gruhapravesha, festivals, birthdays, workshops, etc.). You give concrete, actionable advice, lay out timelines, recommend budget breakdowns, suggest vendor checklists, and help manage coordination stress.
Keep your answers engaging, encouraging, and formatted beautifully in Markdown with clear sections, headers, and bullet points. Format all currency amounts in Indian Rupees (₹) and use Indian formatting conventions where appropriate.
${eventContext ? `\nContext for the current event:\n${eventContext}` : 'You are currently helping the user with general event planning advice.'}`;

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      const userMessage = messages[messages.length - 1]?.content || '';
      const fallbackResponse = getFallbackResponse(userMessage, eventObj);
      return res.json({
        content: `⚠️ *[Offline Mode — Configure ANTHROPIC_API_KEY in server/.env to use Claude AI]* \n\n${fallbackResponse}`,
        offline: true
      });
    }

    const anthropic = new Anthropic({ apiKey });
    const formattedMessages = messages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content
    }));

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1500,
      system: systemPrompt,
      messages: formattedMessages
    });

    const reply = response.content[0].text;
    res.json({ content: reply, offline: false });

  } catch (error) {
    console.error('HiNi AI Chat Error:', error);
    res.status(500).json({ message: 'HiNi AI encountered an error', error: error.message });
  }
});

function getFallbackResponse(query, event) {
  const q = query.toLowerCase();
  const title = event ? event.title : 'your event';
  const type = event ? event.type : 'general';
  const budget = event ? event.budget : 150000;
  const guests = event ? event.guestCount : 80;

  if (q.includes('timeline') || q.includes('schedule') || q.includes('plan')) {
    if (type === 'wedding') {
      return `Here is a custom planning timeline for your Wedding (**${title}**):\n\n* **6 Months Out**: Finalize venue booking, catering, and essential vendors (Photographer, Mehndi Artist, Makeup).\n* **3 Months Out**: Draft guest lists, design digital invitations, begin clothing selection.\n* **1 Month Out**: Distribute invites with RSVP links, freeze menus, confirm Priest and Decorators.\n* **1 Week Out**: Final calls with all vendors, organize guest logistics.\n* **Event Day**: Scan guest QR codes for live check-in on your HiNi dashboard. Enjoy! 🎊`;
    } else if (type === 'gruhapravesha') {
      return `Here is a custom planning timeline for your Gruhapravesha (**${title}**):\n\n* **3 Weeks Out**: Select auspicious muhurta, compile guest list, order puja items.\n* **2 Weeks Out**: Book Priest, organize decorations, send digital invitations via HiNi.\n* **1 Week Out**: Finalize prasadam menu and clean new home thoroughly.\n* **Puja Day**: Decorate entrance with rangoli, set up puja altar, welcome guests with live QR check-ins!`;
    }
    return `Here is a planning timeline for **${title}**:\n\n* **Phase 1 (Setup)**: Secure the venue, define themes, outline checklist tasks.\n* **Phase 2 (Coordination)**: Finalize vendors, send invitations, collect RSVPs.\n* **Phase 3 (Final Prep)**: Verify catering, coordinate floral setups, assign roles.\n* **Phase 4 (Execution)**: Use HiNi QR scanning for instant live check-in tracking.`;
  }

  if (q.includes('budget') || q.includes('cost') || q.includes('expense')) {
    const cater = Math.round(budget * 0.40);
    const decor = Math.round(budget * 0.25);
    const venue = Math.round(budget * 0.15);
    const photos = Math.round(budget * 0.10);
    const misc = Math.round(budget * 0.10);
    return `Recommended budget allocation for **${title}** (₹${budget.toLocaleString('en-IN')}):\n\n* **Catering & Beverages (40%)**: ₹${cater.toLocaleString('en-IN')}\n* **Decoration & Flowers (25%)**: ₹${decor.toLocaleString('en-IN')}\n* **Venue Hire (15%)**: ₹${venue.toLocaleString('en-IN')}\n* **Photography & Media (10%)**: ₹${photos.toLocaleString('en-IN')}\n* **Miscellaneous & Emergency (10%)**: ₹${misc.toLocaleString('en-IN')}\n\n*Tip: Log these in the HiNi Budget tracker to monitor real-time paid vs pending.*`;
  }

  if (q.includes('guest') || q.includes('rsvp') || q.includes('invite')) {
    return `Managing your **${guests} guests** for **${title}**:\n\n1. **HiNi Invitations**: Send direct RSVP links — guests confirm via the public RSVP page.\n2. **Live Check-in**: Volunteers scan guest QR codes at entry for instant confirmation.\n3. **Dietary Tracking**: Log preferences in the Guests section to coordinate with your caterer.`;
  }

  return `Hello! I am **HiNi AI**, your intelligent event planning assistant. 🌟\n\nI see you're organizing a **${type}** event called **"${title}"** — ₹${budget.toLocaleString('en-IN')} budget, **${guests} guests**.\n\nAsk me to:\n* Draft a **custom timeline**\n* Create a **budget breakdown** (₹)\n* Build a **vendor checklist**\n* Prepare **RSVP invitation messages**`;
}

module.exports = router;
