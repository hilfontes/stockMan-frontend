import 'server-only';
import QRCode from 'qrcode';

/** Código QR (data URL) do URI otpauth:// — gerado no servidor, o segredo não passa por serviços externos. */
export function qrFor(otpauthUrl: string): Promise<string> {
  return QRCode.toDataURL(otpauthUrl, { margin: 1, width: 220, errorCorrectionLevel: 'M' });
}
