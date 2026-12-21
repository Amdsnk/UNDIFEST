// Endpoint untuk cek IP outbound server
// Tambahkan ke routes.ts untuk cek IP yang dilihat oleh DOKU

import { isIP } from 'node:net';

export async function getServerOutboundIP(): Promise<string> {
  try {
    const response = await fetch('https://api.ipify.org?format=json', {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`IP lookup failed with HTTP ${response.status}`);
    const data = await response.json() as { ip?: unknown };
    if (typeof data.ip !== 'string' || !isIP(data.ip)) {
      throw new Error('IP lookup returned an invalid address');
    }
    return data.ip;
  } catch (error) {
    console.error('Error getting outbound IP:', error);
    throw error;
  }
}

