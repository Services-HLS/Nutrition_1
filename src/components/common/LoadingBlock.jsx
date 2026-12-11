import { Box, Typography } from '@mui/material';

/**
 * @param {{ label?: string, minHeight?: number | string }} props
 */
export default function LoadingBlock({ label = 'Loading…', minHeight = 200 }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.75,
        minHeight,
        width: '100%',
      }}
    >
      <Box className="gi-logo-loader" aria-hidden="true">
        <Box className="gi-logo-loader__ring" />
        <Box className="gi-logo-loader__mark">
          <img src="/tgi-logo-icon.svg" alt="" />
        </Box>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.8 }}>
        The George Institute for Global Health
      </Typography>
    </Box>
  );
}
