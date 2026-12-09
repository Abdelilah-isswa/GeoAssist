const interventionService = require('../services/interventionService');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const interventions = await interventionService.list(req.user, req.query);
  res.json(interventions);
});

const create = asyncHandler(async (req, res) => {
  const intervention = await interventionService.create(req.user, req.body);
  res.status(201).json(intervention);
});

const nearby = asyncHandler(async (req, res) => {
  const results = await interventionService.findNearby(req.user, req.query.rayon);
  res.json(results);
});

const getOne = asyncHandler(async (req, res) => {
  const intervention = await interventionService.getById(req.user, req.params.id);
  res.json(intervention);
});

const takeCharge = asyncHandler(async (req, res) => {
  const intervention = await interventionService.takeCharge(req.user, req.params.id, req.body.rayon);
  res.json(intervention);
});

const changeStatus = asyncHandler(async (req, res) => {
  const intervention = await interventionService.changeStatus(req.user, req.params.id, req.body.statut);
  res.json(intervention);
});

const addNote = asyncHandler(async (req, res) => {
  const note = await interventionService.addNote(req.user, req.params.id, req.body);
  res.status(201).json(note);
});

module.exports = { list, create, nearby, getOne, takeCharge, changeStatus, addNote };
