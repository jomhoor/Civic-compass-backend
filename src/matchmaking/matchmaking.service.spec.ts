import { MatchmakingService } from './matchmaking.service';

const FULL = '0x1234567890abcdef1234567890abcdef12345678';

function setup(receiverMode: string | null, existing: any = null) {
  const prisma: any = {
    user: {
      findUnique: jest.fn(async () => (receiverMode ? { sharingMode: receiverMode } : null)),
    },
    connectionRequest: {
      findFirst: jest.fn(async () => existing),
      findUnique: jest.fn(async () => existing && {
        ...existing,
        sender: { id: existing.senderId, displayName: null, walletAddress: FULL },
        receiver: { id: existing.receiverId, displayName: null, walletAddress: FULL },
      }),
      findMany: jest.fn(async () => [
        { id: 'c1', status: 'PENDING', sender: { id: 's', displayName: null, walletAddress: FULL } },
      ]),
      create: jest.fn(async ({ data }) => ({ id: 'new', ...data, receiver: { id: data.receiverId, displayName: null, walletAddress: FULL } })),
      update: jest.fn(async ({ data }) => ({
        ...existing,
        ...data,
        sender: { id: 's', displayName: null, walletAddress: FULL },
        receiver: { id: 'r', displayName: null, walletAddress: FULL },
      })),
    },
  };
  return { prisma, service: new MatchmakingService(prisma) };
}

describe('MatchmakingService connection requests', () => {
  it.each(['GHOST', null])('refuses a request to a user who is %s', async (mode) => {
    const { prisma, service } = setup(mode);
    await expect(service.sendConnectionRequest('me', 'r', 'mirror', 0.9)).rejects.toThrow('User not found');
    expect(prisma.connectionRequest.create).not.toHaveBeenCalled();
  });

  it('refuses a renewed request to a user who is now hidden', async () => {
    const { prisma, service } = setup('GHOST', { id: 'c', senderId: 'me', receiverId: 'r', status: 'DECLINED' });
    await expect(service.sendConnectionRequest('me', 'r', 'mirror', 0.9)).rejects.toThrow('User not found');
    expect(prisma.connectionRequest.update).not.toHaveBeenCalled();
  });

  it("creates a request to a sharing user and hides the receiver's full address", async () => {
    const { service } = setup('PUBLIC');
    const res: any = await service.sendConnectionRequest('me', 'r', 'mirror', 0.9);
    expect(res.status).toBe('PENDING');
    expect(res.receiver.walletAddress).toBe('0x1234...5678');
  });

  it('still auto-accepts when the other person already asked, with full addresses', async () => {
    const { service } = setup('GHOST', { id: 'c', senderId: 'r', receiverId: 'me', status: 'PENDING' });
    const res: any = await service.sendConnectionRequest('me', 'r', 'mirror', 0.9);
    expect(res.status).toBe('ACCEPTED');
    expect(res.sender.walletAddress).toBe(FULL);
  });

  it("does not reveal the sender's full address on decline", async () => {
    const { service } = setup('PUBLIC', { id: 'c', senderId: 's', receiverId: 'me', status: 'PENDING' });
    const res: any = await service.respondToConnection('c', 'me', 'DECLINED');
    expect(res.sender.walletAddress).toBe('0x1234...5678');
  });

  it('shows incoming requests with shortened sender addresses', async () => {
    const { service } = setup('PUBLIC');
    const [req]: any = await service.getIncomingRequests('me');
    expect(req.sender.walletAddress).toBe('0x1234...5678');
  });
});
