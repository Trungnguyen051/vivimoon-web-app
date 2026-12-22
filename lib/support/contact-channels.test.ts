import { describe, it, expect } from 'vitest';
import { CONTACT_CHANNELS, contactHotline, contactZalo } from './contact-channels';

describe('the Zalo channel', () => {
  it("opens zalo.me on the hotline's digits, provisional with the hotline (spec #425)", () => {
    expect(contactZalo().href).toBe(`https://zalo.me/${contactHotline().value.replace(/\D/g, '')}`);
  });

  it('is not one of the hub\'s channels: only the "Hoàn hàng" pop-up reads it', () => {
    expect(CONTACT_CHANNELS.map((c) => c.id)).not.toContain('zalo');
  });
});
