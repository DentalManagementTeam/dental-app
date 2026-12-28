import React from 'react';
import { MacroCatalogScreen } from './MacroAdminView';

export const MacroFieldsView: React.FC<{ activeBranchId: string }> = ({ activeBranchId }) => (
  <MacroCatalogScreen section="Macro Fields" activeBranchId={activeBranchId} />
);
