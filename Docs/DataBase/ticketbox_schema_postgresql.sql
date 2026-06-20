CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TYPE user_status AS ENUM ('ACTIVE', 'DISABLED');
CREATE TYPE concert_status AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED', 'FINISHED');
CREATE TYPE seat_status AS ENUM ('AVAILABLE', 'RESERVED', 'SOLD', 'BLOCKED');
CREATE TYPE order_status AS ENUM ('PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED');
CREATE TYPE order_item_status AS ENUM ('RESERVED', 'PAID', 'RELEASED', 'CANCELLED', 'REFUNDED');
CREATE TYPE payment_provider AS ENUM ('MOMO', 'VNPAY', 'MANUAL');
CREATE TYPE payment_status AS ENUM ('INITIATED', 'SUCCEEDED', 'FAILED', 'TIMEOUT', 'REFUNDED');
CREATE TYPE ticket_status AS ENUM ('VALID', 'SCANNED', 'CANCELLED', 'REFUNDED');
CREATE TYPE checkin_mode AS ENUM ('ONLINE', 'OFFLINE_SYNC');
CREATE TYPE checkin_result AS ENUM ('ACCEPTED', 'DUPLICATE', 'INVALID', 'CANCELLED');
CREATE TYPE processing_status AS ENUM ('UPLOADED', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE guest_status AS ENUM ('IMPORTED', 'TICKET_ISSUED', 'CHECKED_IN', 'CANCELLED');
CREATE TYPE notification_channel AS ENUM ('EMAIL', 'PUSH', 'SMS', 'ZALO');
CREATE TYPE notification_type AS ENUM ('TICKET_CONFIRMATION', 'REMINDER_24H', 'CONCERT_UPDATED', 'CONCERT_CANCELLED');
CREATE TYPE notification_status AS ENUM ('PENDING', 'SENT', 'FAILED');
CREATE TYPE audit_log_status AS ENUM ('SUCCESS', 'FAILED');

CREATE TABLE roles (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    code text NOT NULL UNIQUE,
    name text NOT NULL,
    description text,
    is_system boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_role_code_uppercase CHECK (code = upper(code))
);

INSERT INTO roles (id, code, name, description, is_system)
VALUES
    ('00000000-0000-0000-0000-000000000001', 'AUDIENCE', 'Audience', 'Khán giả mua vé, xem vé của mình và thanh toán.', true),
    ('00000000-0000-0000-0000-000000000002', 'ORGANIZER', 'Organizer', 'Ban tổ chức tạo concert, cấu hình vé/layout và xem báo cáo.', true),
    ('00000000-0000-0000-0000-000000000003', 'STAFF', 'Staff', 'Nhân sự soát vé tại cổng sự kiện.', true),
    ('00000000-0000-0000-0000-000000000004', 'ADMIN', 'Admin', 'Quản trị viên hệ thống TicketBox.', true)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    email citext NOT NULL UNIQUE,
    password_hash text NOT NULL,
    full_name text NOT NULL,
    phone text,
    google_id text,
    totp_secret text,
    role_id uuid NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001' REFERENCES roles(id),
    status user_status NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    is_revoked boolean NOT NULL DEFAULT false,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE concerts (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    organizer_id uuid NOT NULL REFERENCES users(id),
    title text NOT NULL,
    artist_name text NOT NULL,
    artist_bio text,
    description text,
    venue_name text NOT NULL,
    venue_address text,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz,
    sales_starts_at timestamptz NOT NULL,
    sales_ends_at timestamptz NOT NULL,
    status concert_status NOT NULL DEFAULT 'DRAFT',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_concert_sales_window CHECK (sales_starts_at < sales_ends_at),
    CONSTRAINT ck_concert_time_window CHECK (ends_at IS NULL OR starts_at < ends_at)
);

CREATE TABLE ticket_types (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    concert_id uuid NOT NULL REFERENCES concerts(id) ON DELETE CASCADE,
    code text NOT NULL,
    name text NOT NULL,
    price numeric(12, 2) NOT NULL,
    currency char(3) NOT NULL DEFAULT 'VND',
    total_quantity integer NOT NULL,
    reserved_quantity integer NOT NULL DEFAULT 0,
    sold_quantity integer NOT NULL DEFAULT 0,
    max_per_user integer NOT NULL DEFAULT 2,
    sales_starts_at timestamptz,
    sales_ends_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uq_ticket_type_code_per_concert UNIQUE (concert_id, code),
    CONSTRAINT ck_ticket_type_price CHECK (price >= 0),
    CONSTRAINT ck_ticket_type_quantities CHECK (
        total_quantity >= 0
        AND reserved_quantity >= 0
        AND sold_quantity >= 0
        AND reserved_quantity + sold_quantity <= total_quantity
    ),
    CONSTRAINT ck_ticket_type_max_per_user CHECK (max_per_user > 0)
);

CREATE TABLE seats (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_type_id uuid NOT NULL REFERENCES ticket_types(id) ON DELETE CASCADE,
    seat_code text NOT NULL,
    svg_ref text,
    status seat_status NOT NULL DEFAULT 'AVAILABLE',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uq_seat_code_per_ticket_type UNIQUE (ticket_type_id, seat_code)
);

CREATE TABLE orders (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id uuid NOT NULL REFERENCES users(id),
    concert_id uuid NOT NULL REFERENCES concerts(id),
    status order_status NOT NULL DEFAULT 'PENDING',
    total_amount numeric(12, 2) NOT NULL DEFAULT 0,
    currency char(3) NOT NULL DEFAULT 'VND',
    idempotency_key text NOT NULL,
    expires_at timestamptz NOT NULL,
    paid_at timestamptz,
    cancelled_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uq_order_idempotency_per_user UNIQUE (user_id, idempotency_key),
    CONSTRAINT ck_order_total_amount CHECK (total_amount >= 0)
);

CREATE TABLE order_items (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    ticket_type_id uuid NOT NULL REFERENCES ticket_types(id),
    seat_id uuid NOT NULL REFERENCES seats(id),
    quantity integer NOT NULL,
    unit_price numeric(12, 2) NOT NULL,
    status order_item_status NOT NULL DEFAULT 'RESERVED',
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_order_item_quantity CHECK (quantity > 0),
    CONSTRAINT ck_order_item_unit_price CHECK (unit_price >= 0),
    CONSTRAINT ck_order_item_quantity_is_one CHECK (quantity = 1)
);

CREATE UNIQUE INDEX uq_active_order_item_per_seat
ON order_items(seat_id)
WHERE status IN ('RESERVED', 'PAID');

CREATE TABLE payments (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id uuid NOT NULL REFERENCES orders(id),
    provider payment_provider NOT NULL,
    provider_transaction_id text,
    amount numeric(12, 2) NOT NULL,
    currency char(3) NOT NULL DEFAULT 'VND',
    status payment_status NOT NULL DEFAULT 'INITIATED',
    raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_payment_amount CHECK (amount >= 0)
);

CREATE UNIQUE INDEX uq_payment_provider_transaction
ON payments(provider, provider_transaction_id)
WHERE provider_transaction_id IS NOT NULL;

CREATE TABLE tickets (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id uuid NOT NULL REFERENCES orders(id),
    order_item_id uuid REFERENCES order_items(id),
    user_id uuid NOT NULL REFERENCES users(id),
    concert_id uuid NOT NULL REFERENCES concerts(id),
    ticket_type_id uuid NOT NULL REFERENCES ticket_types(id),
    seat_id uuid NOT NULL REFERENCES seats(id),
    qr_token_hash text NOT NULL UNIQUE,
    status ticket_status NOT NULL DEFAULT 'VALID',
    issued_at timestamptz NOT NULL DEFAULT now(),
    scanned_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_ticket_per_seat
ON tickets(seat_id)
WHERE status IN ('VALID', 'SCANNED');

CREATE TABLE checkin_devices (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_code text NOT NULL UNIQUE,
    staff_id uuid NOT NULL REFERENCES users(id),
    concert_id uuid NOT NULL REFERENCES concerts(id),
    name text,
    last_sync_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE checkin_events (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id uuid REFERENCES tickets(id),
    device_id uuid REFERENCES checkin_devices(id),
    staff_id uuid REFERENCES users(id),
    sync_batch_id uuid,
    qr_token_hash text,
    mode checkin_mode NOT NULL,
    result checkin_result NOT NULL,
    reason text,
    scanned_at timestamptz NOT NULL,
    synced_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_one_accepted_checkin_per_ticket
ON checkin_events(ticket_id)
WHERE result = 'ACCEPTED' AND ticket_id IS NOT NULL;

CREATE TABLE artist_documents (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    concert_id uuid NOT NULL REFERENCES concerts(id) ON DELETE CASCADE,
    uploaded_by uuid NOT NULL REFERENCES users(id),
    file_url text NOT NULL,
    raw_text text,
    status processing_status NOT NULL DEFAULT 'UPLOADED',
    error_message text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE guest_import_batches (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    concert_id uuid NOT NULL REFERENCES concerts(id) ON DELETE CASCADE,
    uploaded_by uuid NOT NULL REFERENCES users(id),
    file_name text NOT NULL,
    status processing_status NOT NULL DEFAULT 'UPLOADED',
    total_rows integer NOT NULL DEFAULT 0,
    success_rows integer NOT NULL DEFAULT 0,
    failed_rows integer NOT NULL DEFAULT 0,
    error_log_url text,
    created_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    CONSTRAINT ck_import_counts CHECK (
        total_rows >= 0
        AND success_rows >= 0
        AND failed_rows >= 0
        AND success_rows + failed_rows <= total_rows
    )
);

CREATE TABLE vip_guests (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    concert_id uuid NOT NULL REFERENCES concerts(id) ON DELETE CASCADE,
    import_batch_id uuid REFERENCES guest_import_batches(id),
    email citext NOT NULL,
    phone text NOT NULL,
    full_name text NOT NULL,
    guest_code text NOT NULL,
    status guest_status NOT NULL DEFAULT 'IMPORTED',
    ticket_id uuid REFERENCES tickets(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uq_guest_code_per_concert UNIQUE (concert_id, guest_code),
    CONSTRAINT uq_guest_email_per_concert UNIQUE (concert_id, email)
);

CREATE TABLE notifications (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id uuid REFERENCES users(id),
    concert_id uuid REFERENCES concerts(id),
    order_id uuid REFERENCES orders(id),
    channel notification_channel NOT NULL,
    type notification_type NOT NULL,
    recipient text NOT NULL,
    subject text,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    status notification_status NOT NULL DEFAULT 'PENDING',
    scheduled_at timestamptz NOT NULL DEFAULT now(),
    sent_at timestamptz,
    failed_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL, 
    action_code VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    payload JSONB NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_concerts_status_starts_at ON concerts(status, starts_at);
CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_ticket_types_concert_id ON ticket_types(concert_id);
CREATE INDEX idx_seats_ticket_type_status ON seats(ticket_type_id, status);
CREATE INDEX idx_orders_user_status_created ON orders(user_id, status, created_at);
CREATE INDEX idx_orders_status_expires_at ON orders(status, expires_at);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_payments_order_id ON payments(order_id);
CREATE INDEX idx_tickets_qr_token_hash ON tickets(qr_token_hash);
CREATE INDEX idx_tickets_user_concert ON tickets(user_id, concert_id);
CREATE INDEX idx_tickets_concert_status ON tickets(concert_id, status);
CREATE INDEX idx_checkin_events_ticket_id ON checkin_events(ticket_id);
CREATE INDEX idx_checkin_events_device_scanned ON checkin_events(device_id, scanned_at);
CREATE INDEX idx_vip_guests_concert_status ON vip_guests(concert_id, status);
CREATE INDEX idx_notifications_status_scheduled ON notifications(status, scheduled_at);
CREATE INDEX idx_audit_logs_user_action ON audit_logs(user_id, action_code);
CREATE INDEX idx_audit_logs_created_at_desc ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_brute_force_check ON audit_logs(ip_address, created_at) 
WHERE status = 'FAILED' AND action_code = 'USER_LOGIN_FAILED';
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);