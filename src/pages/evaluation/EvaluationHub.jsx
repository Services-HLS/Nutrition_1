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
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import RestaurantOutlinedIcon from '@mui/icons-material/RestaurantOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import PageHeader from '../../components/common/PageHeader.jsx';
import DietCalPanel from '../../components/common/DietCalPanel.jsx';
import { useData } from '../../context/DataContext.jsx';
import {
  EVALUATION_MODES,
  EVALUATION_PURPOSE_OPTIONS,
  EVALUATION_SCOPE_OPTIONS,
  EVALUATION_WORK_OPTIONS,
  EVALUATION_WORKFLOWS,
  purposeAndScopeFromWorkflow,
  resolveWorkflowId,
} from '../../data/workflowConstants.js';

/** Entry wizard steps: Work → Purpose → Mode → Continue */
const STEPS = ['Work', 'Purpose', 'Mode', 'Continue'];

const WORK_ICONS = {
  new: PlaylistAddCheckOutlinedIcon,
  resume: FolderOutlinedIcon,
};

const PURPOSE_ICONS = {
  dietary: RestaurantOutlinedIcon,
  composition: ScienceOutlinedIcon,
};

const SCOPE_ICONS = {
  individual: PersonOutlinedIcon,
  project: FolderOutlinedIcon,
};

const WORKFLOW_ICONS = {
  individual_dietary: PersonOutlinedIcon,
  project_dietary: FolderOutlinedIcon,
  individual_composition: MenuBookOutlinedIcon,
  project_composition: Inventory2OutlinedIcon,
};

const MODE_ICONS = {
  '24h_recall': ScheduleOutlinedIcon,
  full_day: AssessmentOutlinedIcon,
  food_list_score: ListAltOutlinedIcon,
  recipe_calc: CalculateOutlinedIcon,
  basket_calc: Inventory2OutlinedIcon,
  project_setup: FolderOutlinedIcon,
  project_manual_entry: EditNoteOutlinedIcon,
  project_import: UploadFileOutlinedIcon,
  composition_project_setup: FolderOutlinedIcon,
  composition_project_recipes: MenuBookOutlinedIcon,
  composition_project_baskets: Inventory2OutlinedIcon,
  composition_project_lists: ListAltOutlinedIcon,
  composition_project_import: UploadFileOutlinedIcon,
};

