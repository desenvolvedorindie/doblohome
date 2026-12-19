import { SolarTextures } from './textures/SolarTextures';
import { MetalTextures } from './textures/MetalTextures';
import { SpriteTextures } from './textures/SpriteTextures';
import { BatteryTextures } from './textures/BatteryTextures';
import { UsinaTextures } from './textures/UsinaTextures';
import { MpptTextures } from './textures/MpptTextures';

/**
 * Gerador de Texturas Procedurais e Sprites 3D
 * Painéis Solares Monocristalinos de Alta Eficiência, Metais e Cotas
 */
export const TextureGenerator = {
  createSolarPanelTexture: SolarTextures.createSolarPanelTexture,
  createFlexiblePanelTexture: SolarTextures.createFlexiblePanelTexture,
  createBrushedMetalTexture: MetalTextures.createBrushedMetalTexture,
  createExtrusionMetalTexture: MetalTextures.createExtrusionMetalTexture,
  createMetalonSteelTexture: MetalTextures.createMetalonSteelTexture,
  createDimensionSprite: SpriteTextures.createDimensionSprite,
  createMotobulEmblemTexture: SpriteTextures.createMotobulEmblemTexture,
  createKingboBatteryFrontTexture: BatteryTextures.createKingboBatteryFrontTexture,
  createKingboBatteryBackTexture: BatteryTextures.createKingboBatteryBackTexture,
  createKingboBmsScreenTexture: BatteryTextures.createKingboBmsScreenTexture,
  createKingboBatteryTopTexture: BatteryTextures.createKingboBatteryTopTexture,
  createUsina150ATopTexture: UsinaTextures.createUsina150ATopTexture,
  createKingboMpk8FrontTexture: MpptTextures.createKingboMpk8FrontTexture,
  createCompactWhite150VFrontTexture: MpptTextures.createCompactWhite150VFrontTexture,
  createFglmvz180VFrontTexture: MpptTextures.createFglmvz180VFrontTexture
};

export { SolarTextures, MetalTextures, SpriteTextures, BatteryTextures, UsinaTextures, MpptTextures };
