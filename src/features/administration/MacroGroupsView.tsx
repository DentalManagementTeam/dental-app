import React from 'react';
import { MacroCatalogScreen } from './MacroAdminView';

export const MacroGroupsView: React.FC<{ activeBranchId: string }> = ({ activeBranchId }) => (
  <MacroCatalogScreen section="Macro Groups" activeBranchId={activeBranchId} />
);
