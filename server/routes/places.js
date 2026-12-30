const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');

// Indian venue/city fallback dataset for offline mode
const INDIAN_CITIES = [
  'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai',
  'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Surat',
  'Lucknow', 'Kanpur', 'Nagpur', 'Indore', 'Bhopal',
  'Visakhapatnam', 'Vadodara', 'Coimbatore', 'Kochi', 'Mysore'
];

const VENUE_TYPES = [
  'Banquet Hall', 'Convention Centre', 'Garden Resort', 'Farmhouse',
  'Rooftop Venue', 'Heritage Palace', 'Beach Resort', 'Club House',
  'Community Hall', 'Star Hotel', 'Marriage Hall', 'Open Lawn'
];

function generateOfflineSuggestions(query) {
  const q = (query || '').toLowerCase();
  const results = [];

  // Match cities
  const matchedCities = INDIAN_CITIES.filter(c => c.toLowerCase().includes(q));

  // Combine cities with venue types to produce suggestions
  const baseCities = matchedCities.length > 0 ? matchedCities.slice(0, 3) : INDIAN_CITIES.slice(0, 3);

  baseCities.forEach(city => {
    VENUE_TYPES.slice(0, 4).forEach(type => {
      results.push({
        place_id: `offline_${city}_${type}`.replace(/\s/g, '_').toLowerCase(),
        description: `${type}, ${city}, India`,
        structured_formatting: {
          main_text: `${type}`,
          secondary_text: `${city}, India`
        }
      });
    });
  });

  return results.slice(0, 8);
}

// @route   GET /api/places/autocomplete
// @desc    Search for venue/location suggestions
// @access  Private
router.get('/autocomplete', auth, async (req, res) => {
  try {
    const { input } = req.query;
    if (!input) return res.json({ predictions: [] });

    const apiKey = process.env.GOOGLE_PLACES_API_KEY;

    if (!apiKey) {
      // Offline fallback: return intelligent Indian venue suggestions
      const predictions = generateOfflineSuggestions(input);
      return res.json({ predictions, offline: true });
    }

    // Live Google Places API call
    const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&types=establishment&components=country:in&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json({ predictions: data.predictions || [], offline: false });
  } catch (error) {
    console.error('Places API Error:', error);
    // Fallback gracefully on error
    const predictions = generateOfflineSuggestions(req.query.input);
    res.json({ predictions, offline: true });
  }
});

// @route   GET /api/places/details
// @desc    Get place details by place_id
// @access  Private
router.get('/details', auth, async (req, res) => {
  try {
    const { place_id } = req.query;
    if (!place_id) return res.status(400).json({ message: 'place_id is required' });

    // If offline place_id, return mock detail
    if (place_id.startsWith('offline_')) {
      const parts = place_id.replace('offline_', '').split('_');
      return res.json({
        result: {
          name: parts.slice(0, -1).join(' '),
          formatted_address: `${parts.join(', ')}, India`,
          geometry: { location: { lat: 12.9716, lng: 77.5946 } }
        },
        offline: true
      });
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) return res.json({ result: null, offline: true });

    const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place_id}&fields=name,formatted_address,geometry&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    res.json({ result: data.result || null, offline: false });
  } catch (error) {
    console.error('Places Details Error:', error);
    res.status(500).json({ message: 'Failed to fetch place details', error: error.message });
  }
});

module.exports = router;
