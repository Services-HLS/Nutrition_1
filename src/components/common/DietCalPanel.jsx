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
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <Box className="dc-panel" sx={sx}>
      {title && (
        <Box
          className="dc-panel-header"
          onClick={collapsible ? () => setExpanded((v) => !v) : undefined}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
            cursor: collapsible ? 'pointer' : 'default',
            userSelect: collapsible ? 'none' : 'auto',
          }}
          role={collapsible ? 'button' : undefined}
          aria-expanded={collapsible ? expanded : undefined}
          tabIndex={collapsible ? 0 : undefined}
          onKeyDown={
            collapsible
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
            <IconButton
              size="small"
              aria-label={expanded ? 'Hide section' : 'Show section'}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((v) => !v);
              }}
              sx={{
                color: '#fff',
                p: 0.35,
                ml: 'auto',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.16)', color: '#fff' },
              }}
            >
              <ExpandMoreIcon
                sx={{
                  fontSize: 22,
                  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </IconButton>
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
