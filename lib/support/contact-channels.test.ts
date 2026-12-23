import { describe, it, expect } from 'vitest';
import { contactEmail, contactHotline, contactZalo } from './contact-channels';

describe('contact channels', () => {
  const digits = contactHotline().value.replace(/\D/g, '');

  it('call the hotline and write to the email they show', () => {
    expect(contactHotline().href).toBe(`tel:${digits}`);
    expect(contactEmail().href).toBe(`mailto:${contactEmail().value}`);
  });

  it("open zalo.me on the hotline's digits, provisional with the hotline (spec #425)", () => {
    expect(contactZalo().href).toBe(`https://zalo.me/${digits}`);
  });
});
