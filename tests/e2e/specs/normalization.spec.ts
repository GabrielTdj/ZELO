import { test, expect } from '@playwright/test';
import { normalizePhoneNumber } from '@/lib/phone-normalizer';
import { runChatAgent } from '@/lib/ai-agent';

test.describe('Phone Normalization & Localization', () => {
  test('Should normalize phone numbers for different countries', async () => {
    // 1. Brazil
    const brPhone = normalizePhoneNumber('+55 (11) 99999-8888');
    expect(brPhone).toBe('5511999998888');

    // 2. Mexico with mobile '1' prefix
    const mxPhoneWith1 = normalizePhoneNumber('+52 1 55 1234 5678');
    expect(mxPhoneWith1).toBe('525512345678');

    // 3. Mexico without mobile '1' prefix
    const mxPhoneWithout1 = normalizePhoneNumber('525512345678');
    expect(mxPhoneWithout1).toBe('525512345678');

    // 4. Argentina with mobile '9' prefix
    const arPhoneWith9 = normalizePhoneNumber('+54 9 11 1234 5678');
    expect(arPhoneWith9).toBe('541112345678');
  });

  test('Should localize mock agent replies and parse names in Spanish', async () => {
    const client = {
      name: 'Clínica Dental CDMX',
      brand_description: 'Consultas dentales en México.',
      brand_identity: {},
      locale: 'es-MX'
    };

    // 1. Qualifying (Ask for name)
    const res1 = await runChatAgent(client, [], { status: 'qualifying' }, 'Hola');
    expect(res1.reply).toContain('¿cuál es tu nombre?');
    expect(res1.newState.status).toBe('qualifying');

    // 2. Qualifying (Submit name, ask for reason)
    const res2 = await runChatAgent(client, [], { status: 'qualifying' }, 'Me llamo Carlos Gómez');
    expect(res2.newState.leadName).toBe('Carlos');
    expect(res2.reply.toLowerCase()).toMatch(/ayudar|ajudar/);

    // 3. Qualifying (Submit reason, transition to scheduling, show Spanish options)
    const res3 = await runChatAgent(
      client,
      [],
      { status: 'qualifying', leadName: 'Carlos' },
      'Me duele una muela'
    );
    expect(res3.newState.status).toBe('scheduling');
    expect(res3.reply).toMatch(/agendar una (cita|consulta)/);
    expect(res3.reply).toContain('3 horarios disponibles');


    // 4. Scheduling (Select option, request justified email)
    const res4 = await runChatAgent(
      client,
      [],
      { status: 'scheduling', leadName: 'Carlos', reason: 'Dolor de muela' },
      'La opción 2'
    );
    expect(res4.newState.status).toBe('confirming');
    expect(res4.reply).toContain('correo electrónico');

    // 5. Confirming (Provide email, complete booking)
    const res5 = await runChatAgent(
      client,
      [],
      { status: 'confirming', leadName: 'Carlos', reason: 'Dolor de muela', selectedSlot: '14:00' },
      'carlos@gmail.com'
    );
    expect(res5.newState.status).toBe('completed');
    expect(res5.action).toBe('create_booking');
    expect(res5.booking).toBeTruthy();
    expect(res5.newState.attendeeEmail).toBe('carlos@gmail.com');
    expect(res5.reply).toContain('Agendamiento Confirmado');
  });
});
