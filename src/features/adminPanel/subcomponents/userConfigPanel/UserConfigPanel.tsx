import { Button, H2 } from '@blueprintjs/core';
import { type ColDef, type GridApi, type GridReadyEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import { useRef } from 'react';
import { Role } from 'src/commons/application/ApplicationTypes';
import type { AdminPanelCourseRegistration } from 'src/commons/application/types/SessionTypes';
import { themeSource } from 'src/commons/ui/agGrid/theme';

import RolesCell from './RolesCell';
import UserActionsCell from './UserActionsCell';

type Props = {
  courseRegId?: number;
  userCourseRegistrations?: AdminPanelCourseRegistration[];
  handleUpdateUserRole: (courseRegId: number, role: Role) => void;
  handleDeleteUserFromCourse: (courseRegId: number) => void;
};

const defaultColumnDefs: ColDef = {
  flex: 1,
  filter: true,
  resizable: true,
  sortable: true,
};

/**
 * Only admins can access this panel.
 * - Admins cannot be deleted
 * - An admin cannot downgrade himself to a non-admin role (only
 *   other admins can do so, to prevent a scenario where there are
 *   no admins left in a course)
 */
function UserConfigPanel(props: Props) {
  const gridApi = useRef<GridApi>(null);

  const userCourseRegistrations = props.userCourseRegistrations?.map(e =>
    !e.name ? { ...e, name: '(user has yet to log in)' } : e,
  );

  const columnDefs: ColDef<AdminPanelCourseRegistration>[] = [
    { headerName: 'Name', field: 'name', sort: 'asc' },
    { headerName: 'Username', field: 'username' },
    { headerName: 'Group', field: 'group' },
    {
      headerName: 'Role',
      field: 'role',
      cellRenderer: RolesCell,
      cellRendererParams: {
        courseRegId: props.courseRegId,
        handleUpdateUserRole: props.handleUpdateUserRole,
      },
    },
    {
      headerName: 'Actions',
      field: 'actions' as any,
      cellRenderer: UserActionsCell,
      cellRendererParams: {
        handleDeleteUserFromCourse: props.handleDeleteUserFromCourse,
      },
      filter: false,
      resizable: false,
    },
  ];

  const onGridReady = (params: GridReadyEvent) => {
    gridApi.current = params.api;
  };

  return (
    <div className="users-configuration">
      <div className="users-header-container">
        <H2>Users</H2>
        <Button
          text="Export as CSV"
          className="export-csv-button"
          onClick={() => {
            gridApi.current?.exportDataAsCsv({
              fileName: `SA Users (${new Date().toISOString()}).csv`,
              columnKeys: ['name', 'username', 'group', 'role'],
            });
          }}
        />
      </div>
      <AgGridReact
        theme={themeSource}
        domLayout="autoHeight"
        columnDefs={columnDefs}
        defaultColDef={defaultColumnDefs}
        onGridReady={onGridReady}
        rowData={userCourseRegistrations}
        rowHeight={36}
        suppressCellFocus
        suppressMovableColumns
        pagination
      />
    </div>
  );
}

export default UserConfigPanel;
