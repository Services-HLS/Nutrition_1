import { Box, Typography } from '@mui/material';

export default function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent = '#6F2789',
  onClick,
}) {
  const clickable = typeof onClick === 'function';
  return (
    <Box
      className={`gi-stat-card${clickable ? ' clickable' : ''}`}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (!clickable) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          bgcolor: accent,
        }}
      />
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 1,
          minWidth: 0,
          pl: 1.25,
        }}
      >
        <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 0 }}>
          {title}
        </Typography>
        {icon && <Box className="gi-stat-icon">{icon}</Box>}
      </Box>
      <Typography
        sx={{
          fontFamily: '"Sora", sans-serif',
          fontWeight: 800,
          color: 'primary.dark',
          fontSize: { xs: '1.35rem', sm: '1.5rem' },
          lineHeight: 1.2,
          pl: 1.25,
          mt: 0.75,
        }}
      >
        {value}
      </Typography>
      {subtitle && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pl: 1.25, mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}
