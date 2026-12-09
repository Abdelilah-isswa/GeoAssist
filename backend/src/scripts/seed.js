// Remplit la base avec des données de test (efface tout avant !)
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDb = require('../config/db');
const User = require('../models/User');
const Sector = require('../models/Sector');
const Site = require('../models/Site');
const Intervention = require('../models/Intervention');

const PASSWORD = 'Password123!';

// Crée un Point GeoJSON : attention à l'ordre [longitude, latitude]
function point(longitude, latitude) {
  return { type: 'Point', coordinates: [longitude, latitude] };
}

// Date située il y a "minutes" minutes
function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60000);
}

// Intervention "à prendre en charge"
function openIntervention(title, site, client) {
  const created = minutesAgo(600);
  return {
    title: title,
    description: 'Panne signalée : ' + title,
    client: client._id,
    site: site._id,
    sector: site.sector,
    location: site.location,
    status: 'a_prendre_en_charge',
    createdAt: created,
    history: [{ status: 'a_prendre_en_charge', actor: client._id, date: created }],
  };
}

// Intervention terminée après "minutes" minutes
function doneIntervention(title, site, client, technician, minutes) {
  const created = minutesAgo(minutes + 200);
  const closed = new Date(created.getTime() + minutes * 60000);
  return {
    title: title,
    description: 'Panne signalée : ' + title,
    client: client._id,
    site: site._id,
    sector: site.sector,
    location: site.location,
    technician: technician._id,
    status: 'terminee',
    createdAt: created,
    closedAt: closed,
    history: [
      { status: 'a_prendre_en_charge', actor: client._id, date: created },
      { status: 'affectee', actor: technician._id, date: new Date(created.getTime() + 60000) },
      { status: 'en_cours', actor: technician._id, date: new Date(created.getTime() + 120000) },
      { status: 'terminee', actor: technician._id, date: closed },
    ],
  };
}

