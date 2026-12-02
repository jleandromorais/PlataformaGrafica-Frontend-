import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROTA_INICIAL } from "./rotas";
import { Layout } from "../components/layout/Layout";
import { RequireAuth, SomenteVisitante } from "../auth/RequireAuth";
import LoginPage from "../pages/Auth/Login";
import CadastroPage from "../pages/Auth/Cadastro";
import DashboardPage from "../pages/Dashboard";
import PMPVPage from "../pages/PMPV";
import CGFPage from "../pages/CGF";
import AuditoriaPage from "../pages/Auditoria";
import ConciliacaoPage from "../pages/Conciliacao";
import RETPage from "../pages/RET";
import PRPage from "../pages/PR";
import PVPage from "../pages/PV";
import RPVPage from "../pages/RPV";
import SCGPage from "../pages/SCG";
import SRPage from "../pages/SR";
import ExcelFinalPage from "../pages/ExcelFinal";
import ProjetosPage from "../pages/Projetos";
import CicloPage from "../pages/Ciclo";
import ComoFuncionaPage from "../pages/ComoFunciona";

export const router = createBrowserRouter([
  {
    element: <SomenteVisitante />,
    children: [
      { path: "login",    element: <LoginPage /> },
      { path: "cadastro", element: <CadastroPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true,        element: <Navigate to={ROTA_INICIAL} replace /> },
      { path: "visao-geral", element: <DashboardPage /> },
      { path: "como-funciona", element: <ComoFuncionaPage /> },
      { path: "pmpv",       element: <PMPVPage /> },
      { path: "cgf",        element: <CGFPage /> },
      { path: "auditoria",  element: <AuditoriaPage /> },
      { path: "conciliacao",element: <ConciliacaoPage /> },
      { path: "ret",        element: <RETPage /> },
      { path: "pr",         element: <PRPage /> },
      { path: "pv",         element: <PVPage /> },
      { path: "rpv",        element: <RPVPage /> },
      { path: "scg",        element: <SCGPage /> },
      { path: "sr",         element: <SRPage /> },
      { path: "excel-final", element: <ExcelFinalPage /> },
      { path: "projetos",   element: <ProjetosPage /> },
      { path: "ciclo",      element: <CicloPage /> },
    ],
  },
    ],
  },
]);
