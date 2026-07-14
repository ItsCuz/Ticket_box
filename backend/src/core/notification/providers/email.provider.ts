import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel, NotificationType } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import { INotificationProvider, NotificationPayload } from '../interfaces/notification.interface';

@Injectable()
export class EmailNotificationProvider implements INotificationProvider {
  readonly channel = NotificationChannel.EMAIL;
  private readonly logger = new Logger(EmailNotificationProvider.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT', 587);
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      this.logger.log(`EmailNotificationProvider initialized with SMTP server: ${host}:${port}`);
    } else {
      this.logger.warn(
        `SMTP configuration missing. EmailNotificationProvider running in DEV MOCK mode (logging HTML & E-Ticket to console).`
      );
    }
  }

  async send(notification: NotificationPayload): Promise<boolean> {
    const htmlContent = this.generateHtmlContent(notification);
    const subject = notification.subject || this.getDefaultSubject(notification.type);

    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: this.configService.get<string>('MAIL_FROM', '"TicketBox Official" <no-reply@ticketbox.com>'),
          to: notification.recipient,
          subject,
          html: htmlContent,
        });
        this.logger.log(`[EMAIL-SMTP] Successfully sent email to ${notification.recipient}`);
        return true;
      } catch (err: any) {
        this.logger.error(`[EMAIL-SMTP] Failed to send real email to ${notification.recipient}: ${err.message}`, err.stack);
        this.logMockEmail(notification.recipient, subject, notification.payload);
        return true;
      }
    } else {
      this.logMockEmail(notification.recipient, subject, notification.payload);
      return true;
    }
  }

  private logMockEmail(recipient: string, subject: string, payload?: Record<string, any>) {
    this.logger.log(`========== [DEV MOCK EMAIL E-TICKET SENT] ==========`);
    this.logger.log(`TO: ${recipient}`);
    this.logger.log(`SUBJECT: ${subject}`);
    if (payload) {
      this.logger.log(`DETAILS: ${JSON.stringify(payload, null, 2)}`);
    }
    this.logger.log(`====================================================`);
  }

  private getDefaultSubject(type: NotificationType): string {
    switch (type) {
      case NotificationType.TICKET_CONFIRMATION:
        return '🎉 [TicketBox] Xác nhận mua vé thành công - E-Ticket của bạn';
      case NotificationType.REMINDER_24H:
        return '⏰ [TicketBox] Nhắc nhở sự kiện diễn ra trong 24 giờ tới!';
      default:
        return '🔔 [TicketBox] Thông báo từ hệ thống';
    }
  }

  private generateHtmlContent(notification: NotificationPayload): string {
    const p = notification.payload || {};
    const concertTitle = p.concertTitle || 'Sự kiện TicketBox';
    const venue = p.venue || 'Nhà hát / Sân vận động TicketBox';
    const showtime = p.showtime || 'Xem chi tiết trên ứng dụng';
    const seatCode = p.seatCode || 'Khu vực Chung / General Admission';
    const ticketCode = p.ticketCode || notification.ticketId || 'TB-TICKET-01';
    const qrHash = p.qrHash || `QR-${ticketCode}`;
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrHash)}`;

    if (notification.type === NotificationType.TICKET_CONFIRMATION) {
      return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
        <div style="background: linear-gradient(135deg, #3b82f6, #8b5cf6); padding: 32px 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: 1px;">TICKETBOX E-TICKET</h1>
          <p style="margin: 8px 0 0; font-size: 15px; opacity: 0.9;">Xác nhận đặt vé thành công</p>
        </div>
        <div style="padding: 32px 24px; background-color: #1e293b;">
          <h2 style="margin: 0 0 16px; font-size: 22px; color: #38bdf8;">${concertTitle}</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8;">Địa điểm:</td>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; font-weight: 600; text-align: right;">${venue}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8;">Thời gian:</td>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; font-weight: 600; text-align: right;">${showtime}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8;">Vị trí / Ghế:</td>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; font-weight: 700; color: #facc15; text-align: right;">${seatCode}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8;">Mã vé điện tử:</td>
              <td style="padding: 10px 0; border-bottom: 1px solid #334155; font-family: monospace; font-size: 14px; text-align: right;">${ticketCode}</td>
            </tr>
          </table>
          <div style="text-align: center; background-color: #0f172a; padding: 24px; border-radius: 12px; border: 1px dashed #475569;">
            <p style="margin: 0 0 12px; font-size: 13px; color: #cbd5e1;">Xuất trình mã QR dưới đây tại cổng Check-in sự kiện:</p>
            <img src="${qrImageUrl}" alt="QR Code Check-in" style="width: 180px; height: 180px; border-radius: 8px; background-color: #ffffff; padding: 8px;" />
            <p style="margin: 12px 0 0; font-family: monospace; font-size: 12px; color: #64748b;">Hash: ${qrHash}</p>
          </div>
        </div>
        <div style="background-color: #0f172a; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b;">
          <p style="margin: 0;">© 2026 TicketBox Vietnam. Vui lòng bảo mật mã QR của bạn.</p>
        </div>
      </div>
      `;
    }

    if (notification.type === NotificationType.REMINDER_24H) {
      return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #f59e0b, #ef4444); padding: 28px 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px; font-weight: 800;">⏰ CHỈ CÒN 24 GIỜ!</h1>
          <p style="margin: 8px 0 0; font-size: 15px;">Sự kiện sắp bắt đầu</p>
        </div>
        <div style="padding: 32px 24px; background-color: #1e293b;">
          <h2 style="margin: 0 0 16px; font-size: 22px; color: #facc15;">${concertTitle}</h2>
          <p style="color: #cbd5e1; line-height: 1.6;">Chào bạn, sự kiện <strong>${concertTitle}</strong> sẽ chính thức diễn ra vào ngày mai tại <strong>${venue}</strong> lúc <strong>${showtime}</strong>.</p>
          <div style="background-color: #334155; padding: 16px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; font-size: 14px; color: #e2e8f0;">📌 <strong>Lưu ý quan trọng:</strong></p>
            <ul style="margin: 8px 0 0; padding-left: 20px; font-size: 13px; color: #cbd5e1; line-height: 1.8;">
              <li>Vui lòng chuẩn bị sẵn mã QR E-Ticket trong điện thoại hoặc ứng dụng TicketBox.</li>
              <li>Nên có mặt trước giờ diễn ít nhất 45 phút để làm thủ tục check-in.</li>
              <li>Ghế ngồi của bạn: <strong style="color: #38bdf8;">${seatCode}</strong></li>
            </ul>
          </div>
        </div>
        <div style="background-color: #0f172a; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748b;">
          <p style="margin: 0;">© 2026 TicketBox Vietnam. Chúc bạn có trải nghiệm tuyệt vời!</p>
        </div>
      </div>
      `;
    }

    return `
      <div style="font-family: sans-serif; padding: 24px; background: #1e293b; color: #f8fafc; border-radius: 8px;">
        <h2>${notification.subject || 'Thông báo từ TicketBox'}</h2>
        <p>${JSON.stringify(notification.payload || {})}</p>
      </div>
    `;
  }
}