async function seed() {
  await connectDb();

  // 1. On vide les collections
  await User.deleteMany({});
  await Sector.deleteMany({});
  await Site.deleteMany({});
  await Intervention.deleteMany({});

  const hash = await bcrypt.hash(PASSWORD, 10);

  // 2. Utilisateurs : 2 clients et 2 techniciens
  const client1 = await User.create({ name: 'Client Alpha', email: 'client1@geoassist.test', password: hash, role: 'client' });
  const client2 = await User.create({ name: 'Client Beta', email: 'client2@geoassist.test', password: hash, role: 'client' });
  const tech1 = await User.create({
    name: 'Technicien Karim', email: 'tech1@geoassist.test', password: hash, role: 'technicien',
    available: true, location: point(-7.6192, 33.595), locationUpdatedAt: new Date(),
  });
  const tech2 = await User.create({
    name: 'Technicienne Salma', email: 'tech2@geoassist.test', password: hash, role: 'technicien',
    available: true, location: point(-7.5898, 33.5731), locationUpdatedAt: new Date(),
  });

  // tech3 : a déjà pris une mission (statut "affectee"), donc occupé
  const tech3 = await User.create({
    name: 'Technicien Youssef', email: 'tech3@geoassist.test', password: hash, role: 'technicien',
    available: true, location: point(-7.4, 33.68), locationUpdatedAt: new Date(),
  });

  // 3. Secteurs (le dernier est inactif)
  const casa = await Sector.create({ code: 'CASA', label: 'Casablanca', active: true });
  const rabat = await Sector.create({ code: 'RABAT', label: 'Rabat-Salé', active: true });
  const marrakech = await Sector.create({ code: 'MARR', label: 'Marrakech (désactivé)', active: false });

  // 4. Sites (distances approximatives depuis tech1)
  const maarif = await Site.create({ name: 'Atelier Maarif', address: 'Bd Zerktouni, Casablanca', client: client1._id, sector: casa._id, location: point(-7.635, 33.588) }); // ~1,8 km
  const ainSebaa = await Site.create({ name: 'Entrepôt Ain Sebaa', address: 'Ain Sebaa, Casablanca', client: client1._id, sector: casa._id, location: point(-7.538, 33.609) }); // ~8 km
  const technopark = await Site.create({ name: 'Bureau Technopark', address: 'Route de Nouaceur, Casablanca', client: client1._id, sector: casa._id, location: point(-7.64, 33.54) }); // ~6,5 km
  const agdal = await Site.create({ name: 'Siège Agdal', address: 'Agdal, Rabat', client: client2._id, sector: rabat._id, location: point(-6.8498, 34.0) }); // ~85 km
  const mohammedia = await Site.create({ name: 'Usine Mohammedia', address: 'Zone industrielle, Mohammedia', client: client2._id, sector: casa._id, location: point(-7.383, 33.686) }); // ~28 km
  const gueliz = await Site.create({ name: 'Dépôt Guéliz', address: 'Guéliz, Marrakech', client: client2._id, sector: marrakech._id, location: point(-8.0089, 31.634) }); // ~240 km

  // 5. Interventions
  // Une mission EN COURS pour tech2 (donc tech2 est occupée et ne peut pas en prendre une autre)
  const startedAt = minutesAgo(120);
  const activeMission = openIntervention('Convoyeur bloqué', technopark, client1);
  activeMission.status = 'en_cours';
  activeMission.technician = tech2._id;
  activeMission.createdAt = startedAt;
  activeMission.history = [
    { status: 'a_prendre_en_charge', actor: client1._id, date: startedAt },
    { status: 'affectee', actor: tech2._id, date: minutesAgo(110) },
    { status: 'en_cours', actor: tech2._id, date: minutesAgo(100) },
  ];

  // Une mission AFFECTÉE à tech3 (pas encore démarrée)
  const assignedAt = minutesAgo(60);
  const assignedMission = openIntervention('Pompe défaillante', mohammedia, client2);
  assignedMission.status = 'affectee';
  assignedMission.technician = tech3._id;
  assignedMission.createdAt = assignedAt;
  assignedMission.history = [
    { status: 'a_prendre_en_charge', actor: client2._id, date: assignedAt },
    { status: 'affectee', actor: tech3._id, date: minutesAgo(50) },
  ];

  const created = await Intervention.create([
    openIntervention('Imprimante industrielle en panne', maarif, client1), // ouverte ~1,8 km de tech1
    openIntervention('Fuite hydraulique', technopark, client1),            // ouverte ~6,5 km
    openIntervention('Onduleur en alarme', ainSebaa, client1),             // ouverte ~8 km
    openIntervention('Tableau électrique disjoncte', mohammedia, client2), // ouverte ~28 km
    openIntervention('Serveur inaccessible', agdal, client2),              // ouverte ~85 km (hors rayon max)
    openIntervention('Caméra de sécurité HS', gueliz, client2),            // ouverte, secteur inactif
    activeMission,
    assignedMission,
    doneIntervention('Ventilation bruyante', maarif, client1, tech1, 30),  // terminée en 30 min
    doneIntervention('Compresseur arrêté', ainSebaa, client1, tech1, 90),  // terminée en 90 min
    doneIntervention('Ascenseur en panne', agdal, client2, tech2, 45),
  ]);

  // tech2 a une mission active
  tech2.activeIntervention = activeMission._id;
  await tech2.save();
  tech3.activeIntervention = assignedMission._id;
  await tech3.save();

  // 6. On crée les index (2dsphere)
  await Intervention.syncIndexes();
  await Site.syncIndexes();

  console.log('Seed terminé : 5 comptes, 3 secteurs, 6 sites, ' + created.length + ' interventions');
  console.log('Mot de passe de tous les comptes : ' + PASSWORD);
  await mongoose.disconnect();
}

seed().catch(function (error) {
  console.error(error);
  process.exit(1);
});
