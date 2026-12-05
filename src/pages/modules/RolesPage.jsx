import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Box } from '@mui/material';
import PageHeader from '../../components/common/PageHeader.jsx';
import { PERMISSION_MATRIX, ROLES } from '../../utils/permissions.js';

export default function RolesPage() {
  const actions = Array.from(
    new Set(ROLES.flatMap((role) => Array.from(PERMISSION_MATRIX[role] || [])))
  ).sort();

  return (
    <Box>
      <PageHeader
        title="Roles"
        subtitle="Permission matrix for admin, researcher, and operator"
      />
      <Paper sx={{ p: 2 }}>
        <TableContainer className="table-scroll">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Action</TableCell>
                {ROLES.map((role) => (
                  <TableCell key={role} align="center">
                    {role}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {actions.map((action) => (
                <TableRow key={action}>
                  <TableCell>{action}</TableCell>
                  {ROLES.map((role) => (
                    <TableCell key={role} align="center">
                      {PERMISSION_MATRIX[role]?.has(action) ? '✓' : '—'}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
