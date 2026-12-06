import { AnalyticsService, MIN_ANALYTICS_SAMPLE } from './analytics.service';

const dims = (v: number) => ({
  economy: v, governance: v, civil_liberties: v, society: v,
  diplomacy: v, environment: v, justice: v, technology: v,
});

function serviceWith(users: string[], entries: { userId: string; createdAt: Date; v: number }[]) {
  const prisma: any = {
    user: { findMany: jest.fn().mockResolvedValue(users.map((id) => ({ id }))) },
    compassEntry: {
      findMany: jest.fn().mockResolvedValue(
        entries.map((e) => ({ userId: e.userId, createdAt: e.createdAt, dimensions: dims(e.v) })),
      ),
    },
  };
  return { service: new AnalyticsService(prisma), prisma };
}

const ids = (n: number) => Array.from({ length: n }, (_, i) => `u${i}`);

describe('analytics minimum sample', () => {
  it('aggregate: fewer than the minimum users returns nothing', async () => {
    const users = ids(MIN_ANALYTICS_SAMPLE - 1);
    const { service } = serviceWith(users, users.map((u) => ({ userId: u, createdAt: new Date(), v: 0.9 })));
    const res = await service.getAggregateCompass('IR');
    expect(res.sampleSize).toBe(0);
    expect(Object.values(res.dimensions).every((v) => v === 0)).toBe(true);
  });

  it('aggregate: at the minimum it averages', async () => {
    const users = ids(MIN_ANALYTICS_SAMPLE);
    const { service } = serviceWith(users, users.map((u) => ({ userId: u, createdAt: new Date(), v: 0.5 })));
    const res = await service.getAggregateCompass();
    expect(res.sampleSize).toBe(MIN_ANALYTICS_SAMPLE);
    expect(res.dimensions.economy).toBe(0.5);
  });

  it('distribution: fewer than the minimum users has empty buckets', async () => {
    const users = ids(1);
    const { service } = serviceWith(users, [{ userId: 'u0', createdAt: new Date(), v: 0.9 }]);
    const res = await service.getDistribution('IR');
    expect(res.every((a) => a.buckets.every((b) => b.count === 0) && a.mean === 0)).toBe(true);
  });

  it('trends: many snapshots from one person do not make a month visible', async () => {
    const may = new Date('2026-05-10T12:00:00Z');
    const { service } = serviceWith(['u0'], Array.from({ length: 10 }, () => ({ userId: 'u0', createdAt: may, v: 0.7 })));
    expect(await service.getTrends(24)).toEqual([]);
  });

  it('trends: a month with enough distinct people is shown', async () => {
    const may = new Date('2026-05-10T12:00:00Z');
    const users = ids(MIN_ANALYTICS_SAMPLE);
    const { service } = serviceWith(users, users.map((u) => ({ userId: u, createdAt: may, v: 0.2 })));
    const res = await service.getTrends(24);
    expect(res).toHaveLength(1);
    expect(res[0].sampleSize).toBe(MIN_ANALYTICS_SAMPLE);
  });
});
