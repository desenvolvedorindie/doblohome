import { SavedConfig } from './solar';
import { InternalBoxItem, InternalGridConfig } from './internalBoxes';
import { PartsGroupFilter } from './structure';

export interface ProjectOwner {
  id: string;
  name: string;
  role?: string;
}

export interface ProjectReferenceLink {
  id: string;
  title: string;
  url: string;
  category?: string;
  notes?: string;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  description?: string;
  createdAt: string; // ISO String
  updatedAt: string; // ISO String
  templateId?: string;
  modulesCount: number;
  panelsCount: number;
  tags?: string[];
  owners?: ProjectOwner[];
  vehicleValue?: number;
  vehicleYear?: number;
  vehicleModel?: string;
  referenceLinks?: ProjectReferenceLink[];
}

export interface ProjectData {
  config: SavedConfig;
  internalBoxes: InternalBoxItem[];
  internalGrid: InternalGridConfig;
  partsFilter?: PartsGroupFilter;
  electricalDiagram?: unknown;
  electricalCustomTemplates?: unknown[];
  hydraulicDiagram?: unknown;
  hydraulicCustomTemplates?: unknown[];
  appliances?: unknown[];
  customPresets?: Record<string, unknown>;
}

export interface Project extends ProjectMetadata {
  exportVersion?: number;
  exportedAt?: string;
  app?: string;
  data: ProjectData;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  badge: string;
  icon?: string;
  createData: (layoutPresetId?: string) => ProjectData;
}
