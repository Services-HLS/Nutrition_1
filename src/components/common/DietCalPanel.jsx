import { useState } from 'react';
import { Box, Button, Collapse, IconButton } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';

export default function DietCalPanel({
  title,
  children,
  sx,
  bodySx,
  actions,
  collapsible = false,
  defaultExpanded = true,
  toggleOnHeader = true,
  showBack = false,
  backFallback = '/dashboard',
  backLabel = 'Back',
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const navigate = useNavigate();
  const headerToggles = collapsible && toggleOnHeader;

  const handleBack = (e) => {
    e?.stopPropagation?.();
    const idx = window.history.state?.idx;
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1);
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(backFallback);
  };

  return (
    <Box className="dc-panel" sx={sx}>
      {title && (
        <Box
          className="dc-panel-header"
          onClick={headerToggles ? () => setExpanded((v) => !v) : undefined}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
            cursor: headerToggles ? 'pointer' : 'default',
            userSelect: headerToggles ? 'none' : 'auto',
          }}
          role={headerToggles ? 'button' : undefined}
          aria-expanded={collapsible ? expanded : undefined}
          tabIndex={headerToggles ? 0 : undefined}
          onKeyDown={
            headerToggles
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpanded((v) => !v);
                  }
                }
              : undefined
          }
        >
          {showBack ? (
            <Button
              size="small"
              color="inherit"
              variant="outlined"
              startIcon={<ArrowBackIcon />}
              onClick={handleBack}
              sx={{
                color: 'inherit',
                borderColor: 'rgba(255,255,255,0.45)',
                bgcolor: 'rgba(255,255,255,0.12)',
                flexShrink: 0,
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.22)',
                  borderColor: 'rgba(255,255,255,0.7)',
                },
              }}
            >
              {backLabel}
            </Button>
          ) : null}
          <Box sx={{ flex: '1 1 160px', minWidth: 0 }}>{title}</Box>
          {actions ? (
            <Box
              className="gi-panel-actions"
              onClick={(e) => e.stopPropagation()}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                flexWrap: 'wrap',
                flex: { xs: '1 1 100%', sm: '0 1 auto' },
                minWidth: 0,
              }}
            >
              {actions}
            </Box>
          ) : null}
          {collapsible && (
            <Box
              component="button"
              type="button"
              aria-label={expanded ? 'Hide section' : 'Show section'}
              aria-expanded={expanded}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((v) => !v);
              }}
              sx={{
                ml: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                border: '1px solid rgba(255,255,255,0.45)',
                bgcolor: 'rgba(255,255,255,0.12)',
                color: '#fff',
                borderRadius: 1.5,
                px: 1,
                py: 0.35,
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontWeight: 700,
                fontSize: '0.78rem',
                lineHeight: 1.2,
                flexShrink: 0,
                '&:hover': { bgcolor: 'rgba(255,255,255,0.22)' },
              }}
            >
              {expanded ? 'Hide' : 'Show'}
              <ExpandMoreIcon
                sx={{
                  fontSize: 20,
                  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </Box>
          )}
        </Box>
      )}
      {collapsible ? (
        <Collapse in={expanded} timeout="auto" unmountOnExit>
          <Box className="dc-panel-body" sx={bodySx}>
            {children}
          </Box>
        </Collapse>
      ) : (
        <Box className="dc-panel-body" sx={bodySx}>
          {children}
        </Box>
      )}
    </Box>
  );
}

export function ActionTile({ label, icon, active, onClick, disabled }) {
  return (
    <button
      type="button"
      className={`dc-action-tile${active ? ' active' : ''}`}
      onClick={onClick}
      disabled={disabled}
      style={disabled ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
    >
      {icon ? <span className="gi-tile-icon">{icon}</span> : null}
      <span>{label}</span>
    </button>
  );
}