function continueStepCopy(workflowId) {
  switch (workflowId) {
    case 'individual_dietary':
      return {
        title: 'Choose recording detail',
        subtitle: 'Choose full-day food entry or meal-wise entry.',
      };
    case 'project_dietary':
      return {
        title: 'Choose data-entry route',
        subtitle: 'Set up the project, then enter records manually or bulk-import cleaned dietary records.',
      };
    case 'individual_composition':
      return {
        title: 'Select record type',
        subtitle: 'Choose recipe, food basket or food list.',
      };
    case 'project_composition':
      return {
        title: 'Continue with project records',
        subtitle: 'Open the project, work with recipes / baskets / lists, or import contents.',
      };
    default:
      return {
        title: 'Continue with relevant context',
        subtitle: 'Select purpose and mode first.',
      };
  }
}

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
        boxShadow: selected ? '0 6px 16px rgba(66,36,103,0.12)' : 'none',
        transition: 'border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease',
        '&:hover': {
          borderColor: accent === 'green' ? 'secondary.main' : 'primary.main',
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 18px rgba(66,36,103,0.1)',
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
  const { projects = [] } = useData();

  const requestedWorkflow = searchParams.get('workflow') || '';
  const initialFromQuery = EVALUATION_WORKFLOWS.some((w) => w.id === requestedWorkflow)
    ? purposeAndScopeFromWorkflow(requestedWorkflow)
    : { purposeId: '', scopeId: '' };

  const [activeStep, setActiveStep] = useState(
    initialFromQuery.purposeId && initialFromQuery.scopeId ? 3 : initialFromQuery.purposeId ? 2 : 0
  );
  const [workId, setWorkId] = useState(initialFromQuery.purposeId ? 'new' : '');
  const [purposeId, setPurposeId] = useState(initialFromQuery.purposeId);
  const [scopeId, setScopeId] = useState(initialFromQuery.scopeId);
  const [modeId, setModeId] = useState('');

  useEffect(() => {
    if (!requestedWorkflow) return;
    const mapped = purposeAndScopeFromWorkflow(requestedWorkflow);
    if (!mapped.purposeId) return;
    setWorkId('new');
    setPurposeId(mapped.purposeId);
    setScopeId(mapped.scopeId);
    setModeId('');
    setActiveStep(mapped.scopeId ? 3 : 2);
  }, [requestedWorkflow]);

  const workflowId = resolveWorkflowId(purposeId, scopeId);

  const modes = useMemo(
    () => EVALUATION_MODES.filter((m) => m.workflowId === workflowId),
    [workflowId]
  );

  const selectedWork = EVALUATION_WORK_OPTIONS.find((w) => w.id === workId);
  const selectedPurpose = EVALUATION_PURPOSE_OPTIONS.find((p) => p.id === purposeId);
  const selectedScope = EVALUATION_SCOPE_OPTIONS.find((s) => s.id === scopeId);
  const selectedWorkflow = EVALUATION_WORKFLOWS.find((w) => w.id === workflowId);
  const selectedMode = EVALUATION_MODES.find((m) => m.id === modeId && m.workflowId === workflowId);
  const continueCopy = continueStepCopy(workflowId);

  const activeProjects = useMemo(
    () => (projects || []).filter((p) => p.status !== 'archived').slice(0, 8),
    [projects]
  );

  const canNext =
    (activeStep === 0 && workId === 'new') ||
    (activeStep === 1 && purposeId) ||
    (activeStep === 2 && scopeId) ||
    (activeStep === 3 && modeId);

  const handleStart = () => {
    if (!selectedMode) return;
    const sep = selectedMode.path.includes('?') ? '&' : '?';
    const modeParam =
      selectedMode.id === 'full_day'
        ? 'fullday'
        : selectedMode.id === '24h_recall' || selectedMode.id === 'project_manual_entry'
          ? 'mealwise'
          : selectedMode.id;
    navigate(
      `${selectedMode.path}${sep}workflow=${encodeURIComponent(workflowId)}&mode=${encodeURIComponent(modeParam)}`
    );
  };

  const goNext = () => {
    if (activeStep === 0 && workId === 'resume') return;
    setActiveStep((s) => Math.min(3, s + 1));
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      <PageHeader
        title="Start evaluation"
        subtitle="Resume existing work or start new — then choose purpose, mode, and open the workspace."
        icon={<PlaylistAddCheckOutlinedIcon sx={{ fontSize: 18, color: '#fff' }} />}
        backFallback="/dashboard"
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
                Select existing work or start new
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Resume an authorized project or individual evaluation, or initiate a new evaluation.
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              }}
            >
              {EVALUATION_WORK_OPTIONS.map((work) => {
                const Icon = WORK_ICONS[work.id] || PlaylistAddCheckOutlinedIcon;
                return (
                  <ChoiceCard
                    key={work.id}
                    selected={workId === work.id}
                    title={work.label}
                    description={work.description}
                    icon={Icon}
                    onClick={() => {
                      setWorkId(work.id);
                      if (work.id === 'new') {
                        setPurposeId('');
                        setScopeId('');
                        setModeId('');
                      }
                    }}
                  />
                );
              })}
            </Box>

            {workId === 'resume' && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                  Open existing work
                </Typography>
                <Stack spacing={1}>
                  {activeProjects.length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No active projects found. Start a new evaluation, or open Participants / Food intake from the menu.
                    </Typography>
                  )}
                  {activeProjects.map((p) => (
                    <Button
                      key={p.id}
                      variant="outlined"
                      onClick={() => navigate(`/projects/${p.id}`)}
                      sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                    >
                      {p.name}
                      <Chip size="small" label={p.status} sx={{ ml: 1 }} />
                    </Button>
                  ))}
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    useFlexGap
                    sx={{ flexWrap: 'wrap' }}
                  >
                    <Button variant="contained" onClick={() => navigate('/participants')}>
                      Participants
                    </Button>
                    <Button variant="contained" color="secondary" onClick={() => navigate('/food-entry')}>
                      Food intake
                    </Button>
                    <Button variant="outlined" onClick={() => navigate('/work-queue')}>
                      Work queue
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            )}
          </Stack>
        )}

        {activeStep === 1 && (
          <Stack spacing={1.75}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 750, color: 'primary.dark' }}>
                Select evaluation purpose
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Choose (a) Dietary Intake Evaluation or (b) Recipe / Food Basket / Food List Evaluation.
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              }}
            >
              {EVALUATION_PURPOSE_OPTIONS.map((purpose) => {
                const Icon = PURPOSE_ICONS[purpose.id] || PlaylistAddCheckOutlinedIcon;
                return (
                  <ChoiceCard
                    key={purpose.id}
                    selected={purposeId === purpose.id}
                    title={purpose.label}
                    description={purpose.description}
                    icon={Icon}
                    onClick={() => {
                      setPurposeId(purpose.id);
                      setScopeId('');
                      setModeId('');
                    }}
                  />
                );
              })}
            </Box>
          </Stack>
        )}

        {activeStep === 2 && (
          <Stack spacing={1.75}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
              }}
            >
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 750, color: 'primary.dark' }}>
                  Select mode
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Choose Individual Evaluation or Project / Survey Evaluation.
                </Typography>
              </Box>
              {selectedPurpose && (
                <Chip
                  size="small"
                  color="primary"
                  icon={<CheckCircleIcon />}
                  label={selectedPurpose.label}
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
              {EVALUATION_SCOPE_OPTIONS.map((scope) => {
                const Icon = SCOPE_ICONS[scope.id] || PlaylistAddCheckOutlinedIcon;
                return (
                  <ChoiceCard
                    key={scope.id}
                    selected={scopeId === scope.id}
                    title={scope.label}
                    description={scope.description}
                    icon={Icon}
                    accent="green"
                    onClick={() => {
                      setScopeId(scope.id);
                      setModeId('');
                    }}
                  />
                );
              })}
            </Box>
          </Stack>
        )}

        {activeStep === 3 && (
          <Stack spacing={1.75}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
              }}
            >
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 750, color: 'primary.dark' }}>
                  {continueCopy.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {continueCopy.subtitle}
                </Typography>
              </Box>
              {selectedWorkflow && (
                <Chip
                  size="small"
                  color="secondary"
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
                const Icon = MODE_ICONS[m.id] || WORKFLOW_ICONS[workflowId] || PlaylistAddCheckOutlinedIcon;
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
                  Choose purpose and mode first.
                </Typography>
              )}
            </Box>

            {selectedMode && (
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ pt: 1, alignItems: { xs: 'stretch', sm: 'center' } }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 650 }}>
                    Selected
                  </Typography>
                  <Typography sx={{ fontWeight: 750, color: 'primary.dark' }}>
                    {[selectedWork?.label, selectedPurpose?.label, selectedScope?.label, selectedMode.label]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  color="secondary"
                  size="large"
                  startIcon={<PlayArrowRoundedIcon />}
                  onClick={handleStart}
                  sx={{ width: { xs: '100%', sm: 'auto' }, px: 2.5 }}
                >
                  Open workspace
                </Button>
              </Stack>
            )}
          </Stack>
        )}

        <Stack
          direction={{ xs: 'column-reverse', sm: 'row' }}
          spacing={1.5}
          useFlexGap
          sx={{
            mt: 3,
            pt: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            justifyContent: 'space-between',
            alignItems: { xs: 'stretch', sm: 'center' },
            flexWrap: 'wrap',
          }}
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
          {activeStep < 3 ? (
            <Button
              variant="contained"
              color="primary"
              endIcon={<ArrowForwardIcon />}
              disabled={!canNext}
              onClick={goNext}
              sx={{ minWidth: { xs: 0, sm: 120 }, width: { xs: '100%', sm: 'auto' } }}
            >
              Next
            </Button>
          ) : (
            <Chip
              size="small"
              color="secondary"
              label="Step 4 of 4"
              sx={{ fontWeight: 650, alignSelf: { xs: 'center', sm: 'auto' } }}
            />
          )}
        </Stack>
      </DietCalPanel>
    </Box>
  );
}
