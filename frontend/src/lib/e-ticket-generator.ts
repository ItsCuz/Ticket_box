import { TicketData } from '@/components/profile/TicketCard';

/**
 * Word wrap helper for HTML5 Canvas
 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2,
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  let linesDrawn = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;

    if (testWidth > maxWidth && n > 0) {
      linesDrawn++;
      if (linesDrawn === maxLines) {
        // Truncate with ellipsis
        ctx.fillText(line.trim() + '...', x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
  return currentY + lineHeight;
}

/**
 * Draws a rounded rectangle path
 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Generates and downloads a VIP Pass E-Ticket PNG image
 */
export async function downloadETicketPng(
  ticket: TicketData,
  qrCanvasElement?: HTMLCanvasElement | null,
): Promise<void> {
  const width = 800;
  const height = 1240;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Base Background
  ctx.fillStyle = '#0F0C20';
  ctx.fillRect(0, 0, width, height);

  // Outer pass card container
  const margin = 40;
  const cardX = margin;
  const cardY = margin;
  const cardW = width - margin * 2;
  const cardH = height - margin * 2;

  // Card Background
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = '#181432';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2E2759';
  ctx.stroke();

  // Top Accent Gradient Banner
  const gradHeader = ctx.createLinearGradient(
    cardX,
    cardY,
    cardX + cardW,
    cardY,
  );
  gradHeader.addColorStop(0, '#7C3AED');
  gradHeader.addColorStop(1, '#DB2777');

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, 140, 32);
  ctx.clip();
  ctx.fillStyle = gradHeader;
  ctx.fillRect(cardX, cardY, cardW, 140);
  ctx.restore();

  // Header Text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TICKETBOX E-TICKET', width / 2, cardY + 68);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('OFFICIAL CHECK-IN PASS', width / 2, cardY + 104);

  // Event Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  wrapText(ctx, ticket.eventName, width / 2, cardY + 210, cardW - 80, 48, 2);

  // QR Code White Card Container
  const qrCardW = 380;
  const qrCardH = 380;
  const qrCardX = (width - qrCardW) / 2;
  const qrCardY = cardY + 310;

  drawRoundedRect(ctx, qrCardX, qrCardY, qrCardW, qrCardH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7C3AED';
  ctx.stroke();

  // Draw QR Code Bitmap
  if (qrCanvasElement) {
    const padding = 30;
    ctx.drawImage(
      qrCanvasElement,
      qrCardX + padding,
      qrCardY + padding,
      qrCardW - padding * 2,
      qrCardH - padding * 2,
    );
  }

  // QR Instruction Subtitle
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'QUÉT MÃ TẠI CỔNG SOÁT VÉ ĐỂ CHECK-IN',
    width / 2,
    qrCardY + qrCardH + 45,
  );

  // Dashed Cutout Divider
  const divY = qrCardY + qrCardH + 95;
  ctx.beginPath();
  ctx.setLineDash([12, 10]);
  ctx.moveTo(cardX + 40, divY);
  ctx.lineTo(cardX + cardW - 40, divY);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3A3368';
  ctx.stroke();
  ctx.setLineDash([]);

  // Cutout Notches on Left and Right of Card
  ctx.fillStyle = '#0F0C20';
  ctx.beginPath();
  ctx.arc(cardX, divY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, divY, 24, 0, Math.PI * 2);
  ctx.fill();

  // Event Info Grid
  const infoY = divY + 60;
  ctx.textAlign = 'left';

  // Time & Date
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('THỜI GIAN SỰ KIỆN', cardX + 50, infoY);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${ticket.time} • ${ticket.date}`, cardX + 50, infoY + 32);

  // Venue
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('ĐỊA ĐIỂM', cardX + 50, infoY + 95);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px sans-serif';
  wrapText(ctx, ticket.venue, cardX + 50, infoY + 127, cardW - 100, 30, 2);

  // Seat Badge Box
  const seatBoxY = infoY + 195;
  const seatBoxH = 76;
  drawRoundedRect(ctx, cardX + 50, seatBoxY, cardW - 100, seatBoxH, 16);
  ctx.fillStyle = 'rgba(124, 58, 237, 0.25)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7C3AED';
  ctx.stroke();

  ctx.fillStyle = '#E9D5FF';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`VỊ TRÍ GHẾ: ${ticket.seat}`, width / 2, seatBoxY + 46);

  // Footer Note
  ctx.fillStyle = '#71717A';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Vé điện tử hợp lệ • Phát hành bởi hệ thống TicketBox',
    width / 2,
    cardY + cardH - 30,
  );

  // Trigger Download
  const link = document.createElement('a');
  link.download = `TicketBox_ETicket_${ticket.id.slice(0, 8)}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
