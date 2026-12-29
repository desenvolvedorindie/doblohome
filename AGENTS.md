# AGENTS.md — DoblóHome Studio (`doblo-solar-panel`)

Guia rápido de arquitetura, convenções e comandos para desenvolvimento neste repositório.

## Comandos Principais
- `npm run dev` — Inicia Vite dev server (`localhost:5173`) + middleware `/api/tts` (`viteTtsPlugin.ts`).
- `npm run typecheck` — Verificação de tipos TypeScript (`tsc --noEmit`).
- `npm run test` — Executa a suíte unitária com Vitest (`vitest run`).
- `npm run build` — Compila TypeScript e gera bundle de produção (`tsc && vite build`).
- Backend PHP opcional em `backend/` (testes com `node backend/tests/api.test.mjs`).

## Convenções de Coordenadas e Unidades
- **Cena 3D (Three.js):** 1 unidade = **1 metro (m)**.
  - Eixo **X**: largura do veículo (esquerda/direita).
  - Eixo **Y**: altura (vertical, a partir do piso/chão).
  - Eixo **Z**: comprimento do veículo (frente/traseira).
- **UI, Plano de Corte e Marcenaria:** exibidos em **milímetros (mm)** (ou **cm** em gabaritos CONTRAN). Sempre converta explicitamente na fronteira entre estado 3D (m) e UI/corte (mm).

## Persistência (`src/data/db.ts`)
- Todo armazenamento local do navegador usa **IndexedDB** (`DobloSolarExpanderDB`, store `keyval`) via `dbGet` / `dbSet` / `dbDelete` (substituindo `localStorage`).
- Principais prefixos de chave: `doblo_solar_config`, `doblo_internal_boxes`, `doblo_internal_grid`, `doblo_cutting_*`.
- Sincronização com servidor PHP em `src/utils/` / `backend/` quando configurada.

## Arquitetura de Telas (`src/App.tsx`)
- O estado global de navegação (`viewMode`) e configuração 3D reside em `src/context/SolarContext.tsx` e `src/context/ProjectContext.tsx`.
- As telas principais (`TechnicalDrawingView`, `ElectricalPlanarView`, `ModuleWiringView`, `HydraulicPlanarView`, `ConsumptionView`, `CuttingPlanSidePanel`, `ProjectConfigView`, `WeightsView`, `PurchasesView`, `ExecutionPlanView`, `ToolsWorkspace`, `ExecutionGuideWorkspace`) são carregadas sob demanda via `React.lazy` + `Suspense`.
- Componentes grandes devem ser mantidos modulares (≤ ~300–500 linhas por arquivo), separando geometria, estado/hooks, tipos e subcomponentes em subpastas (ex.: `src/components/module-wiring/`, `src/components/modals/technical-drawing/`, `src/components/weights/`, `src/components/purchases/`, `src/components/planner/`).

## Regras de Organização e Scripts
- Scripts temporários ou utilitários de ajuste/automação devem ser colocados em `tmp/scripts/` (nunca na raiz do projeto).
- Testes unitários ficam em `tests/*.test.ts` (usando Vitest; `backend/` e `dist/` são excluídos).
- Ao adicionar novas telas ou bibliotecas pesadas, mantenha o carregamento preguiçoso em `src/App.tsx` e revise `manualChunks` em `vite.config.ts`.
