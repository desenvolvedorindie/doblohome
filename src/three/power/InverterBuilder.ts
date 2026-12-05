import * as THREE from 'three';

/**
 * Constrói o modelo 3D do Inversor Usina Connect 2000W 12V/220V Senoidal Pura
 * Dimensões padrão: 275mm (L) x 78mm (A) x 320mm (P)
 */
export class InverterBuilder {
  static createInverterMesh(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'UsinaInverter2000W';

    const W = 0.275;
    const H = 0.078;
    const D = 0.320;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x16181c,
      roughness: 0.45,
      metalness: 0.55
    });
    const flangeMat = new THREE.MeshStandardMaterial({
      color: 0x1e2126,
      roughness: 0.4,
      metalness: 0.65
    });
    const greenMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.35,
      metalness: 0.2
    });
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.3,
      metalness: 0.2
    });
    const fanMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d10,
      roughness: 0.6,
      metalness: 0.3
    });
    const acrylicMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.45
    });
    const metalTerminalMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.25,
      metalness: 0.85
    });
    const acBlockMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.4,
      metalness: 0.15
    });

    // Corpo principal (chassi metálico preto fosco)
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Abas laterais de fixação na base
    const flangeW = 0.016;
    const flangeH = 0.004;
    const leftFlange = new THREE.Mesh(new THREE.BoxGeometry(flangeW, flangeH, D * 0.92), flangeMat);
    leftFlange.position.set(-W / 2 - flangeW / 2, -H / 2 + flangeH / 2, 0);
    group.add(leftFlange);

    const rightFlange = new THREE.Mesh(new THREE.BoxGeometry(flangeW, flangeH, D * 0.92), flangeMat);
    rightFlange.position.set(W / 2 + flangeW / 2, -H / 2 + flangeH / 2, 0);
    group.add(rightFlange);

    // Faixa superior característica Usina (verde + emblema amarelo)
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(W * 0.98, 0.002, 0.042), greenMat);
    stripe.position.set(0, H / 2 + 0.001, 0);
    group.add(stripe);

    const logoDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.003, 24), yellowMat);
    logoDisc.position.set(0, H / 2 + 0.002, 0);
    group.add(logoDisc);

    // Lado DC (+Z): Duas ventoinhas + borne de entrada (+ / -) com capa acrílica
    const fanGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.006, 18);
    [-0.088, 0.088].forEach((xPos) => {
      const fan = new THREE.Mesh(fanGeo, fanMat);
      fan.rotation.x = Math.PI / 2;
      fan.position.set(xPos, 0, D / 2 + 0.002);
      group.add(fan);
    });

    const dcTerminalHousing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.028, 0.024), acrylicMat);
    dcTerminalHousing.position.set(0, -0.008, D / 2 + 0.012);
    group.add(dcTerminalHousing);

    [-0.017, 0.017].forEach((xPos) => {
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 12), metalTerminalMat);
      lug.rotation.x = Math.PI / 2;
      lug.position.set(xPos, -0.008, D / 2 + 0.01);
      group.add(lug);
    });

    // Lado AC (-Z): Borne verde SAÍDA AC + Tomada NBR 14.136 2P+T 20A
    const acTerminal = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.014), acBlockMat);
    acTerminal.position.set(-0.068, 0.004, -D / 2 - 0.005);
    group.add(acTerminal);

    const acSocket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.016), fanMat);
    acSocket.position.set(0.02, -0.012, -D / 2 - 0.006);
    group.add(acSocket);

    return group;
  }
}
