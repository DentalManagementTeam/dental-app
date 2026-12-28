import React from 'react';
import { MacroCatalogScreen } from './MacroAdminView';

export const MacroFieldGroupsView: React.FC<{ activeBranchId: string }> = ({ activeBranchId }) => (
  <MacroCatalogScreen section="Macro Field Groups" activeBranchId={activeBranchId} />
);
