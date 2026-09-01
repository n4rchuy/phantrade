-- CreateEnum
CREATE TYPE "OrderType" AS ENUM ('buy_limit', 'buy_stop', 'sell_limit', 'sell_stop');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'open', 'closed', 'expired', 'cancelled');

-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "LogLevel" AS ENUM ('info', 'warn', 'error');

-- CreateTable
CREATE TABLE "signals" (
    "id" TEXT NOT NULL,
    "telegram_message_id" TEXT NOT NULL,
    "raw_message" TEXT NOT NULL,
    "direction" "Direction" NOT NULL,
    "entry_prices" DOUBLE PRECISION[],
    "sl" DOUBLE PRECISION NOT NULL,
    "tp1_pips" DOUBLE PRECISION NOT NULL,
    "tp2_pips" DOUBLE PRECISION NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "edited_at" TIMESTAMP(3),

    CONSTRAINT "signals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "signal_id" TEXT NOT NULL,
    "mt5_ticket" TEXT,
    "order_type" "OrderType" NOT NULL,
    "entry_price" DOUBLE PRECISION NOT NULL,
    "sl_price" DOUBLE PRECISION NOT NULL,
    "tp_price" DOUBLE PRECISION NOT NULL,
    "lot" DOUBLE PRECISION NOT NULL DEFAULT 0.01,
    "status" "OrderStatus" NOT NULL DEFAULT 'pending',
    "open_at" TIMESTAMP(3),
    "close_at" TIMESTAMP(3),
    "profit_loss" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_entries" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "spread" DOUBLE PRECISION NOT NULL,
    "ma50_m1" DOUBLE PRECISION NOT NULL,
    "ma50_m5" DOUBLE PRECISION NOT NULL,
    "ma50_m30" DOUBLE PRECISION NOT NULL,
    "ma50_h4" DOUBLE PRECISION NOT NULL,
    "ma200_m1" DOUBLE PRECISION NOT NULL,
    "ma200_m5" DOUBLE PRECISION NOT NULL,
    "ma200_m30" DOUBLE PRECISION NOT NULL,
    "ma200_h4" DOUBLE PRECISION NOT NULL,
    "volume_m1" DOUBLE PRECISION NOT NULL,
    "volume_m5" DOUBLE PRECISION NOT NULL,
    "volume_m30" DOUBLE PRECISION NOT NULL,
    "volume_h4" DOUBLE PRECISION NOT NULL,
    "stoch_main_m1" DOUBLE PRECISION NOT NULL,
    "stoch_main_m5" DOUBLE PRECISION NOT NULL,
    "stoch_main_m30" DOUBLE PRECISION NOT NULL,
    "stoch_main_h4" DOUBLE PRECISION NOT NULL,
    "stoch_signal_m1" DOUBLE PRECISION NOT NULL,
    "stoch_signal_m5" DOUBLE PRECISION NOT NULL,
    "stoch_signal_m30" DOUBLE PRECISION NOT NULL,
    "stoch_signal_h4" DOUBLE PRECISION NOT NULL,
    "high_5c_m1" DOUBLE PRECISION NOT NULL,
    "high_5c_m5" DOUBLE PRECISION NOT NULL,
    "high_5c_m30" DOUBLE PRECISION NOT NULL,
    "high_5c_h4" DOUBLE PRECISION NOT NULL,
    "low_5c_m1" DOUBLE PRECISION NOT NULL,
    "low_5c_m5" DOUBLE PRECISION NOT NULL,
    "low_5c_m30" DOUBLE PRECISION NOT NULL,
    "low_5c_h4" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_logs" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "level" "LogLevel" NOT NULL,
    "message" TEXT NOT NULL,

    CONSTRAINT "system_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "signals_telegram_message_id_key" ON "signals"("telegram_message_id");

-- CreateIndex
CREATE INDEX "orders_signal_id_idx" ON "orders"("signal_id");

-- CreateIndex
CREATE INDEX "orders_mt5_ticket_idx" ON "orders"("mt5_ticket");

-- CreateIndex
CREATE UNIQUE INDEX "journal_entries_order_id_key" ON "journal_entries"("order_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_signal_id_fkey" FOREIGN KEY ("signal_id") REFERENCES "signals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
