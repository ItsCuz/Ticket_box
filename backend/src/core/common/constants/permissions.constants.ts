// Common permission constants matching Docs/blueprint/specs/auth.md and Docs/blueprint/supporting/access-control-design.md

export const PERMISSIONS = {
  // Guest / Public
  EVENT_VIEW: 'event:view',
  EVENT_DETAIL_VIEW: 'event:detail:view',
  CATEGORY_VIEW: 'category:view',
  ORGANIZER_VIEW: 'organizer:view',
  AUTH_REGISTER: 'auth:register',
  AUTH_LOGIN: 'auth:login',
  TICKET_PRICE_VIEW: 'ticket:price:view',

  // Customer (Audience)
  TICKET_RESERVE: 'ticket:reserve',
  TICKET_BUY: 'ticket:buy',
  TICKET_VIEW_OWN: 'ticket:view_own',
  TICKET_CANCEL_OWN: 'ticket:cancel_own',
  PAYMENT_CREATE: 'payment:create',
  REVIEW_CREATE: 'review:create',

  // Organizer
  EVENT_CREATE: 'event:create',
  EVENT_CONFIG_LAYOUT: 'event:config_layout',
  EVENT_UPDATE_OWN: 'event:update_own',
  DOCUMENT_UPLOAD: 'document:upload',
  EVENT_DELETE_OWN: 'event:delete_own',
  TICKET_VIEW_SALES_OWN: 'ticket:view_sales_own',
  ATTENDEE_VIEW_OWN: 'attendee:view_own',
  CHECKIN_MANAGE: 'checkin:manage',

  // Staff
  ATTENDEE_SCAN_TICKET: 'attendee:scan_ticket',
  ATTENDEE_CHECKIN: 'attendee:checkin',
  STAFF_SYNC_DATA: 'staff:sync_data',

  // Admin
  USER_MANAGE: 'user:manage',
  EVENT_MANAGE_ALL: 'event:manage_all',
  CATEGORY_MANAGE: 'category:manage',
  REPORT_VIEW: 'report:view',
  ORGANIZER_APPROVE: 'organizer:approve',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
