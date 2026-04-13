-- Migración 002: Agregar payment_status a orders
-- Necesario para Fase E: Pagos de Pedidos con verificación segura via Webhook

CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded');

ALTER TABLE orders
  ADD COLUMN payment_status payment_status NOT NULL DEFAULT 'pending';

-- Índice para consultas por estado de pago por cocina
CREATE INDEX orders_payment_status_idx ON orders (kitchen_id, payment_status);

-- Comentario de seguridad: payment_status SOLO debe actualizarse via webhooks firmados
-- desde /api/webhooks/stripe. NUNCA desde el cliente.
COMMENT ON COLUMN orders.payment_status IS
  'Estado de pago. Solo actualizable via webhook firmado de Stripe. Nunca desde el cliente.';
