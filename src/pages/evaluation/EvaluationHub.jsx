import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import ListAltOutlinedIcon from '@mui/icons-material/ListAltOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import PlaylistAddCheckOutlinedIcon from '@mui/icons-material/PlaylistAddCheckOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import FastfoodOutlinedIcon from '@mui/icons-material/FastfoodOutlined';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import PageHeader from '../../components/common/PageHeader.jsx';
import DietCalPanel from '../../components/common/DietCalPanel.jsx';
import {
  EVALUATION_MODES,
  EVALUATION_WORKFLOWS,
} from '../../data/workflowConstants.js';

const STEPS = ['Workflow', 'Mode', 'Start'];

const WORKFLOW_ICONS = {
  individual_dietary: PersonOutlinedIcon,
  project_dietary: FolderOutlinedIcon,
  individual_composition: MenuBookOutlinedIcon,
  project_composition: Inventory2OutlinedIcon,
};

const MODE_ICONS = {
  '24h_recall': ScheduleOutlinedIcon,
  full_day: AssessmentOutlinedIcon,
  food_frequency: AssessmentOutlinedIcon,
  menu_day: FastfoodOutlinedIcon,
  food_list_score: ListAltOutlinedIcon,
  recipe_calc: CalculateOutlinedIcon,
  basket_calc: Inventory2OutlinedIcon,
};

function ChoiceCard({ selected, title, description, icon: Icon, onClick, accent = 'purple' }) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      className="gi-account-card"
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        borderRadius: 2.5,
        border: '1.5px solid',
        borderColor: selected ? (accent === 'green' ? 'secondary.main' : 'primary.main') : 'divider',
        bgcolor: selected ? (accent === 'green' ? 'success.light' : 'info.light') : '#fff',
        px: 1.75,
        py: 1.75,
        fontFamily: 'inherit',
        minHeight: 108,
        position: 'relative',
        boxShadow: selected ? '0 6px 16px rgba(92,45,145,0.1)' : 'none',
        transition: 'border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease',
        '&:hover': {
          borderColor: accent === 'green' ? 'secondary.main' : 'primary.main',
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 18px rgba(60,30,90,0.08)',
        },
      }}
    >
      <Box
        className="gi-account-icon"
        sx={{
          width: 44,
          height: 44,
          borderRadius: '12px',
          bgcolor: selected ? (accent === 'green' ? 'secondary.main' : 'primary.main') : undefined,
          color: selected ? '#fff !important' : undefined,
        }}
      >
        <Icon sx={{ fontSize: 22 }} />
      </Box>
      <Box sx={{ minWidth: 0, flex: 1, pr: selected ? 2.5 : 0 }}>
        <Typography sx={{ fontWeight: 750, fontSize: '0.95rem', color: 'primary.dark', mb: 0.4 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.45 }}>
          {description}
        </Typography>
      </Box>
      {selected && (
        <CheckCircleIcon
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            fontSize: 20,
            color: accent === 'green' ? 'secondary.main' : 'primary.main',
          }}
        />
      )}
    </Box>
  );
}

