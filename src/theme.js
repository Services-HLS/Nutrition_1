import { createTheme } from '@mui/material/styles';

/**
 * Palette aligned to The George Institute logo purple + nutrition green accents.
 * Primary purple matches the logo plate (#422467).
 * Green is used on pages, sidebar, success, and interactive accents.
 */
const PURPLE = '#422467'; // Logo / brand purple
const PURPLE_DARK = '#2F1848'; // Darker hover / emphasis
const PURPLE_DEEPER = '#1C0F2C';
const PURPLE_SOFT = '#EDE8F2';
const GREEN = '#1F7A4D'; // Nutrition accent (pages / sidebar)
const GREEN_DARK = '#145C39';
const GREEN_SOFT = '#E6F5EE';
const BORDER = '#E3DCEB';
const BG = '#F7F5F9';
const TEXT = '#333132';
const MUTED = '#4D4D4F';

const theme = createTheme({
  spacing: 8,
  shape: { borderRadius: 12 },
  palette: {
    mode: 'light',
    primary: { main: PURPLE, light: '#6B5088', dark: PURPLE_DARK, contrastText: '#fff' },
    secondary: { main: GREEN, light: '#3D9A68', dark: GREEN_DARK, contrastText: '#fff' },
    background: { default: BG, paper: '#FFFFFF' },
    text: { primary: TEXT, secondary: MUTED },
    divider: BORDER,
    success: { main: GREEN, light: GREEN_SOFT },
    info: { main: PURPLE, light: PURPLE_SOFT },
    warning: { main: '#C47A0A', light: '#FFF6E5' },
    error: { main: '#9C2538' }, // GI Mexican Red accent
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", "Public Sans", "Segoe UI", sans-serif',
    h1: { fontFamily: '"Sora", sans-serif', fontWeight: 700, fontSize: '1.7rem', color: PURPLE_DARK, letterSpacing: '-0.02em' },
    h2: { fontFamily: '"Sora", sans-serif', fontWeight: 700, fontSize: '1.38rem', color: PURPLE_DARK },
    h3: { fontFamily: '"Sora", sans-serif', fontWeight: 650, fontSize: '1.18rem', color: PURPLE_DARK },
    h4: { fontFamily: '"Sora", sans-serif', fontWeight: 650, fontSize: '1.08rem', color: PURPLE_DARK },
    h5: { fontWeight: 650, fontSize: '1.02rem', color: PURPLE_DARK },
    h6: { fontWeight: 650, fontSize: '0.94rem', color: PURPLE_DARK },
    subtitle1: { fontWeight: 600, fontSize: '0.9rem' },
    subtitle2: { fontWeight: 600, fontSize: '0.8rem', color: MUTED },
    body1: { fontSize: '0.9rem', lineHeight: 1.55 },
    body2: { fontSize: '0.825rem', lineHeight: 1.5 },
    button: { textTransform: 'none', fontWeight: 650 },
    caption: { fontSize: '0.74rem', color: MUTED },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: BG,
          backgroundImage: `
            radial-gradient(ellipse at 0% 0%, rgba(66,36,103,0.06) 0%, transparent 45%),
            radial-gradient(ellipse at 100% 8%, rgba(31,122,77,0.06) 0%, transparent 42%)
          `,
          backgroundAttachment: 'fixed',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '8px 16px',
          fontWeight: 650,
          transition: 'transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
          '&:hover': { transform: 'translateY(-1px)' },
          '&:active': { transform: 'translateY(0)' },
        },
        containedPrimary: {
          backgroundColor: PURPLE,
          backgroundImage: 'none',
          boxShadow: '0 4px 12px rgba(66,36,103,0.22)',
          '&:hover': {
            backgroundColor: PURPLE_DARK,
            backgroundImage: 'none',
            boxShadow: '0 6px 16px rgba(66,36,103,0.28)',
          },
        },
        containedSecondary: {
          backgroundColor: GREEN,
          boxShadow: '0 4px 12px rgba(31,122,77,0.2)',
          '&:hover': { backgroundColor: GREEN_DARK },
        },
        outlined: {
          borderColor: BORDER,
          color: PURPLE_DARK,
          backgroundColor: '#fff',
          '&:hover': {
            borderColor: GREEN,
            backgroundColor: GREEN_SOFT,
            color: GREEN_DARK,
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 14,
          border: `1px solid ${BORDER}`,
          backgroundImage: 'none',
          boxShadow: '0 2px 10px rgba(38, 21, 59, 0.04)',
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 14,
          border: `1px solid ${BORDER}`,
          boxShadow: '0 2px 10px rgba(38, 21, 59, 0.04)',
          transition: 'transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease',
          '&:hover': {
            transform: 'translateY(-2px)',
            borderColor: '#C9B6D8',
            boxShadow: '0 8px 20px rgba(66, 36, 103, 0.08)',
          },
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            fontWeight: 700,
            fontSize: '0.78rem',
            color: '#fff !important',
            backgroundColor: `${PURPLE} !important`,
            backgroundImage: 'none !important',
            borderBottom: `1px solid ${PURPLE_DARK}`,
            whiteSpace: 'nowrap',
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${BORDER}`,
          padding: '10px 12px',
          fontSize: '0.825rem',
          whiteSpace: 'nowrap',
          overflowWrap: 'normal',
          wordBreak: 'normal',
          verticalAlign: 'middle',
        },
        head: {
          color: '#fff',
          backgroundColor: PURPLE,
          backgroundImage: 'none',
          fontWeight: 700,
        },
        body: {
          backgroundColor: '#fff',
          color: TEXT,
        },
      },
    },
    MuiTable: {
      styleOverrides: {
        root: {
          width: '100%',
          minWidth: 'max-content',
          tableLayout: 'auto',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:nth-of-type(even) .MuiTableCell-body': { backgroundColor: '#FBFAFC' },
          '&:hover .MuiTableCell-body': { backgroundColor: GREEN_SOFT },
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: `1px solid ${BORDER}`,
          backgroundColor: '#fff',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          maxWidth: '100%',
        },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'inherit' },
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(255,255,255,0.96)',
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${BORDER}`,
          color: PURPLE_DARK,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 8, fontWeight: 650 },
        colorPrimary: { backgroundColor: PURPLE_SOFT, color: PURPLE_DARK },
        colorSecondary: { backgroundColor: GREEN_SOFT, color: GREEN_DARK },
      },
    },
    MuiTextField: {
      defaultProps: { size: 'small', variant: 'outlined' },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: '#fff',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: BORDER },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: PURPLE,
            borderWidth: 1.5,
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 10, alignItems: 'flex-start' },
        message: {
          width: '100%',
          minWidth: 0,
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
        },
      },
    },
    MuiDialog: {
      defaultProps: {
        fullWidth: true,
        maxWidth: 'sm',
      },
      styleOverrides: {
        root: {
          // Keep dialogs above app chrome / drawers
          zIndex: 1400,
        },
        paper: {
          borderRadius: 14,
          border: `1px solid ${BORDER}`,
          margin: 16,
          overflow: 'hidden',
          // Do NOT set maxWidth here — it overrides xs/sm/md size caps and stretches modals.
          width: '100%',
          boxSizing: 'border-box',
        },
        paperWidthXs: {
          maxWidth: 420,
        },
        paperWidthSm: {
          maxWidth: 520,
        },
        paperWidthMd: {
          maxWidth: 720,
        },
        paperWidthLg: {
          maxWidth: 920,
        },
        paperFullWidth: {
          width: '100%',
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          padding: '20px 24px 8px',
          '&.MuiDialogContent-dividers': {
            paddingTop: 16,
            paddingBottom: 16,
          },
          // Undo MUI first-child top padding collapse when DialogTitle is present
          '&:first-of-type': {
            paddingTop: 20,
          },
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          flexWrap: 'wrap',
          gap: 8,
          padding: '12px 24px 20px',
          justifyContent: 'flex-end',
        },
      },
    },
    MuiStack: {
      defaultProps: {
        useFlexGap: true,
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          backgroundColor: PURPLE,
          backgroundImage: 'none',
          color: '#fff',
          fontWeight: 700,
          fontSize: '1.05rem',
          lineHeight: 1.35,
          padding: '14px 24px',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: `1px solid ${BORDER}`,
          backgroundColor: '#fff',
          backgroundImage: `
            linear-gradient(180deg, #FFFFFF 0%, ${GREEN_SOFT} 160%)
          `,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: 'transform 0.15s ease, background-color 0.15s ease, color 0.15s ease',
          '&:hover': {
            transform: 'scale(1.06)',
            backgroundColor: GREEN_SOFT,
            color: GREEN_DARK,
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: 3, backgroundColor: GREEN },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 650,
          minHeight: 44,
          color: MUTED,
          '&.Mui-selected': { color: GREEN_DARK },
        },
      },
    },
  },
});

export const giTokens = {
  PURPLE,
  PURPLE_DARK,
  PURPLE_DEEPER,
  PURPLE_SOFT,
  GREEN,
  GREEN_DARK,
  GREEN_SOFT,
  BORDER,
  BG,
  TEXT,
  MUTED,
  BRAND_GRAD: PURPLE,
  HEADER_GRAD: PURPLE,
  ACCENT_BAR: GREEN,
};

export const dietCalTokens = giTokens;
export default theme;
