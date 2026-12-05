import { Box, Breadcrumbs, Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

export default function PageHeader({ title, subtitle, breadcrumbs, actions, icon }) {
  return (
    <Box
      className="dc-panel"
      sx={{ mb: 2.5, minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}
    >
      <Box className="dc-panel-header">
        {icon ? (
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: '8px',
              bgcolor: 'rgba(255,255,255,0.2)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        ) : null}
        <Box sx={{ flex: 1, minWidth: 0 }}>{title}</Box>
      </Box>
      <Box className="dc-panel-body" sx={{ py: 1.5 }}>
        {breadcrumbs?.length > 0 && (
          <Breadcrumbs
            separator={<NavigateNextIcon fontSize="small" />}
            sx={{ mb: 1, maxWidth: '100%' }}
            aria-label="breadcrumb"
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              if (crumb.to && !isLast) {
                return (
                  <Link
                    key={`${crumb.label}-${idx}`}
                    component={RouterLink}
                    to={crumb.to}
                    underline="hover"
                    color="inherit"
                    variant="body2"
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {crumb.label}
                  </Link>
                );
              }
              return (
                <Typography
                  key={`${crumb.label}-${idx}`}
                  variant="body2"
                  color="text.primary"
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  {crumb.label}
                </Typography>
              );
            })}
          </Breadcrumbs>
        )}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
        >
          {subtitle ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ lineHeight: 1.5, overflowWrap: 'anywhere', flex: 1 }}
            >
              {subtitle}
            </Typography>
          ) : (
            <Box sx={{ flex: 1 }} />
          )}
          {actions && (
            <Stack
              direction="row"
              spacing={1}
              flexWrap="wrap"
              useFlexGap
              className="gi-toolbar"
              sx={{
                flexShrink: 0,
                width: { xs: '100%', sm: 'auto' },
                '& .MuiButton-root': { width: { xs: '100%', sm: 'auto' } },
              }}
            >
              {actions}
            </Stack>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
