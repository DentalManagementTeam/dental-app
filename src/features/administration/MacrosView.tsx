import React from 'react';
import { MacroCatalogScreen } from './MacroAdminView';

export const MacrosView: React.FC<{ activeBranchId: string }> = ({ activeBranchId }) => (
  <MacroCatalogScreen section="Macro Master" activeBranchId={activeBranchId} />
);
