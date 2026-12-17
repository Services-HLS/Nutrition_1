import { Button } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';

/**
 * Navigate to the previous history entry when available; otherwise go to fallback.
 */
export default function BackButton({
  fallback = '/dashboard',
  label = 'Back',
  size = 'small',
  variant = 'outlined',
  sx,
  ...rest
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    const idx = window.history.state?.idx;
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1);
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(fallback);
  };

  return (
    <Button
      startIcon={<ArrowBackIcon />}
      onClick={handleBack}
      size={size}
      variant={variant}
      sx={{ flexShrink: 0, ...sx }}
      {...rest}
    >
      {label}
    </Button>
  );
}
