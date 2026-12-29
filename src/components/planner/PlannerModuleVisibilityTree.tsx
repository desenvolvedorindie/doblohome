import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { useSolar } from '../../context/SolarContext';

const HIDDEN_BOXES_KEY = 'doblo_hidden_boxes_v1';
const HIDDEN_PARTS_KEY = 'doblo_hidden_parts_v1';

function loadSetFromStorage(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr.filter((v): v is string => typeof v === 'string'));
    }
  } catch { }
  return new Set();
}

export const PlannerModuleVisibilityTree: React.FC = () => {
  const { sceneManager, internalBoxes, selectedBoxId, setSelectedBoxId } = useSolar();
  const [isTreeOpen, setIsTreeOpen] = useState(false);
  const [expandedBoxes, setExpandedBoxes] = useState<Record<string, boolean>>({});
  const [expandedUppers, setExpandedUppers] = useState<Record<string, boolean>>({});
  const [hiddenBoxIds, setHiddenBoxIds] = useState<Set<string>>(() => loadSetFromStorage(HIDDEN_BOXES_KEY));
  const [hiddenPartKeys, setHiddenPartKeys] = useState<Set<string>>(() => loadSetFromStorage(HIDDEN_PARTS_KEY));

  useEffect(() => {
    const builder = sceneManager?.internalBoxesBuilder;
    if (!builder) return;
    builder.setVisibilityFilters(hiddenBoxIds, hiddenPartKeys);
  }, [sceneManager, hiddenBoxIds, hiddenPartKeys, internalBoxes]);

  const persistBoxes = (next: Set<string>) => {
    setHiddenBoxIds(next);
    try {
      localStorage.setItem(HIDDEN_BOXES_KEY, JSON.stringify(Array.from(next)));
    } catch { }
  };

  const persistParts = (next: Set<string>) => {
    setHiddenPartKeys(next);
    try {
      localStorage.setItem(HIDDEN_PARTS_KEY, JSON.stringify(Array.from(next)));
    } catch { }
  };

  const treeByBoxId = useMemo(() => {
    const map = new Map<
      string,
      { mainParts: string[]; upperCabinets: Array<{ key: string; label: string; parts: string[] }> }
    >();
    const builder = sceneManager?.internalBoxesBuilder;
    if (!builder) return map;
    for (const box of internalBoxes) {
      map.set(box.id, builder.getModuleTreeItems(box.id));
    }
    return map;
  }, [sceneManager, internalBoxes, isTreeOpen, expandedBoxes, expandedUppers]);

  if (internalBoxes.length === 0) return null;

  const hiddenCount = hiddenBoxIds.size + hiddenPartKeys.size;

  const toggleBoxVisibility = (boxId: string) => {
    const next = new Set(hiddenBoxIds);
    if (next.has(boxId)) next.delete(boxId);
    else next.add(boxId);
    persistBoxes(next);
  };

  const toggleKeyVisibility = (key: string) => {
    const next = new Set(hiddenPartKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    persistParts(next);
  };

  const toggleAllPartsOfBox = (
    boxId: string,
    tree: { mainParts: string[]; upperCabinets: Array<{ key: string; parts: string[] }> },
    hide: boolean
  ) => {
    const next = new Set(hiddenPartKeys);
    for (const label of tree.mainParts) {
      const key = `${boxId}::${label}`;
      if (hide) next.add(key);
      else next.delete(key);
    }
    for (const uc of tree.upperCabinets) {
      if (hide) next.add(uc.key);
      else next.delete(uc.key);
      for (const label of uc.parts) {
        const key = `${boxId}::${label}`;
        if (hide) next.add(key);
        else next.delete(key);
      }
    }
    persistParts(next);
  };

  const showAll = () => {
    persistBoxes(new Set());
    persistParts(new Set());
  };

  return (
    <div
      style={{
        background: 'rgba(15, 23, 42, 0.72)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        borderRadius: '10px',
        overflow: 'hidden',
      }}
    >
      <div
        onClick={() => setIsTreeOpen((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          cursor: 'pointer',
          background: 'rgba(15, 23, 42, 0.9)',
          borderBottom: isTreeOpen ? '1px solid rgba(148, 163, 184, 0.16)' : 'none',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {isTreeOpen ? <ChevronDown size={14} color="#38bdf8" /> : <ChevronRight size={14} color="#38bdf8" />}
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#e2e8f0', letterSpacing: '0.3px' }}>
            👁️ Visibilidade em Árvore ({internalBoxes.length})
          </span>
          {hiddenCount > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontWeight: 800,
                color: '#fbbf24',
                background: 'rgba(245, 158, 11, 0.18)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '999px',
                padding: '1px 6px',
              }}
            >
              {hiddenCount} oculto{hiddenCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
        {hiddenCount > 0 && (
          <button
            type="button"
            className="btn-compact"
            onClick={(e) => {
              e.stopPropagation();
              showAll();
            }}
            style={{ fontSize: '9.5px', padding: '2px 7px', color: '#38bdf8' }}
            title="Exibir todos os módulos e peças ocultos"
          >
            Mostrar Tudo
          </button>
        )}
      </div>

      {isTreeOpen && (
        <div
          style={{
            maxHeight: '300px',
            overflowY: 'auto',
            padding: '6px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {internalBoxes.map((box) => {
            const isBoxHidden = hiddenBoxIds.has(box.id);
            const isExpanded = Boolean(expandedBoxes[box.id]);
            const tree = treeByBoxId.get(box.id) ?? { mainParts: [], upperCabinets: [] };
            const totalItems =
              tree.mainParts.length + tree.upperCabinets.reduce((acc, u) => acc + u.parts.length, 0);
            const isSelected = selectedBoxId === box.id;

            return (
              <div
                key={box.id}
                style={{
                  borderRadius: '7px',
                  border: isSelected ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid rgba(148, 163, 184, 0.14)',
                  background: isSelected ? 'rgba(56, 189, 248, 0.08)' : 'rgba(2, 6, 23, 0.38)',
                }}
              >
                {/* Nível 1: Módulo */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 7px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedBoxes((prev) => ({ ...prev, [box.id]: !prev[box.id] }))}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      color: '#94a3b8',
                    }}
                    title={isExpanded ? 'Recolher itens do módulo' : 'Expandir itens do módulo'}
                  >
                    {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedBoxId(box.id)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: isBoxHidden ? '#64748b' : '#f8fafc',
                      textDecoration: isBoxHidden ? 'line-through' : 'none',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={`Selecionar ${box.name}`}
                  >
                    {box.name}
                  </button>

                  <span style={{ fontSize: '9.5px', color: '#64748b' }}>{totalItems}</span>

                  <button
                    type="button"
                    onClick={() => toggleBoxVisibility(box.id)}
                    style={{
                      background: isBoxHidden ? 'rgba(239, 68, 68, 0.16)' : 'rgba(16, 185, 129, 0.15)',
                      border: isBoxHidden ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
                      borderRadius: '5px',
                      padding: '2px 5px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      color: isBoxHidden ? '#f87171' : '#34d399',
                    }}
                    title={isBoxHidden ? 'Exibir módulo inteiro' : 'Ocultar módulo inteiro'}
                  >
                    {isBoxHidden ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                </div>

                {/* Nível 2: Subpasta(s) de Armário Aéreo + Itens Individuais do Módulo */}
                {isExpanded && (
                  <div
                    style={{
                      borderTop: '1px solid rgba(148, 163, 184, 0.12)',
                      padding: '4px 6px 6px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                    }}
                  >
                    {totalItems > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px', marginBottom: '2px' }}>
                        <button
                          type="button"
                          className="btn-compact"
                          onClick={() => toggleAllPartsOfBox(box.id, tree, false)}
                          style={{ fontSize: '9px', padding: '1px 5px' }}
                        >
                          Exibir todos
                        </button>
                        <button
                          type="button"
                          className="btn-compact"
                          onClick={() => toggleAllPartsOfBox(box.id, tree, true)}
                          style={{ fontSize: '9px', padding: '1px 5px' }}
                        >
                          Ocultar todos
                        </button>
                      </div>
                    )}

                    {/* Subpastas de Armário Aéreo */}
                    {tree.upperCabinets.map((uc) => {
                      const isUpperHidden = hiddenPartKeys.has(uc.key);
                      const isUpperExpanded = Boolean(expandedUppers[uc.key]);
                      return (
                        <div
                          key={uc.key}
                          style={{
                            borderRadius: '5px',
                            border: '1px solid rgba(56, 189, 248, 0.22)',
                            background: 'rgba(15, 23, 42, 0.65)',
                            opacity: isBoxHidden ? 0.5 : 1,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '4px 6px',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedUppers((prev) => ({ ...prev, [uc.key]: !prev[uc.key] }))
                              }
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                color: '#38bdf8',
                              }}
                            >
                              {isUpperExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                            </button>
                            <span
                              style={{
                                flex: 1,
                                minWidth: 0,
                                fontSize: '10.5px',
                                fontWeight: 700,
                                color: isUpperHidden ? '#64748b' : '#bae6fd',
                                textDecoration: isUpperHidden ? 'line-through' : 'none',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              🗄️ {uc.label}
                            </span>
                            <span style={{ fontSize: '9px', color: '#64748b' }}>{uc.parts.length}</span>
                            <button
                              type="button"
                              onClick={() => toggleKeyVisibility(uc.key)}
                              style={{
                                background: isUpperHidden ? 'rgba(239, 68, 68, 0.16)' : 'rgba(16, 185, 129, 0.15)',
                                border: isUpperHidden ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
                                borderRadius: '4px',
                                padding: '1px 4px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                color: isUpperHidden ? '#f87171' : '#34d399',
                              }}
                              title={isUpperHidden ? 'Exibir armário aéreo' : 'Ocultar armário aéreo'}
                            >
                              {isUpperHidden ? <EyeOff size={11} /> : <Eye size={11} />}
                            </button>
                          </div>

                          {isUpperExpanded && uc.parts.length > 0 && (
                            <div
                              style={{
                                borderTop: '1px solid rgba(148, 163, 184, 0.1)',
                                padding: '3px 6px 5px 18px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px',
                              }}
                            >
                              {uc.parts.map((label) => {
                                const partKey = `${box.id}::${label}`;
                                const isPartHidden = hiddenPartKeys.has(partKey);
                                return (
                                  <div
                                    key={label}
                                    onClick={() => toggleKeyVisibility(partKey)}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: '6px',
                                      padding: '2px 5px',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      background: isPartHidden ? 'rgba(239, 68, 68, 0.06)' : 'rgba(2, 6, 23, 0.45)',
                                      opacity: isUpperHidden ? 0.5 : 1,
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: '9.5px',
                                        color: isPartHidden ? '#64748b' : '#cbd5e1',
                                        textDecoration: isPartHidden ? 'line-through' : 'none',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                      title={label}
                                    >
                                      {label}
                                    </span>
                                    {isPartHidden ? (
                                      <EyeOff size={10} color="#f87171" style={{ flexShrink: 0 }} />
                                    ) : (
                                      <Eye size={10} color="#34d399" style={{ flexShrink: 0 }} />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Peças principais do módulo */}
                    {totalItems === 0 ? (
                      <div style={{ fontSize: '10px', color: '#64748b', padding: '2px 0' }}>
                        Nenhuma peça listada no 3D.
                      </div>
                    ) : (
                      tree.mainParts.map((label) => {
                        const partKey = `${box.id}::${label}`;
                        const isPartHidden = hiddenPartKeys.has(partKey);
                        return (
                          <div
                            key={label}
                            onClick={() => toggleKeyVisibility(partKey)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '6px',
                              padding: '3px 6px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              background: isPartHidden ? 'rgba(239, 68, 68, 0.06)' : 'rgba(15, 23, 42, 0.55)',
                              opacity: isBoxHidden ? 0.5 : 1,
                            }}
                          >
                            <span
                              style={{
                                fontSize: '10px',
                                color: isPartHidden ? '#64748b' : '#cbd5e1',
                                textDecoration: isPartHidden ? 'line-through' : 'none',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={label}
                            >
                              {label}
                            </span>
                            {isPartHidden ? (
                              <EyeOff size={11} color="#f87171" style={{ flexShrink: 0 }} />
                            ) : (
                              <Eye size={11} color="#34d399" style={{ flexShrink: 0 }} />
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
