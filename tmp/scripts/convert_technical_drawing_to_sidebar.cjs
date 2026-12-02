const fs = require('fs');
const path = require('path');

// 1. Update src/App.tsx to pass leftSidebarVisible and onToggleLeftSidebar
const appPath = path.resolve('src/App.tsx');
let appContent = fs.readFileSync(appPath, 'utf8');

appContent = appContent.replace(
  `            {viewMode === 'technical_drawing' && <TechnicalDrawingView />}`,
  `            {viewMode === 'technical_drawing' && (
              <TechnicalDrawingView
                leftSidebarVisible={leftSidebarVisible}
                onToggleLeftSidebar={toggleLeftSidebar}
              />
            )}`
);

fs.writeFileSync(appPath, appContent, 'utf8');
console.log('Updated App.tsx');

// 2. Update src/components/modals/TechnicalDrawingModal.tsx
const modalPath = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let modalContent = fs.readFileSync(modalPath, 'utf8');

// Ensure IdeIcons import
if (!modalContent.includes('ChevronsLeftIcon')) {
  modalContent = modalContent.replace(
    `import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';`,
    `import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';\nimport { ChevronsLeftIcon, ChevronsRightIcon } from '../layout/IdeIcons';`
  );
}

// Update TechnicalDrawingModalProps
modalContent = modalContent.replace(
  `export interface TechnicalDrawingModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  isWorkspace?: boolean;
}`,
  `export interface TechnicalDrawingModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  isWorkspace?: boolean;
  leftSidebarVisible?: boolean;
  onToggleLeftSidebar?: () => void;
}`
);

// Update component signature and internal state
modalContent = modalContent.replace(
  `export const TechnicalDrawingModal: React.FC<TechnicalDrawingModalProps> = ({ isOpen = true, onClose, isWorkspace = false }) => {`,
  `export const TechnicalDrawingModal: React.FC<TechnicalDrawingModalProps> = ({
  isOpen = true,
  onClose,
  isWorkspace = false,
  leftSidebarVisible: externalLeftVisible,
  onToggleLeftSidebar: externalToggleLeft
}) => {
  const [internalLeftVisible, setInternalLeftVisible] = useState(true);
  const leftVisible = externalLeftVisible !== undefined ? externalLeftVisible : internalLeftVisible;
  const toggleLeft = externalToggleLeft || (() => setInternalLeftVisible((v) => !v));`
);

// Also update TechnicalDrawingView definition at bottom
const oldViewDef = `export const TechnicalDrawingView: React.FC = () => {
  return <TechnicalDrawingModal isWorkspace={true} />;
};`;

const newViewDef = `export interface TechnicalDrawingViewProps {
  leftSidebarVisible?: boolean;
  onToggleLeftSidebar?: () => void;
}

export const TechnicalDrawingView: React.FC<TechnicalDrawingViewProps> = ({
  leftSidebarVisible,
  onToggleLeftSidebar
}) => {
  return (
    <TechnicalDrawingModal
      isWorkspace={true}
      leftSidebarVisible={leftSidebarVisible}
      onToggleLeftSidebar={onToggleLeftSidebar}
    />
  );
};`;

modalContent = modalContent.replace(oldViewDef, newViewDef);

fs.writeFileSync(modalPath, modalContent, 'utf8');
console.log('Updated TechnicalDrawingModal.tsx props and imports');
