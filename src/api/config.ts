import { api } from "./client";

// ─── CONFIG ──────────────────────────────────────────────────────────────────
export const getTrimestresCivis = () =>
  api
    .get<{ label: string; meses: string[] }[]>("/config/trimestres-civis")
    .then((r) => r.data);

export const getTrimestresFiscais = () =>
  api
    .get<{ label: string; meses: string[] }[]>("/config/trimestres-fiscais")
    .then((r) => r.data);
