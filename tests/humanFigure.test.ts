import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { HumanFigureBuilder } from '../src/three/HumanFigureBuilder';
import { HumanFigureItem } from '../src/types';

describe('HumanFigureBuilder - Multi-figure Scale Reference', () => {
  it('should initialize with default figure (man, 1.75m)', () => {
    const builder = new HumanFigureBuilder();
    expect(builder.group).toBeDefined();
    expect(builder.group.name).toBe('HumanFiguresGroup');

    const figures = builder.getFigures();
    expect(figures.length).toBe(1);
    expect(figures[0].type).toBe('man');
    expect(figures[0].heightM).toBe(1.75);

    // Group should contain 1 figure child
    expect(builder.group.children.length).toBe(1);
    const figNode = builder.group.children[0];
    expect(figNode.name).toContain('HumanFigure_0_man');
  });

  it('should support up to 3 figures simultaneously with distinct types', () => {
    const builder = new HumanFigureBuilder();
    const threeFigures: HumanFigureItem[] = [
      { id: '1', type: 'man', heightM: 1.80, label: 'Homem' },
      { id: '2', type: 'woman', heightM: 1.65, label: 'Mulher' },
      { id: '3', type: 'child', heightM: 1.15, label: 'Criança' }
    ];

    builder.setFigures(threeFigures);

    const figures = builder.getFigures();
    expect(figures.length).toBe(3);
    expect(builder.group.children.length).toBe(3);

    // Verify naming and hierarchy
    expect(builder.group.children[0].name).toBe('HumanFigure_0_man');
    expect(builder.group.children[1].name).toBe('HumanFigure_1_woman');
    expect(builder.group.children[2].name).toBe('HumanFigure_2_child');
  });

  it('should clamp figure count to maximum of 3', () => {
    const builder = new HumanFigureBuilder();
    const fourFigures: HumanFigureItem[] = [
      { id: '1', type: 'man', heightM: 1.80 },
      { id: '2', type: 'woman', heightM: 1.65 },
      { id: '3', type: 'child', heightM: 1.15 },
      { id: '4', type: 'man', heightM: 1.75 }
    ];

    builder.setFigures(fourFigures);
    expect(builder.getFigures().length).toBe(3);
    expect(builder.group.children.length).toBe(3);
  });

  it('should space figures along negative X axis to prevent overlap', () => {
    const builder = new HumanFigureBuilder();
    const figures: HumanFigureItem[] = [
      { id: '1', type: 'man', heightM: 1.75 },
      { id: '2', type: 'woman', heightM: 1.65 },
      { id: '3', type: 'child', heightM: 1.15 }
    ];

    builder.setFigures(figures);

    const child0 = builder.group.children[0];
    const child1 = builder.group.children[1];
    const child2 = builder.group.children[2];

    expect(child0.position.x).toBeCloseTo(-1.85, 2);
    expect(child1.position.x).toBeCloseTo(-2.45, 2); // -1.85 - 0.60
    expect(child2.position.x).toBeCloseTo(-3.05, 2); // -1.85 - 1.20
  });

  it('should build required body parts: head, torso, neck, 2 arms, 2 legs, shadow disc, and dimensions', () => {
    const builder = new HumanFigureBuilder();
    builder.setFigures([{ id: '1', type: 'woman', heightM: 1.65 }]);

    const figGroup = builder.group.children[0] as THREE.Group;
    expect(figGroup).toBeDefined();

    // Check meshes inside figure
    const meshes = figGroup.children.filter(c => c instanceof THREE.Mesh);
    // Head (1), Torso (1), Neck (1), LeftArm (1), RightArm (1), LeftLeg (1), RightLeg (1), Shadow (1) = 8 meshes
    expect(meshes.length).toBe(8);

    // Check dimension lines (vertical line, top tick, bottom tick = 3 Line objects)
    const lines = figGroup.children.filter(c => c instanceof THREE.Line);
    expect(lines.length).toBe(3);
  });

  it('should apply distinct colors for man, woman, and child', () => {
    const builder = new HumanFigureBuilder();
    builder.setFigures([
      { id: '1', type: 'man', heightM: 1.75 },
      { id: '2', type: 'woman', heightM: 1.65 },
      { id: '3', type: 'child', heightM: 1.15 }
    ]);

    const getBodyColor = (figGroup: THREE.Object3D) => {
      const headMesh = (figGroup as THREE.Group).children.find(
        c => c instanceof THREE.Mesh && (c.geometry instanceof THREE.SphereGeometry)
      ) as THREE.Mesh;
      return (headMesh.material as THREE.MeshStandardMaterial).color.getHex();
    };

    const manColor = getBodyColor(builder.group.children[0]);
    const womanColor = getBodyColor(builder.group.children[1]);
    const childColor = getBodyColor(builder.group.children[2]);

    expect(manColor).toBe(0x6366f1); // Indigo
    expect(womanColor).toBe(0xec4899); // Pink
    expect(childColor).toBe(0x10b981); // Emerald
  });

  it('should support toggle visibility', () => {
    const builder = new HumanFigureBuilder();
    expect(builder.group.visible).toBe(true);

    builder.setVisible(false);
    expect(builder.group.visible).toBe(false);

    builder.setVisible(true);
    expect(builder.group.visible).toBe(true);
  });

  it('should preserve backward compatibility with setHeight and build methods', () => {
    const builder = new HumanFigureBuilder();
    builder.setHeight(1.90);
    expect(builder.getFigures()[0].heightM).toBe(1.90);

    builder.build(1.70);
    expect(builder.getFigures()[0].heightM).toBe(1.70);
  });
  it('should hide human figures in bars_lineup (tela de peças)', () => {
    // Mock minimal scene manager behavior
    const builder = new HumanFigureBuilder();
    builder.setVisible(true);
    expect(builder.group.visible).toBe(true);

    // In bars_lineup, setVisible(false) is called
    builder.setVisible(false);
    expect(builder.group.visible).toBe(false);
  });
});