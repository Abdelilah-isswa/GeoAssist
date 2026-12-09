const { buildTakeChargeUpdate, buildStatusUpdate } = require('../src/rules/interventionRules');
const { STATUS } = require('../src/utils/constants');

const techBase = { _id: 't1', available: true, location: { type: 'Point', coordinates: [-7.6, 33.5] }, activeIntervention: null };
const openIntervention = { _id: 'i1', status: STATUS.OPEN, technician: null };

describe('prise en charge', () => {
  test('une prise en charge valide prépare statut, technicien et historique', () => {
    const now = new Date('2026-01-01T10:00:00Z');
    const update = buildTakeChargeUpdate(techBase, openIntervention, now);
    expect(update.$set).toEqual({ status: STATUS.ASSIGNED, technician: 't1' });
    expect(update.$push.history).toEqual({ status: STATUS.ASSIGNED, actor: 't1', date: now });
  });

  test.each([
    ['indisponible', { ...techBase, available: false }],
    ['déjà occupé', { ...techBase, activeIntervention: 'i9' }],
    ['sans position', { ...techBase, location: undefined }],
  ])('un technicien %s ne peut pas prendre une intervention (403)', (_, tech) => {
    expect(() => buildTakeChargeUpdate(tech, openIntervention)).toThrow(expect.objectContaining({ status: 403 }));
  });

  test('une intervention déjà affectée ne peut pas être reprise (409)', () => {
    expect(() => buildTakeChargeUpdate(techBase, { ...openIntervention, status: STATUS.ASSIGNED }))
      .toThrow(expect.objectContaining({ status: 409 }));
  });
});

describe('cycle de vie', () => {
  const assigned = { status: STATUS.ASSIGNED, technician: 't1' };

  test("le technicien affecté ne peut pas clôturer une intervention encore 'affectee' (409)", () => {
    expect(() => buildStatusUpdate(techBase, assigned, STATUS.DONE)).toThrow(expect.objectContaining({ status: 409 }));
  });

  test('démarrer puis terminer enregistre la date de clôture', () => {
    expect(buildStatusUpdate(techBase, assigned, STATUS.IN_PROGRESS).$set.status).toBe(STATUS.IN_PROGRESS);
    const end = buildStatusUpdate(techBase, { ...assigned, status: STATUS.IN_PROGRESS }, STATUS.DONE);
    expect(end.$set.closedAt).toBeInstanceOf(Date);
  });

  test('un autre technicien est refusé (403)', () => {
    expect(() => buildStatusUpdate({ _id: 'autre' }, assigned, STATUS.IN_PROGRESS)).toThrow(expect.objectContaining({ status: 403 }));
  });
});
