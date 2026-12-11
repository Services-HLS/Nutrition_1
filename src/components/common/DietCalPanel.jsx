import { useState } from 'react';
import { Box, Collapse, IconButton } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

export default function DietCalPanel({
  title,
  children,
  sx,
  bodySx,
  actions,
  collapsible = false,
  defaultExpanded = true,
  toggleOnHeader = true,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const headerToggles = collapsible && toggleOnHeader;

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
