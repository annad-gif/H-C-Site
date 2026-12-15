/* /api/geo – нужно ли спрашивать согласие на cookies аналитики (hc-analytics.js).
   Страну определяет Vercel по IP (заголовок x-vercel-ip-country); IP и страну не сохраняем.
   consent: true – ЕС, ЕЭЗ, Великобритания, Швейцария: GA4 и Метрика грузятся только после «Принять».
   Без заголовка (локальный запуск, сбой) – тоже true: при сомнении спрашиваем. */
"use strict";

const ASK = new Set([
  // ЕС
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU",
  "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  // ЕЭЗ, Великобритания, Швейцария
  "IS", "LI", "NO", "GB", "CH",
]);

module.exports = function handler(req, res) {
  const country = String(req.headers["x-vercel-ip-country"] || "").toUpperCase();
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store");
  res.end(JSON.stringify({ consent: !country || ASK.has(country) }));
};
