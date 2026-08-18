const Venue = require('../models/Venue');

async function createVenue(req, res) {
  const { name, city, country, pitchType } = req.body;
  if (!name || !city || !country) return res.status(400).json({ message: 'name, city and country are required' });

  const venue = await Venue.create({ name: name.trim(), city: city.trim(), country: country.trim(), pitchType });
  res.status(201).json(venue);
}

async function listVenues(req, res) {
  const venues = await Venue.find().sort({ createdAt: -1 });
  res.json(venues);
}

async function deleteVenue(req, res) {
  const venue = await Venue.findByIdAndDelete(req.params.id);
  if (!venue) return res.status(404).json({ message: 'Venue not found' });
  res.json({ ok: true });
}

module.exports = { createVenue, listVenues, deleteVenue };