export default function EvaluationHub() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const requestedWorkflow = searchParams.get('workflow') || '';
  const initialWorkflow = EVALUATION_WORKFLOWS.some((w) => w.id === requestedWorkflow)
    ? requestedWorkflow
    : '';
  const [activeStep, setActiveStep] = useState(initialWorkflow ? 1 : 0);
  const [workflowId, setWorkflowId] = useState(initialWorkflow);
  const [modeId, setModeId] = useState('');

  useEffect(() => {
    if (!initialWorkflow) return;
    setWorkflowId(initialWorkflow);
    setActiveStep(1);
    setModeId('');
  }, [initialWorkflow]);

  const modes = useMemo(
    () => EVALUATION_MODES.filter((m) => m.workflowId === workflowId),
    [workflowId]
  );

  const selectedWorkflow = EVALUATION_WORKFLOWS.find((w) => w.id === workflowId);
  const selectedMode = EVALUATION_MODES.find((m) => m.id === modeId);

  const canNext =
    (activeStep === 0 && workflowId) ||
    (activeStep === 1 && modeId) ||
    activeStep === 2;

  const handleStart = () => {
    if (!selectedMode) return;
    const sep = selectedMode.path.includes('?') ? '&' : '?';
    navigate(
      `${selectedMode.path}${sep}workflow=${encodeURIComponent(workflowId)}&mode=${encodeURIComponent(
        selectedMode.id === 'full_day' ? 'fullday' : selectedMode.id === '24h_recall' ? 'mealwise' : selectedMode.id
      )}`
    );
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title="Start evaluation"
        subtitle="Choose an evaluation workflow, select its mode, then open the workspace."
        icon={<PlaylistAddCheckOutlinedIcon sx={{ fontSize: 18, color: '#fff' }} />}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Start evaluation' },
        ]}
      />

      <DietCalPanel title="Evaluation wizard" sx={{ mb: 3 }}>
        <Box
          sx={{
            mb: 2.5,
            px: { xs: 0.5, sm: 1 },
            py: 1.5,
            borderRadius: 2,
            bgcolor: 'background.default',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Stepper
            activeStep={activeStep}
            orientation={isXs ? 'vertical' : 'horizontal'}
            alternativeLabel={!isXs}
            sx={{
              '& .MuiStepConnector-line': { borderColor: 'divider', borderTopWidth: 2 },
              '& .MuiStepConnector-root.Mui-active .MuiStepConnector-line, & .MuiStepConnector-root.Mui-completed .MuiStepConnector-line':
                { borderColor: 'secondary.main' },
              '& .MuiStepIcon-root': { color: 'divider', fontSize: 28 },
              '& .MuiStepIcon-root.Mui-active': { color: 'primary.main' },
              '& .MuiStepIcon-root.Mui-completed': { color: 'secondary.main' },
              '& .MuiStepLabel-label': { fontWeight: 650, fontSize: '0.8rem', mt: 0.75 },
              '& .MuiStepLabel-label.Mui-active': { color: 'primary.dark' },
              '& .MuiStepLabel-label.Mui-completed': { color: 'secondary.dark' },
            }}
          >
            {STEPS.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>

        {activeStep === 0 && (
          <Stack spacing={1.75}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 750, color: 'primary.dark' }}>
                Choose an evaluation workflow
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Select one of the four research workflows to continue.
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              }}
            >
              {EVALUATION_WORKFLOWS.map((workflow) => {
                const Icon = WORKFLOW_ICONS[workflow.id] || PlaylistAddCheckOutlinedIcon;
                return (
                  <ChoiceCard
                    key={workflow.id}
                    selected={workflowId === workflow.id}
                    title={workflow.label}
                    description={workflow.description}
                    icon={Icon}
                    onClick={() => {
                      setWorkflowId(workflow.id);
                      setModeId('');
                    }}
                  />
                );
              })}
            </Box>
          </Stack>
        )}

        {activeStep === 1 && (
          <Stack spacing={1.75}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              justifyContent="space-between"
            >
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 750, color: 'primary.dark' }}>
                  Select workflow mode
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Modes available for the selected workflow.
                </Typography>
              </Box>
              {selectedWorkflow && (
                <Chip
                  size="small"
                  color="primary"
                  icon={<CheckCircleIcon />}
                  label={selectedWorkflow.label}
                  sx={{ fontWeight: 650, maxWidth: '100%' }}
                />
              )}
            </Stack>
            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              }}
            >
              {modes.map((m) => {
                const Icon = MODE_ICONS[m.id] || PlaylistAddCheckOutlinedIcon;
                return (
                  <ChoiceCard
                    key={`${m.id}-${m.path}`}
                    selected={modeId === m.id}
                    title={m.label}
                    description={m.description}
                    icon={Icon}
                    accent="green"
                    onClick={() => setModeId(m.id)}
                  />
                );
              })}
              {modes.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  Choose a workflow first.
                </Typography>
              )}
            </Box>
          </Stack>
        )}

        {activeStep === 2 && (
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 750, color: 'primary.dark' }}>
                Ready to start
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Confirm your choices, then open the workflow.
              </Typography>
            </Box>

            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              }}
            >
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'info.light',
                }}
              >
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 650 }}>
                  WORKFLOW
                </Typography>
                <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 0.75 }}>
                  <Box className="gi-account-icon">
                    {(() => {
                      const Icon = WORKFLOW_ICONS[workflowId] || PlaylistAddCheckOutlinedIcon;
                      return <Icon sx={{ fontSize: 20 }} />;
                    })()}
                  </Box>
                  <Typography sx={{ fontWeight: 750, color: 'primary.dark', overflowWrap: 'anywhere' }}>
                    {selectedWorkflow?.label}
                  </Typography>
                </Stack>
              </Box>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'success.light',
                }}
              >
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 650 }}>
                  MODE
                </Typography>
                <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 0.75 }}>
                  <Box className="gi-account-icon" sx={{ bgcolor: 'secondary.main', color: '#fff !important' }}>
                    {(() => {
                      const Icon = MODE_ICONS[modeId] || PlaylistAddCheckOutlinedIcon;
                      return <Icon sx={{ fontSize: 20 }} />;
                    })()}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 750, color: 'secondary.dark', overflowWrap: 'anywhere' }}>
                      {selectedMode?.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Opens the selected workspace
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </Box>

            <Button
              variant="contained"
              color="secondary"
              size="large"
              startIcon={<PlayArrowRoundedIcon />}
              onClick={handleStart}
              sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' }, px: 2.5, py: 1.15 }}
            >
              Open workflow
            </Button>
          </Stack>
        )}

        <Stack
          direction={{ xs: 'column-reverse', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'stretch', sm: 'center' }}
          spacing={1.5}
          flexWrap="wrap"
          useFlexGap
          sx={{ mt: 3, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            disabled={activeStep === 0}
            variant="outlined"
            onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Back
          </Button>
          {activeStep < 2 ? (
            <Button
              variant="contained"
              color="primary"
              endIcon={<ArrowForwardIcon />}
              disabled={!canNext}
              onClick={() => setActiveStep((s) => Math.min(2, s + 1))}
              sx={{ minWidth: { xs: 0, sm: 120 }, width: { xs: '100%', sm: 'auto' } }}
            >
              Next
            </Button>
          ) : (
            <Chip
              size="small"
              color="secondary"
              label="Step 3 of 3"
              sx={{ fontWeight: 650, alignSelf: { xs: 'center', sm: 'auto' } }}
            />
          )}
        </Stack>
      </DietCalPanel>
    </Box>
  );
}
